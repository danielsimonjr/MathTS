/** Produce a self-contained set of scripts, lockfiles, and workspace tarballs for native runners. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { packWorkspace, publicPackages } from '../../tools/test/consumer-env.mjs';
import { repoRoot, workspaceMathtsClosure } from '../../tools/test/workspaces.mjs';

const { values } = parseArgs({ options: { out: { type: 'string', default: 'workbench-kit' } } });
const out = resolve(values.out);
if (existsSync(out) && readdirSync(out).length) throw new Error('Select an empty kit directory.');
const desktop = createRequire(import.meta.url)('../package.json');
const packages = publicPackages(workspaceMathtsClosure(['workbench']));
for (const { dir, pkg } of packages) {
  if (!existsSync(join(repoRoot, dir, pkg.main ?? 'dist/index.js'))) {
    throw new Error('Build ' + dir + ' before preparing the desktop kit.');
  }
}

const tarballs = packWorkspace(packages, join(out, 'packages'));
const dependencies = {};
for (const { pkg } of packages) {
  const filename = pkg.name.replace('@', '').replace('/', '-') + '-' + pkg.version + '.tgz';
  if (!tarballs.some((file) => basename(file) === filename)) throw new Error('Missing ' + filename);
  dependencies[pkg.name] = 'file:../packages/' + filename;
}

function manifest(directory, fields) {
  const cwd = join(out, directory);
  mkdirSync(cwd);
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({ private: true, ...fields }, null, 2) + '\n'
  );
  // Resolve all three platforms from a clean directory once. Native jobs use npm ci.
  execFileSync(
    'npm',
    ['install', '--package-lock-only', '--ignore-scripts', '--no-fund', '--no-audit'],
    { cwd, stdio: 'inherit' }
  );
}
manifest('runtime', {
  name: 'mathts-workbench',
  productName: 'MathTS Workbench',
  version: desktop.version,
  type: 'module',
  main: 'node_modules/' + desktop.name + '/dist/main.mjs',
  dependencies,
});
manifest('tools', {
  name: 'workbench-packaging',
  dependencies: {
    electron: desktop.devDependencies.electron,
    playwright: createRequire(import.meta.url)('playwright/package.json').version,
  },
});
for (const file of ['package.mjs', 'smoke.mjs', 'platform.mjs', 'sign-mac.mjs', 'setup.iss']) {
  copyFileSync(new URL(file, import.meta.url), join(out, file));
}
copyFileSync(new URL('../web/icon-512.png', import.meta.url), join(out, 'icon.png'));
console.log('Desktop kit prepared in ' + out);
