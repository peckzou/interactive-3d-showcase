import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const out = path.join(root, 'site');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// Ensure dependencies & production bundles are built for both apps
for (const app of ['glass-marbles', 'yui-stickers']) {
  const dir = path.join(root, app);
  if (!fs.existsSync(path.join(dir, 'node_modules'))) {
    execSync('npm ci || npm install', { cwd: dir, stdio: 'inherit' });
  }
  execSync('npm run build', { cwd: dir, stdio: 'inherit' });
  fs.cpSync(path.join(dir, 'dist'), path.join(out, app), { recursive: true });
}

// Copy gallery hub + previews + .nojekyll
fs.copyFileSync(path.join(root, 'hub', 'index.html'), path.join(out, 'index.html'));
fs.cpSync(path.join(root, 'previews'), path.join(out, 'previews'), { recursive: true });
fs.writeFileSync(path.join(out, '.nojekyll'), '');

console.log('Unified GitHub Pages bundle ready in:', out);
