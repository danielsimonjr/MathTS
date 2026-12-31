import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(
  new URL('../ci/playwright-chromium-apt-packages.mjs', import.meta.url)
);
const PLAYWRIGHT = dirname(createRequire(import.meta.url).resolve('playwright-core/package.json'));

function run(t, osRelease) {
  const root = mkdtempSync(join(tmpdir(), 'playwright-apt-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'os-release');
  if (osRelease !== undefined) writeFileSync(file, osRelease);
  return spawnSync(process.execPath, [SCRIPT], {
    encoding: 'utf8',
    env: { ...process.env, MATHTS_OS_RELEASE: file },
  });
}

// Playwright does not export its dependency table, so read it from the bundle.
function playwrightPackages(platform) {
  const bundle = readFileSync(join(PLAYWRIGHT, 'lib', 'coreBundle.js'), 'utf8');
  const entry = bundle.match(
    new RegExp(
      `"${platform.replaceAll('.', '\\.')}": \\{\\s*tools: \\[([^\\]]*)\\],\\s*chromium: \\[([^\\]]*)\\]`
    )
  );
  assert.ok(entry, `playwright-core has no tools and chromium lists for ${platform}`);
  return [entry[1], entry[2]].flatMap((list) => [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
}

for (const version of ['22.04', '24.04', '26.04']) {
  test(`Ubuntu ${version} gets the Chromium packages of the installed Playwright`, (t) => {
    const result = run(t, `NAME="Ubuntu"\nVERSION_ID="${version}"\n`);
    assert.equal(result.status, 0, result.stderr);
    const packages = result.stdout.trim().split('\n');
    assert.ok(packages.length > 20);
    assert.deepEqual(packages.sort(), playwrightPackages(`ubuntu${version}-x64`).sort());
  });
}

test('an unsupported or unreadable release fails and prints no package', (t) => {
  for (const [osRelease, got] of [
    ['VERSION_ID="20.04"\n', '20.04'],
    [undefined, 'unknown'],
  ]) {
    const result = run(t, osRelease);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(
      result.stderr,
      new RegExp(`expected Ubuntu 22\\.04, 24\\.04, 26\\.04; got ${got}`)
    );
  }
});
