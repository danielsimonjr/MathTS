import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { signMacApp } from './sign-mac.mjs';

test('seal Electron framework resources after nested code, including bundles with linker signatures', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mac-signing-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const app = join(dir, 'MathTS Workbench.app');
  const frameworks = join(app, 'Contents', 'Frameworks');
  const framework = join(frameworks, 'Electron Framework.framework');
  const variant = join(framework, 'Versions', 'A');
  const helper = join(frameworks, 'Electron Helper (GPU).app');
  const reactive = join(frameworks, 'ReactiveObjC.framework');
  const library = join(variant, 'Libraries', 'libffmpeg.dylib');
  const crashpad = join(variant, 'Helpers', 'chrome_crashpad_handler');
  for (const path of [join(variant, 'Libraries'), join(variant, 'Helpers'), helper, reactive])
    mkdirSync(path, { recursive: true });
  writeFileSync(library, '');
  writeFileSync(crashpad, '');
  symlinkSync(variant, join(framework, 'Versions', 'Current'), 'junction');
  const calls = [];
  signMacApp(app, (tool, args) => {
    assert.equal(tool, 'codesign');
    calls.push(args);
  });
  assert.deepEqual(calls.pop(), ['--verify', '--deep', '--strict', '--verbose=3', app]);
  for (const args of calls)
    assert.deepEqual(args.slice(0, -1), ['--force', '--sign', '-', '--timestamp=none']);
  const paths = calls.map((args) => args.at(-1));
  assert.deepEqual([...paths].sort(), [library, crashpad, framework, reactive, helper, app].sort());
  assert.ok(paths.indexOf(library) < paths.indexOf(framework));
  assert.ok(paths.indexOf(crashpad) < paths.indexOf(framework));
  assert.equal(paths.at(-1), app);
});
