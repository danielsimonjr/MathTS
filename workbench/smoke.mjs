/** Exercise the built desktop app. Only native OS dialogs are stubbed. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import executablePath from 'electron';
import { _electron as electron } from 'playwright';

const temp = await mkdtemp(join(tmpdir(), 'mathts-workbench-'));
const file = join(temp, 'Series.mtsw');
const html = join(temp, 'Series.html');
const dot = join(temp, 'Series.dot');
const archive = join(temp, 'Series.mdz');
let app;
try {
  app = await electron.launch({
    executablePath,
    args: [
      ...(process.platform === 'linux'
        ? ['--ozone-platform=headless', '--screen-info={1360x940}']
        : []),
      '--user-data-dir=' + join(temp, 'profile'),
      fileURLToPath(new URL('./dist/main.mjs', import.meta.url)),
    ],
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(30_000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const settings = await app.evaluate(
    ({ BrowserWindow, dialog }, { file, html, dot, archive }) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
      dialog.showSaveDialog = async (_win, options) => ({
        canceled: false,
        filePath: options.defaultPath.endsWith('.html')
          ? html
          : options.defaultPath.endsWith('.dot')
            ? dot
            : options.defaultPath.endsWith('.mdz')
              ? archive
              : file,
      });
      const { webContents } = BrowserWindow.getAllWindows()[0];
      const { sandbox, nodeIntegration, contextIsolation, webSecurity } =
        webContents.getLastWebPreferences();
      return { sandbox, nodeIntegration, contextIsolation, webSecurity };
    },
    { file, html, dot, archive }
  );
  assert.deepEqual(settings, {
    sandbox: true,
    nodeIntegration: false,
    contextIsolation: true,
    webSecurity: true,
  });
  const row = (id) => page.locator('#rows .row[data-id="' + id + '"]');
  const editor = (id) => row(id).locator('textarea');
  const result = (id, hasText) => row(id).locator('.result').filter({ hasText }).waitFor();
  const click = (selector) => page.locator(selector).click();
  const state = (hasText) => page.locator('#state').filter({ hasText }).waitFor();
  await result('sum', /^55$/);
  await result('check', /Passed/);
  await page.locator('#convert-result').filter({ hasText: '1,024 B' }).waitFor();
  assert.ok(
    await page.evaluate(() => {
      return (
        typeof window.require === 'undefined' &&
        typeof window.process === 'undefined' &&
        !window.ipcRenderer &&
        !window.workbench.invoke &&
        !window.workbench.send &&
        window.open('about:blank') === null
      );
    })
  );
  if (process.env.WORKBENCH_SCREENSHOT)
    await page.screenshot({ path: process.env.WORKBENCH_SCREENSHOT });

  const modal = page.locator('#modal');
  await page.getByRole('button', { name: 'Edit sum', exact: true }).click();
  await modal.getByRole('button', { name: 'Preview equation' }).click();
  const image = modal.locator('img.equation');
  const previewOutcome = modal.locator('img.equation, p.error');
  await previewOutcome.first().waitFor();
  if (await modal.locator('p.error').isVisible()) {
    assert.fail('Equation preview failed: ' + (await modal.locator('p.error').textContent()));
  }
  await image.evaluate((element) => element.decode());
  assert.match(await image.getAttribute('src'), /^data:image\/png;base64,/);
  await page.keyboard.press('Escape');

  await editor('n').fill('11');
  assert.match(await page.title(), /•.*MathTS Workbench$/);
  await result('sum', /Stale/);
  await result('root', /Stale/);
  await result('check', /Stale/);
  await editor('sum').click();
  await click('#run-cell');
  await result('sum', /^66$/);
  await result('check', /Stale/);
  await click('#run-all');
  await result('check', /Failed/);

  // Ctrl+S while editing preserves active textarea focus.
  await editor('sum').focus();
  await page.keyboard.press('Control+s');
  await state(/saved/i);
  assert.equal(
    await page.evaluate(() => document.activeElement?.closest('.row')?.getAttribute('data-id')),
    'sum'
  );
  assert.match(await readFile(file, 'utf8'), /output: 66/);

  await click('#export');
  await state(/exported/i);
  assert.match(await readFile(html, 'utf8'), /66/);
  // File shortcuts such as Ctrl+S still work when focus is inside the library search box.
  await page.getByRole('searchbox').focus();
  await page.keyboard.press('Control+s');
  await state(/saved/i);
  await click('#tabs .tab.current .close');
  await click('#open');
  await result('sum', /^66$/);
  assert.equal(await editor('n').inputValue(), '11');

  await click('#save-options');
  await modal.getByRole('button', { name: /Save as MDZ/ }).click();
  await state(/Saved Series\.mdz/);
  assert.equal((await readFile(archive)).subarray(0, 2).toString(), 'PK');
  await result('check', /Not run/);
  await click('#tabs .tab.current .close');
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
    dialog.showMessageBoxSync = (_win, options) => (options.buttons.includes('Run once') ? 0 : 1);
  }, archive);
  await click('#open');
  await result('sum', /^66$/);
  await editor('n').fill('10');
  await click('#run-all');
  await state(/Run cancelled/);
  await result('sum', /Stale/);
  await app.evaluate(({ dialog }) => {
    dialog.showMessageBoxSync = (_win, options) => (options.buttons.includes('Run once') ? 1 : 0);
  });
  await click('#run-all');
  await result('sum', /^55$/);
  await result('check', /Passed/);
  await click('#save');
  await state(/Saved Series\.mdz/);
  await click('#tabs .tab.current .close');
  await click('#open');
  await result('sum', /^55$/);
  await result('check', /Not run/);
  assert.equal(await editor('n').inputValue(), '10');
  assert.match(await readFile(file, 'utf8'), /output: 66/);
  await click('#export');
  await state(/exported/i);
  const report = await readFile(html, 'utf8');
  assert.match(report, /Stored values may be stale/);
  assert.doesNotMatch(report, /cell-test pass/);

  await click('#new');
  const input = editor('cell1');
  await input.fill('1 + ');
  await input.press('End');
  await page.getByRole('searchbox').fill('abs(x)');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'library-insert');
  assert.equal(await input.inputValue(), '1 + ');
  await click('#library-insert');
  assert.equal(await input.inputValue(), '1 + abs(-12)');
  // Library insertion selects the first argument for replacement by the keypad.
  await page.locator('#keypad [data-digit]').filter({ hasText: /^7$/ }).click();
  assert.equal(await input.inputValue(), '1 + abs(7)');
  await input.press('Control+Enter');
  await result('cell1', /^8$/);

  // Enter in converter input focuses Insert; Markdown cells stay clean after Run all;
  // Ctrl+Z / Ctrl+Shift+Z undo and redo worksheet mutations.
  await page.locator('#convert-value').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'convert-insert');
  await click('#add');
  await modal.getByRole('button', { name: 'Markdown', exact: true }).click();
  await editor('cell2').fill('# Heading note');
  await click('#run-all');
  await state(/Completed · 2 cells/);
  assert.equal(await row('cell2').locator('.result').textContent(), '—');
  assert.equal(await row('cell2').locator('.result').isDisabled(), true);
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  assert.equal(await page.locator('#rows .row').count(), 1);
  await page.keyboard.press('Control+Shift+Z');
  assert.equal(await page.locator('#rows .row').count(), 2);
  await page.keyboard.press('Control+z');
  assert.equal(await page.locator('#rows .row').count(), 1);

  // Closing the native window and closing a single tab use separate prompts.
  const buttons = await app.evaluate(({ BrowserWindow, dialog }) => {
    let choices;
    dialog.showMessageBoxSync = (_win, options) => {
      choices = options.buttons;
      return 0;
    };
    BrowserWindow.getAllWindows()[0].close();
    return choices;
  });
  assert.deepEqual(buttons, ['Cancel', 'Discard changes']);
  await click('#tabs .tab.current .close');
  await modal.waitFor();
  await page.keyboard.press('Escape');
  await modal.waitFor({ state: 'hidden' });
  assert.equal(await input.inputValue(), '1 + abs(7)');
  await click('#tabs .tab.current .close');
  await modal.getByRole('button', { name: /discard/i }).click();
  await result('sum', /^55$/);

  // v3.0.0 UI flows: Visualization Pane (SciEngJS Graphviz + FourJS 3D), Export picker, Backend controls
  await click('#viz-toggle');
  await page.locator('#viz-drawer img[alt="Workbook dependency graph"]').waitFor();
  await page.locator('#viz-drawer [role="tab"]').filter({ hasText: '3D View' }).click();
  await page
    .locator('#viz-drawer [data-viz-badge]')
    .filter({ hasText: /FourJS/ })
    .waitFor();
  await click('#viz-toggle');

  await click('#export-options');
  await modal.locator('[data-format="dot"]').click();
  await state(/Exported DOT/i);
  assert.match(await readFile(dot, 'utf8'), /digraph deps/);

  await click('#settings');
  await modal.locator('[data-backend-option="js"]').waitFor();
  await modal.locator('[data-control="timing-overlay"]').waitFor();
  await page.keyboard.press('Escape');

  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(820, 620)
  );
  await click('#library-toggle');
  await page.getByRole('searchbox').waitFor();
  await click('#library-toggle');
  await page.getByRole('searchbox').waitFor({ state: 'hidden' });
  await editor('sum').click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('Workbench desktop smoke passed');
} finally {
  if (app) {
    // Avoid an OS discard prompt if a failed assertion left a dirty document.
    await app
      .evaluate(({ dialog }) => {
        dialog.showMessageBoxSync = () => 1;
      })
      .catch(() => {});
    await app.close();
  }
  await rm(temp, { recursive: true, force: true });
}
