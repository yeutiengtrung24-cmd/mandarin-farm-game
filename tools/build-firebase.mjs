// Copies the game code the Firebase functions need into firebase/functions/vendor/.
// The copied files keep their relative layout (vendor/shared/..., vendor/server/...)
// so their '../shared/...' imports resolve unchanged. Run before `firebase deploy`
// (also wired as functions/package.json "predeploy").
//   node tools/build-firebase.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dst = path.join(root, 'firebase', 'functions', 'vendor');

const SHARED = ['shared'];
const SERVER = ['engine', 'together', 'spots', 'ratelimit', 'clock', 'outbox', 'presence', 'sessions',
  'farm-sessions', 'scheduler', 'migrations'].map((f) => `server/${f}.js`);

function copy(src, rel) {
  const to = path.join(dst, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(root, src), to);
}

let n = 0;
for (const dir of SHARED) {
  const stack = [dir];
  while (stack.length) {
    const rel = stack.pop();
    const abs = path.join(root, rel);
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) stack.push(r);
      else if (/\.(js|mjs)$/.test(e.name)) { copy(r, r); n++; }
    }
  }
}
for (const f of SERVER) { copy(f, f); n++; }
console.log(`build-firebase: copied ${n} files -> firebase/functions/vendor/`);
