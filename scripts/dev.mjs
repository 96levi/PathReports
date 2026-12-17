import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const watcher = spawn(
  process.execPath,
  [path.join(__dirname, 'generate-template-manifest.mjs'), '--watch'],
  { cwd: projectRoot, stdio: 'inherit' }
);

const ngBin = path.join(
  projectRoot,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'ng.cmd' : 'ng'
);

const server = spawn(ngBin, ['serve', ...process.argv.slice(2)], {
  cwd: projectRoot,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown(code = 0) {
  watcher.kill();
  server.kill();
  process.exit(code);
}

server.on('exit', (code) => shutdown(code ?? 0));
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
