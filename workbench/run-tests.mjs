/** Run the compiled workbench unit test suite under Node's test runner. */
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const distDir = join(root, 'dist');
const tests = readdirSync(distDir)
  .filter((file) => file.endsWith('.test.mjs'))
  .sort()
  .map((file) => join(distDir, file));

if (tests.length === 0) {
  console.error('No compiled workbench tests found in dist/. Run `bun run build` first.');
  process.exit(1);
}

// Each test file can start several workers. Run files in series so worker startup
// and the surface benchmark do not compete for CPU on shared runners.
const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...tests], {
  cwd: root,
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
