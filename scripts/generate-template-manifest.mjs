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

const ACRONYMS = new Set([
  'who',
  'cap',
  'issfc',
  'ajcc',
  'uicc',
  'gi',
  'gyn',
  'ent',
  'cns',
  'gu',
  'net',
  'gist',
  'dcis',
  'hcc',
  'rcc',
]);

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
  return (
    segment
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'template'
  );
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

function collectExistingFiles(dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectExistingFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath)) {
    const current = fs.readFileSync(filePath, 'utf8');
    if (current === content) {
      return false;
    }
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

export function syncTemplates() {
  const templates = collectTemplates(templateRoot);
  fs.mkdirSync(generatedModulesDir, { recursive: true });

  const expectedPaths = new Set();
  let updatedCount = 0;

  for (const item of templates) {
    const rawContent = fs.readFileSync(item.sourcePath, 'utf8');
    const modPath = path.join(generatedModulesDir, `${item.moduleRelPath}.ts`);
    expectedPaths.add(modPath);
    const modContent = `// Auto-generated from src/template/${item.id}.txt\nconst content: string = ${JSON.stringify(rawContent)};\nexport default content;\n`;
    if (writeIfChanged(modPath, modContent)) {
      updatedCount++;
    }
  }

  // Remove stale generated modules for deleted .txt files
  for (const existingPath of collectExistingFiles(generatedModulesDir)) {
    if (!expectedPaths.has(existingPath)) {
      fs.rmSync(existingPath, { force: true });
      updatedCount++;
    }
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

  if (writeIfChanged(outputFile, fileContent)) {
    updatedCount++;
  }

  return { total: templates.length, updatedCount };
}

const isWatch = process.argv.includes('--watch');
const initial = syncTemplates();
console.log(
  `Synced ${initial.total} templates (${initial.updatedCount} updated) to ${path.relative(projectRoot, outputFile)}`
);

if (isWatch && fs.existsSync(templateRoot)) {
  let debounceTimer = null;
  const runSync = () => {
    try {
      const res = syncTemplates();
      if (res.updatedCount > 0) {
        console.log(`[sync-templates] Synced ${res.total} templates (${res.updatedCount} updated)`);
      }
    } catch (err) {
      console.error('[sync-templates] Failed to sync templates:', err);
    }
  };

  console.log(`Watching ${path.relative(projectRoot, templateRoot)}/**/*.txt for changes...`);
  try {
    fs.watch(templateRoot, { recursive: true }, () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runSync, 100);
    });
  } catch {
    // Fall back to polling below on platforms without recursive fs.watch
  }

  // Safety poll to catch atomic editor saves or newly created subdirectories
  setInterval(runSync, 1500);
}
