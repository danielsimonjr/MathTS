/** Exercise the built desktop app. Only native OS dialogs are stubbed. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import executablePath from 'electron';
import { _electron as electron } from 'playwright';

const temp = await mkdtemp(join(tmpdir(), 'mathts-workbench-'));
const file = join(temp, 'Series.mtsw');
const html = join(temp, 'Series.html');
const dot = join(temp, 'Series.dot');
const graphSvg = join(temp, 'Series.svg');
const archive = join(temp, 'Series.mdz');
const first = join(temp, 'First.mdz');
const empty = join(temp, 'Empty.mtsw');
let app;
try {
  const env = { ...process.env };
  delete env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  app = await electron.launch({
    executablePath,
    env,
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
    ({ BrowserWindow, dialog }, { file, html, dot, graphSvg, archive, first }) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
      dialog.showSaveDialog = async (_win, options) => ({
        canceled: false,
        filePath: options.defaultPath.endsWith('.html')
          ? html
          : options.defaultPath.endsWith('.dot')
            ? dot
            : options.defaultPath.endsWith('.svg')
              ? graphSvg
              : options.defaultPath === 'Getting started.mdz'
                ? first
                : options.defaultPath.endsWith('.mdz')
                  ? archive
                  : file,
      });
      const { webContents } = BrowserWindow.getAllWindows()[0];
      const { sandbox, nodeIntegration, contextIsolation, webSecurity } =
        webContents.getLastWebPreferences();
      return { sandbox, nodeIntegration, contextIsolation, webSecurity };
    },
    { file, html, dot, graphSvg, archive, first }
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
  const focused = (locator) => locator.evaluate((element) => element === document.activeElement);
  await result('sum', /^55$/);
  await result('check', /Passed/);
  const displayedSum = row('sum').locator('img.typeset-equation');
  await displayedSum.waitFor();
  assert.equal(await displayedSum.getAttribute('alt'), await editor('sum').inputValue());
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
  await page.keyboard.press('Control+Enter');
  await result('sum', /^66$/);
  await state(/Completed .*sum = 66/);
  assert.ok(await focused(editor('sum')));
  await result('check', /Stale/);
  await click('#run-all');
  await result('check', /Failed/);
  await page.keyboard.press('Control+p');
  await page.getByRole('button', { name: 'Problems (1)' }).click();
  await click('#inspector [data-cell="check"]');
  assert.ok(await focused(editor('check')));

  // Ctrl+S while editing preserves active textarea focus.
  await editor('sum').focus();
  await page.keyboard.press('Control+s');
  await state(/Saved First\.mdz/);
  assert.equal((await readFile(first)).subarray(0, 2).toString(), 'PK');
  assert.equal(
    await page.evaluate(() => document.activeElement?.closest('.row')?.getAttribute('data-id')),
    'sum'
  );
  await click('#save-options');
  await modal.getByRole('button', { name: /Save as YAML/ }).click();
  await state(/Saved Series\.mtsw/);
  assert.match(await readFile(file, 'utf8'), /output: 66/);

  await click('#export');
  await state(/exported/i);
  assert.match(await readFile(html, 'utf8'), /66/);
  // File shortcuts such as Ctrl+S still work when focus is inside the library search box.
  const librarySearch = page.locator('#library').getByRole('searchbox');
  await librarySearch.focus();
  await page.keyboard.press('Control+s');
  await state(/saved/i);
  assert.ok(await focused(librarySearch));
  await click('#tabs .tab.current .close');
  await click('#open');
  await result('sum', /^66$/);
  assert.ok(await focused(editor('n')));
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
  await page.keyboard.press('Control+o');
  await result('sum', /^66$/);
  assert.ok(await focused(editor('n')));
  assert.equal(await page.locator('#state').textContent(), 'MDZ · Stored values may be stale');
  await editor('n').fill('10');

  // Opening a damaged document must leave the unsaved editor and its original file intact.
  const savedBytes = await readFile(archive);
  const tabCount = await page.locator('#tabs .tab').count();
  const damagedYaml = join(temp, 'Truncated.mtsw');
  const damagedArchive = join(temp, 'Truncated.mdz');
  await writeFile(damagedYaml, 'cells: [\n');
  await writeFile(damagedArchive, savedBytes.subarray(0, -12));
  for (const path of [damagedYaml, damagedArchive]) {
    await app.evaluate(({ dialog }, target) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [target] });
    }, path);
    await page.keyboard.press('Control+o');
    await page.waitForFunction(
      (count) =>
        document.querySelector('#modal').open ||
        document.querySelectorAll('#tabs .tab').length !== count,
      tabCount
    );
    assert.equal(await page.locator('#tabs .tab').count(), tabCount);
    assert.ok(await focused(modal.getByRole('button', { name: 'Close', exact: true })));
    const reason = await modal.locator('p.error:visible').textContent();
    assert.match(reason, path === damagedYaml ? /YAML|parse|sequence/i : /MDZ|ZIP/i);
    assert.equal(await page.locator('#state').textContent(), reason);
    await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'hidden' });
    assert.ok(await focused(editor('n')));
    assert.equal(await editor('n').inputValue(), '10');
    assert.deepEqual(await readFile(archive), savedBytes);
  }
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
  }, archive);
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

  // Saving from the tab strip keeps the focused control on the same sheet.
  // Closing that inactive sheet returns focus to the current workbook button.
  const inactiveClose = page.locator('#tabs .tab:not(.current) .close');
  await inactiveClose.focus();
  await page.keyboard.press('Control+s');
  await state(/Saved Series\.mdz/);
  assert.ok(await focused(inactiveClose));
  await page.keyboard.press('Enter');
  await inactiveClose.waitFor({ state: 'detached' });
  assert.ok(await focused(page.locator('#tabs [aria-current="page"]')));

  await writeFile(empty, 'version: "1.0"\ncells: []\n');
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
  }, empty);
  await page.keyboard.press('Control+o');
  const firstCell = page.getByRole('button', { name: 'Add your first cell' });
  await firstCell.waitFor();
  assert.ok(await focused(firstCell));
  await click('#tabs .tab.current .close');
  await result('sum', /^55$/);
  assert.ok(await focused(editor('n')));

  await page.keyboard.press('Control+n');
  const input = editor('cell1');
  assert.ok(await focused(input));
  await input.fill('1 + ');
  await input.press('End');
  await librarySearch.fill('abs(x)');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'library-insert');
  assert.equal(await input.inputValue(), '1 + ');
  await click('#library-insert');
  assert.equal(await input.inputValue(), '1 + abs(-12)');
  // Library insertion selects the first argument for replacement by the keypad.
  await click('#keypad-toggle');
  await page.locator('#keypad [data-digit]').filter({ hasText: /^7$/ }).click();
  assert.equal(await input.inputValue(), '1 + abs(7)');
  await input.press('Control+Enter');
  await result('cell1', /^8$/);
  assert.ok(await focused(input));
  await click('#run-cell');
  await state(/Completed .*cell1 = 8/);
  assert.ok(await focused(page.locator('#run-cell')));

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
  assert.ok(await focused(page.locator('#run-all')));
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
  await page.getByRole('button', { name: 'Edit cell1', exact: true }).click();
  const cellId = modal.getByLabel('Cell ID');
  await cellId.fill('1bad');
  await cellId.press('Enter');
  assert.ok(await focused(cellId));
  await cellId.fill('base');
  await cellId.press('Enter');
  assert.ok(await focused(editor('base')));
  await page.keyboard.press('Control+w');
  await modal.getByRole('button', { name: /discard/i }).click();
  await result('sum', /^55$/);
  assert.ok(await focused(editor('n')));

  // v3.0.0 UI flows: Visualization Pane (SciEngJS Graphviz + FourJS 3D), Export picker, Backend controls
  await click('#viz-toggle');
  const graph = page.locator('#viz-drawer img[alt="Workbook dependency graph"]');
  const svgButton = page.locator('#viz-drawer').getByRole('button', { name: '.svg', exact: true });
  const checkGraph = async (expected, count = 1) => {
    await graph.waitFor();
    assert.ok(
      (await page.locator('#viz-panel-graph .viz-meta').textContent()).startsWith(count + ' cell')
    );
    const visibleGraph = await graph.getAttribute('src');
    await svgButton.click();
    await state(/Exported SVG graph/);
    const savedGraph = await readFile(graphSvg);
    assert.equal(visibleGraph, 'data:image/svg+xml;base64,' + savedGraph.toString('base64'));
    assert.match(savedGraph.toString(), expected);
  };
  await checkGraph(/sum/, 6);
  // Inspect the loading state synchronously, before even a cached render can complete.
  assert.ok(
    await page.evaluate(() => {
      document.getElementById('new').click();
      const buttons = [
        ...document.querySelectorAll(
          '#viz-drawer .viz-toolbar [role=button], #viz-drawer .viz-toolbar button'
        ),
      ];
      return (
        buttons.length > 0 &&
        buttons.every(
          (button) => button.disabled || button.getAttribute('aria-disabled') === 'true'
        )
      );
    })
  );
  await checkGraph(/cell1/);
  await page.getByRole('button', { name: 'Edit cell1', exact: true }).click();
  await cellId.fill('renamed');
  await cellId.press('Enter');
  await checkGraph(/renamed/);
  await click('#add');
  await modal.getByRole('button', { name: 'Code', exact: true }).click();
  await checkGraph(/cell1/, 2);
  for (const name of ['cell1', 'renamed']) {
    await page.getByRole('button', { name: 'Edit ' + name, exact: true }).click();
    await modal.getByRole('button', { name: 'Delete cell' }).click();
    if (name === 'cell1') await checkGraph(/renamed/);
  }
  assert.ok(await svgButton.isDisabled());
  assert.equal(await graph.count(), 0);
  assert.ok(await focused(firstCell));
  await page.keyboard.press('Control+z');
  await checkGraph(/renamed/);
  await page.locator('#viz-drawer [role="tab"]').filter({ hasText: 'Output' }).click();
  assert.equal(await svgButton.isDisabled(), true);
  await page.keyboard.press('Control+w');
  await modal.getByRole('button', { name: /discard/i }).click();
  const output = page.locator('#viz-panel-output');
  await editor('sum').click();
  assert.match(await output.textContent(), /sum \(code\).*55/);
  await editor('check').click();
  assert.match(await output.textContent(), /check \(test\).*Not run/);
  await editor('n').fill('11');
  await editor('sum').click();
  assert.match(await output.textContent(), /sum \(code\).*Stale/);
  await page.keyboard.press('Control+z');
  await page.locator('#viz-drawer [role="tab"]').filter({ hasText: '3D View' }).click();
  await page
    .locator('#viz-drawer [data-viz-badge]')
    .filter({ hasText: /FourJS/ })
    .waitFor();
  const viewport = page.locator('.fourjs-viewport');
  const saveScene = async () => {
    await svgButton.click();
    await state(/Exported SVG scene/);
    return readFile(graphSvg, 'utf8');
  };
  const home = await saveScene();
  assert.match(home, /<svg/);
  const bounds = await viewport.boundingBox();
  assert.ok(bounds);
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 45, y - 24);
  await page.mouse.up();
  await page.locator('#viz-tab-output').click();
  await page.locator('#viz-tab-3d-view').click();
  assert.ok((await saveScene()) !== home, 'Orbit and tab switch must retain the camera on export');
  await viewport.dblclick();
  assert.ok((await saveScene()) === home, 'Reset must restore the original camera');
  await click('#viz-toggle');

  await click('#export-options');
  await modal.locator('[data-format="dot"]').click();
  await state(/Exported DOT/i);
  assert.match(await readFile(dot, 'utf8'), /digraph deps/);

  await click('#settings');
  await modal.locator('[data-backend-option="js"]').waitFor();
  await modal.locator('[data-control="timing-overlay"]').waitFor();
  await modal.locator('[data-backend-option="webgpu"]').click();
  await modal.getByRole('button', { name: 'Apply' }).click();
  await state(/Using (JS|WebGPU)/);
  assert.equal(await page.evaluate(() => localStorage.getItem('backend')), 'webgpu');
  const diagnostics = await page.evaluate(() => window.workbench.backendDiagnostics());
  assert.equal(diagnostics.requested, 'webgpu');
  if (diagnostics.active === 'js') await state(/WebGPU.*falling back to js/i);
  await page.keyboard.press('Control+n');
  await editor('cell1').fill('6 * 7');
  await page.keyboard.press('Control+Enter');
  await state(/Completed .*cell1 = 42/);
  if (diagnostics.active === 'js') await state(/Completed .*WebGPU.*falling back to js/i);
  await click('#settings');
  await modal.locator('[data-backend-option="webgpu"][aria-checked="true"]').waitFor();
  if (diagnostics.active === 'js') {
    await modal
      .locator('[data-control="backend-diagnostics"]')
      .filter({ hasText: /falling back to js/i })
      .waitFor();
  }
  await modal.locator('[data-backend-option="js"]').click();
  await modal.getByRole('button', { name: 'Apply' }).click();
  await state(/Using JS/);
  await click('#tabs .tab.current .close');
  await modal.getByRole('button', { name: /discard/i }).click();

  // Hold the native YAML rewrite prompt open while the user closes or edits the sheet.
  const notes = join(temp, 'Notes.mtsw');
  const source = '# Keep this note\nversion: "1.0"\ncells:\n  - id: base\n    code: "1 + 2"\n';
  await writeFile(notes, source);
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
  }, notes);
  await page.keyboard.press('Control+o');
  await editor('base').fill('8 * 7');
  const confirmRewrite = async (response, duringSave) => {
    const prompt = await app.evaluateHandle(({ dialog }) => {
      const original = dialog.showMessageBox;
      const ready = Promise.withResolvers();
      const answer = Promise.withResolvers();
      const timeout = setTimeout(ready.reject, 30_000, new Error('Missing YAML rewrite prompt'));
      dialog.showMessageBox = async () => {
        clearTimeout(timeout);
        dialog.showMessageBox = original;
        ready.resolve();
        return answer.promise;
      };
      return { shown: ready.promise, choose: answer.resolve };
    });
    await page.keyboard.press('Control+s');
    await prompt.evaluate(({ shown }) => shown);
    await duringSave();
    await prompt.evaluate(({ choose }, response) => choose({ response }), response);
    await prompt.dispose();
  };
  await confirmRewrite(0, async () => {
    await page.keyboard.press('Control+w');
    await state(/Wait for the save to finish/);
  });
  await state(/^Save cancelled$/);
  assert.equal(await readFile(notes, 'utf8'), source);
  await confirmRewrite(1, () => editor('base').fill('9 * 9'));
  await state(/^Saved Notes\.mtsw · Newer edits unsaved$/);
  assert.match(await readFile(notes, 'utf8'), /8 \* 7/);
  assert.equal(await editor('base').inputValue(), '9 * 9');
  assert.ok(await focused(editor('base')));
  assert.match(await page.title(), /•/);
  await page.keyboard.press('Control+s');
  await state(/^Saved Notes\.mtsw$/);
  assert.match(await readFile(notes, 'utf8'), /9 \* 9/);
  await page.keyboard.press('Control+w');

  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(820, 620)
  );
  await click('#library-toggle');
  await librarySearch.waitFor();
  await click('#library-toggle');
  await librarySearch.waitFor({ state: 'hidden' });
  await editor('sum').click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  // The compact Navigator yields to the editor when a shortcut switches workbooks or modes.
  const press = (key) => page.keyboard.press(key);
  const inspector = page.locator('#inspector');
  await press('Control+p');
  await inspector.getByRole('searchbox').fill('#3');
  await press('Enter');
  await inspector.waitFor({ state: 'hidden' });
  assert.ok(await focused(editor('root')));
  await press('Control+p');
  await press('Control+e');
  await inspector.waitFor({ state: 'hidden' });
  const surface = page.locator('.code-surface');
  const sourceInput = surface.locator('[data-four-editor="input"]');
  assert.ok(await focused(sourceInput));
  await press('F6');
  assert.ok(await focused(page.getByRole('button', { name: 'Find (Ctrl+F)' })));
  await click('#notebook-mode');
  assert.equal(await surface.count(), 0);
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(1340, 910)
  );
  await inspector.waitFor();

  // Accept a real MathTS completion and run through the workbook command palette.
  await press('Control+n');
  await press('Control+e');
  await page.keyboard.type('sq');
  await press('Control+Space');
  await surface.getByRole('option').filter({ hasText: 'sqrt' }).first().waitFor();
  await press('Enter');
  await page.keyboard.type('16');
  const palette = async (name) => {
    await press('F1');
    const search = surface.getByLabel('Type a command');
    await search.fill(name);
    await search.press('Enter');
  };
  await palette('Run cell');
  await state(/Completed .*cell1 = 4$/);
  await page.locator('.source-output img[alt="sqrt(16)"]').waitFor();
  await palette('Paste');
  assert.ok(await focused(sourceInput));
  assert.match(await page.locator('.source-status').innerText(), /Press (Ctrl\+|⌘)V/);
  await press('Control+h');
  await surface.getByLabel('Replace', { exact: true }).first().waitFor();
  await press('Escape');
  await press('Control+e');
  assert.equal(await input.inputValue(), 'sqrt(16)');
  await result('cell1', /^4$/);
  await input.selectText();
  await press('Control+e');
  await page.keyboard.type('5 + 3');
  await state(/Run again/);
  await palette('Undo');
  await press('Control+y');
  await press('Home');
  await press('Shift+ArrowRight');
  const tab = await page.locator('#tabs .current button').first().getAttribute('aria-label');
  await press('Control+n');
  await page.getByRole('button', { name: tab, exact: true }).click();
  await press('4');
  await press('Control+Enter');
  await state(/Completed .*cell1 = 7$/);
  await press('Control+e');
  assert.equal(await input.inputValue(), '4 + 3');
  await click('#add');
  await modal.getByRole('button', { name: 'Markdown', exact: true }).click();
  await editor('cell2').fill('# Results\n- **Total** <img src="bad">');
  await input.focus();
  const note = row('cell2').locator('.math-display');
  assert.equal(await note.locator('h2').textContent(), 'Results');
  assert.equal(await note.locator('li strong').textContent(), 'Total');
  assert.equal(await note.locator('img').count(), 0);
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
