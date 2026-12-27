import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// The public export lock deliberately skips private workspaces. Exercise the built
// tarball outside the checkout, with only its declared runtime dependencies linked.
test('private Lean 0.1.x consumers can import the root and Node entry', (t) => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'mathts-lean-consumer-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const modules = join(dir, 'node_modules');
  const packed = join(modules, '@danielsimonjr/mathts-lean');
  mkdirSync(packed, { recursive: true });
  const archive = execFileSync('npm', ['pack', '--ignore-scripts', '--silent', root], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, npm_config_cache: join(dir, 'cache') },
  }).trim();
  execFileSync('tar', ['-xzf', archive, '--strip-components=1', '-C', packed], { cwd: dir });
  const manifest = JSON.parse(readFileSync(join(packed, 'package.json'), 'utf8'));
  assert.equal(manifest.private, true);
  assert.match(manifest.version, /^0\.1\./);
  for (const file of [
    'tools/Extract/Main.lean',
    'tools/Outline/Main.lean',
    'lake/lake-manifest.json',
    'lake/lean-toolchain',
  ]) {
    assert.ok(readFileSync(join(packed, file)).length, file);
  }
  const installed = join(root, '..', 'node_modules');
  mkdirSync(join(modules, '@types'));
  for (const name of [...Object.keys(manifest.dependencies), '@types/node']) {
    symlinkSync(join(installed, name), join(modules, name), 'dir');
  }
  // Check the browser root independently, without ambient Node declarations.
  writeFileSync(
    join(dir, 'browser.mts'),
    "import { leanCertificate, readLean, renderLeanProof } from '@danielsimonjr/mathts-lean';\n"
  );
  writeFileSync(
    join(dir, 'browser.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noEmit: true,
        module: 'ESNext',
        moduleResolution: 'Bundler',
        target: 'ES2022',
        lib: ['ESNext', 'DOM'],
        types: [],
      },
      files: ['browser.mts'],
    })
  );
  execFileSync(process.execPath, [join(installed, 'typescript/bin/tsc'), '-p', 'browser.json'], {
    cwd: dir,
    stdio: 'inherit',
  });
  copyFileSync(join(root, 'scripts/consumer.mts'), join(dir, 'consumer.mts'));
  copyFileSync(join(root, 'tests/fixtures/lean-translation.json'), join(dir, 'extract.json'));
  copyFileSync(join(root, 'tools/Outline/events.json'), join(dir, 'events.json'));
  execFileSync(
    process.execPath,
    [
      join(installed, 'typescript/bin/tsc'),
      '--strict',
      '--module',
      'NodeNext',
      '--target',
      'ES2022',
      '--lib',
      'ESNext,DOM',
      '--types',
      'node',
      'consumer.mts',
    ],
    { cwd: dir, stdio: 'inherit' }
  );
  execFileSync(process.execPath, ['consumer.mjs'], {
    cwd: dir,
    stdio: 'inherit',
    env: { ...process.env, LEAN_SYSROOT: '' },
  });
});
