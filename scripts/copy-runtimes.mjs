import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const mpSrc = path.join(root, 'node_modules', '@micropython', 'micropython-webassembly-pyscript');
const mpDest = path.join(root, 'public', 'runtimes', 'micropython');
const requiredFiles = ['micropython.mjs', 'micropython.wasm'];

fs.mkdirSync(mpDest, { recursive: true });
for (const existing of fs.readdirSync(mpDest)) {
  if (!requiredFiles.includes(existing)) {
    fs.rmSync(path.join(mpDest, existing), { force: true });
  }
}

const copied = [];
for (const file of requiredFiles) {
  const from = path.join(mpSrc, file);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, path.join(mpDest, file));
    copied.push(file);
  }
}

console.log(`[prepare:runtimes] MicroPython WASM files synced (${copied.length}):`, copied.join(', '));
