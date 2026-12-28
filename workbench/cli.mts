/** CLI entry point that launches the MathTS Workbench Electron desktop app. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

let electronPath: string;
try {
  const resolved: unknown = require('electron');
  if (typeof resolved !== 'string' || !resolved) {
    throw new Error('Electron executable path is unavailable.');
  }
  electronPath = resolved;
} catch {
  console.error(
    'MathTS Workbench requires Electron. Install it (for example: npm install electron) and try again.'
  );
  process.exit(1);
}

const entry = fileURLToPath(new URL('./main.mjs', import.meta.url));
const child = spawn(electronPath, [entry, ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
