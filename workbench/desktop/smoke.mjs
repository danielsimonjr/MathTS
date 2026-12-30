/** Exercise the installed native executable independently of any checkout or global Node modules. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { artifact, executable, folder, linux, mac, root, title, windows } from './platform.mjs';

const { _electron: electron } = createRequire(join(root, 'tools', 'package.json'))('playwright');
const temp = mkdtempSync(join(tmpdir(), 'MathTS Workbench '));
const run = (file, args) => execFileSync(file, args, { stdio: 'inherit', timeout: 180_000 });
const mount = join(temp, 'image');
const appDir = join(mac ? mount : temp, folder);
const saved = join(temp, 'Test.mtsw');
let mounted = false;
let app;
try {
  if (mac) {
    mkdirSync(mount);
    run('hdiutil', ['attach', '-readonly', '-nobrowse', '-mountpoint', mount, artifact]);
    mounted = true;
  } else if (linux) {
    run('tar', ['-xzf', artifact, '-C', temp]);
  } else {
    run(artifact, ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/NOICONS', '/DIR=' + appDir]);
  }
  const executablePath = join(appDir, executable);
  const env = { ...process.env };
  delete env.NODE_PATH;
  delete env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  app = await electron.launch({
    executablePath,
    env,
    args: [
      '--user-data-dir=' + join(temp, 'profile'),
      ...(linux ? ['--ozone-platform=headless', '--screen-info={1360x940}'] : []),
    ],
    timeout: 60_000,
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(60_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const packaged = await app.evaluate(({ app, dialog }, file) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file });
    return { packaged: app.isPackaged, name: app.getName() };
  }, saved);
  assert.deepEqual(packaged, { packaged: true, name: title });
  await page.locator('#rows .row[data-id="sum"] .result').filter({ hasText: /^55$/ }).waitFor();
  await page.locator('#rows .row[data-id="sum"] img.typeset-equation').waitFor();
  await page.locator('#convert-result').filter({ hasText: '1,024 B' }).waitFor();
  await page.locator('#rows .row[data-id="n"] textarea').fill('11');
  await page.locator('#run-all').click();
  await page.locator('#rows .row[data-id="sum"] .result').filter({ hasText: /^66$/ }).waitFor();
  await page.locator('#save').click();
  await page
    .locator('#state')
    .filter({ hasText: /Saved Test\.mtsw/ })
    .waitFor();
  assert.match(readFileSync(saved, 'utf8'), /66/);
  assert.deepEqual(errors, []);
  console.log('Packaged desktop launch, equation preview, computation and save passed.');
} finally {
  if (app) {
    await app
      .evaluate(({ dialog }) => {
        dialog.showMessageBoxSync = () => 1;
      })
      .catch(() => {});
    await app.close();
  }
  if (mounted) run('hdiutil', ['detach', mount]);
  const uninstaller = join(appDir, 'unins000.exe');
  if (windows && existsSync(uninstaller))
    run(uninstaller, ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART']);
  rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
