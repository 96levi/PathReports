import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const templateRoot = path.join(projectRoot, 'src', 'template');
const dataDir = path.join(projectRoot, 'src', 'app', 'data');
const generatedModulesDir = path.join(dataDir, 'templates');
const outputFile = path.join(dataDir, 'template-catalog.ts');

const ACRONYMS = new Set(['who', 'cap', 'issfc', 'ajcc', 'uicc', 'gi', 'gyn', 'ent', 'cns', 'gu']);

function formatWord(word) {
  const lower = word.toLowerCase();
  if (ACRONYMS.has(lower)) {
    return lower.toUpperCase();
  }
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function formatCategoryName(folderName) {
  if (!folderName) {
    return 'General';
  }
  return folderName
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(formatWord)
    .join(' ');
}

function formatTemplateName(baseName) {
  const words = baseName
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(formatWord);
  if (
    words.length >= 2 &&
    (ACRONYMS.has(words[0].toLowerCase()) || ['Bethesda', 'Milan', 'Paris'].includes(words[0]))
  ) {
    return `${words[0]} — ${words.slice(1).join(' ')}`;
  }
  return words.join(' ');
}

function toSafeSlug(segment) {
  return segment
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'template';
}

function collectTemplates(dir, relativeDir = '') {
  if (!fs.existsSync(dir)) {
    return [];
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const results = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      results.push(...collectTemplates(fullPath, relPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.txt')) {
      const baseName = entry.name.replace(/\.txt$/i, '');
      const topFolder = relativeDir.split('/')[0] || '';
      const id = relPath.replace(/\.txt$/i, '');
      const moduleRelPath = relPath
        .replace(/\.txt$/i, '')
        .split('/')
        .map(toSafeSlug)
        .join('/');

      results.push({
        id,
        name: formatTemplateName(baseName),
        category: formatCategoryName(topFolder),
        fileName: entry.name,
        sourcePath: fullPath,
        moduleRelPath,
      });
    }
  }

  return results;
}

const templates = collectTemplates(templateRoot);

fs.rmSync(generatedModulesDir, { recursive: true, force: true });
fs.mkdirSync(generatedModulesDir, { recursive: true });

for (const item of templates) {
  const rawContent = fs.readFileSync(item.sourcePath, 'utf8');
  const modPath = path.join(generatedModulesDir, `${item.moduleRelPath}.ts`);
  fs.mkdirSync(path.dirname(modPath), { recursive: true });
  fs.writeFileSync(
    modPath,
    `// Auto-generated from src/template/${item.id}.txt\nconst content: string = ${JSON.stringify(rawContent)};\nexport default content;\n`,
    'utf8'
  );
}

const catalogEntries = templates
  .map(
    (item) => `  {
    id: ${JSON.stringify(item.id)},
    name: ${JSON.stringify(item.name)},
    category: ${JSON.stringify(item.category)},
    fileName: ${JSON.stringify(item.fileName)},
    load: () => import('./templates/${item.moduleRelPath}').then((m) => m.default),
  }`
  )
  .join(',\n');

const fileContent = `// Auto-generated from src/template/**/*.txt by scripts/generate-template-manifest.mjs
// Run "npm run sync-templates" after adding or renaming template files.

export interface TemplateCatalogItem {
  id: string;
  name: string;
  category: string;
  fileName: string;
  load: () => Promise<string>;
}

export const TEMPLATE_CATALOG: readonly TemplateCatalogItem[] = [
${catalogEntries}
];
`;

fs.writeFileSync(outputFile, fileContent, 'utf8');
console.log(`Synced ${templates.length} templates to ${path.relative(projectRoot, outputFile)}`);
