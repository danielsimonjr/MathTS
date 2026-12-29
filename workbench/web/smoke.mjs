/** Test the built site under its real subpath in Chromium without a desktop bridge. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import executablePath from 'electron';
import { _electron as electron } from 'playwright';

const route = '/MathTS/Workbench/';
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
};
let offline = false;
const server = createServer(async (req, res) => {
  if (offline) return res.writeHead(503).end();
  const url = new URL(req.url, 'http://127.0.0.1');
  const file = url.pathname.slice(route.length) || 'index.html';
  const type = contentTypes[extname(file)];
  if (!url.pathname.startsWith(route) || !/^[a-z0-9.-]+$/.test(file) || !type)
    return res.writeHead(404).end();
  try {
    const bytes = await readFile(new URL('./dist/' + file, import.meta.url));
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
const temp = await mkdtemp(join(tmpdir(), 'workbench-web-'));
let app;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + route;
  app = await electron.launch({
    executablePath,
    args: [
      ...(process.platform === 'linux'
        ? ['--ozone-platform=headless', '--screen-info={1536x1024}']
        : []),
      '--user-data-dir=' + temp,
      fileURLToPath(new URL('./test-window.cjs', import.meta.url)),
      url,
    ],
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const shot = async (name) => {
    if (process.env.WORKBENCH_WEB_SCREENSHOTS)
      await page.screenshot({ path: join(process.env.WORKBENCH_WEB_SCREENSHOTS, name + '.png') });
  };
  const el = (s) => page.locator(s);
  const click = (s) => el(s).click();
  const text = (s, hasText) => el(s).filter({ hasText }).first().waitFor();
  const state = (re) => text('#state', re);
  const key = (k) => page.keyboard.press(k);
  const resize = async (width, height) => {
    await app.evaluate(
      ({ BrowserWindow }, size) => BrowserWindow.getAllWindows()[0].setContentSize(...size),
      [width, height]
    );
    await page.waitForFunction((w) => innerWidth === w, width);
    const clipped = await page.evaluate(() =>
      ['body', '#commands', '#toolbar', 'main', '.sheet', '#keypad', 'footer'].filter((s) => {
        const node = document.querySelector(s);
        return node.scrollWidth > node.clientWidth + 1;
      })
    );
    assert.deepEqual(clipped, [], 'Content overflow at ' + width + ': ' + clipped);
  };
  await text('[data-id="sum"] .result', /^55$/);
  assert.ok(
    await page.evaluate(
      () =>
        window.workbench.browser &&
        typeof window.require === 'undefined' &&
        typeof window.process === 'undefined'
    )
  );
  await click('#run-all');
  await state(/Completed .*sum = 55/);
  await el('.row .math-display .typeset-equation').first().waitFor();
  await shot('Workbench-web');
  await click('.web-install');
  await text('.offline-state', 'Ready offline');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope), url);
  const links = await el('.install-options a').evaluateAll((nodes) => nodes.map((a) => a.href));
  assert.ok(
    links.every((href) => href.startsWith('https://github.com/danielsimonjr/MathTS/releases'))
  );
  assert.equal(links.length, process.env.WORKBENCH_INSTALLERS === 'true' ? 5 : 1);
  await key('Escape');
  for (const [w, h] of [
    [1024, 768],
    [768, 900],
    [568, 320],
    [320, 640],
    [390, 844],
  ])
    await resize(w, h);
  await el('.row[data-id="sum"] .typeset-equation').waitFor();
  await el('.row[data-id="root"] .typeset-equation').waitFor();
  await el('.row[data-id="angle"] .typeset-equation').waitFor();
  await shot('Workbench-phone');
  await click('.web-install');
  await shot('Workbench-install');
  // The browser can offer installation after the visitor opens this dialog.
  await page.evaluate(() => {
    const prompt = new Event('beforeinstallprompt', { cancelable: true });
    window.dispatchEvent(
      Object.assign(prompt, {
        prompt: async () => {},
        userChoice: Promise.resolve({ outcome: 'dismissed' }),
      })
    );
  });
  await page.getByRole('button', { name: 'Install web app', exact: true }).click();
  await text('.install-options', 'Add to Home Screen');
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await text('.install-options', 'installed on this device');
  await key('Escape');
  await click('.web-file');
  await page.getByText('Export and import…', { exact: true }).click();
  await el('[data-format="pdf"]').waitFor();
  assert.equal(await el('#modal [data-format]').count(), 13);
  assert.ok(await el('#fields').evaluate((node) => node.scrollWidth <= node.clientWidth));
  await key('Escape');
  await click('.convert-toggle');
  await text('#convert-result', '1,024 B');
  await click('.convert-toggle');
  await click('#navigator-toggle');
  await el('#inspector').getByRole('searchbox').fill('sum');
  await click('#inspector [data-cell="sum"]');
  await click('#source-mode');
  await el('[data-four-editor="input"]').waitFor();
  await shot('Workbench-source-phone');

  // HTTP cache is disabled. Force a fresh navigation after the test server stops serving files.
  offline = true;
  const navigation = await page.reload();
  assert.ok(navigation.fromServiceWorker());
  await click('#settings');
  await click('[data-backend-option="wasm"]');
  await el('#modal').getByRole('button', { name: 'Apply' }).click();
  await state(/Using WASM/i);
  await click('#source-mode');
  await el('[data-four-editor="input"]').focus();
  await key('Control+a');
  const source = el('[data-four-editor="input"]');
  await page.keyboard.insertText('# Several lines to scroll\n'.repeat(54));
  await key('Control+Home');
  assert.deepEqual(
    await source.evaluate((input) => {
      const root = input.closest('[data-four-editor="root"]');
      const swipe = (type, y) => {
        const touch = new Touch({ identifier: 1, target: root, clientX: 120, clientY: y });
        return !root.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            cancelable: true,
            touches: type === 'touchend' ? [] : [touch],
          })
        );
      };
      swipe('touchstart', 160);
      const consumed = swipe('touchmove', 65);
      swipe('touchend', 65);
      return [consumed, document.activeElement !== input];
    }),
    [true, true]
  );
  await source.focus();
  await key('Control+a');
  await page.keyboard.type('n * 907');
  await key('ArrowLeft');
  await key('ArrowLeft');
  for (const inputType of ['deleteContentBackward', 'deleteContentForward']) {
    assert.equal(
      await source.evaluate(
        (input, inputType) =>
          !input.dispatchEvent(
            new InputEvent('beforeinput', { inputType, bubbles: true, cancelable: true })
          ),
        inputType
      ),
      true
    );
  }
  await click('#run-cell');
  await state(/Completed .*sum = 70/);
  await click('#notebook-mode');
  await text('[data-id="sum"] .result', /^70$/);
  await click('#viz-toggle');
  await text('[data-viz-badge]', 'Graphviz DOT');
  await el('#viz-drawer img')
    .first()
    .evaluate((img) => img.decode());
  await click('#viz-toggle');
  await click('.convert-toggle');
  await text('#convert-result', '1,024 B');
  // Exercise the phone fallback with native file handles unavailable.
  await page.evaluate(() => {
    for (const key of ['showOpenFilePicker', 'showSaveFilePicker'])
      Object.defineProperty(window, key, { value: undefined });
  });
  const copy = join(temp, 'Offline.mtsw');
  await app.evaluate(({ session }, path) => {
    session.defaultSession.once('will-download', (_event, item) => item.setSavePath(path));
  }, copy);
  await click('.web-file');
  await page.getByText('Save as…', { exact: true }).click();
  await page.getByText('Save as YAML (.mtsw)…', { exact: true }).click();
  await state(/Download requested .*\.mtsw/);
  const deadline = Date.now() + 10000;
  while (!(await readFile(copy).catch(() => false))) {
    if (Date.now() >= deadline) assert.fail('Offline download missing.');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.match(await readFile(copy, 'utf8'), /n \* 7/);
  assert.match(await page.title(), /•/);
  await click('#tabs .current .close');
  await text('#heading', 'Check your download');
  await page.getByText('Keep editing', { exact: true }).click();
  await text('[data-id="sum"] .result', /^70$/);
  await click('#tabs .current .close');
  await page.getByText('I have the copy · Close workbook', { exact: true }).click();
  await text('#tabs', 'Untitled');
  await click('.web-file');
  const chooser = page.waitForEvent('filechooser');
  await el('#fields').getByText('Open workbook', { exact: true }).click();
  await (await chooser).setFiles(copy);
  await text('#tabs', 'Offline.mtsw');
  await click('#run-all');
  await text('[data-id="sum"] .result', /^70$/);
  assert.deepEqual(errors, []);
  console.log(
    'Web desktop, phone, file menu, offline reload, WASM editing, graph and converter passed.'
  );
} finally {
  if (app) {
    // A failed test can leave unsaved edits. Suppress the unload prompt during teardown.
    await app
      .firstWindow()
      .then((page) => page.evaluate(() => window.workbench?.dirty(0)))
      .catch(() => {});
    await app.close();
  }
  server.close();
  await rm(temp, { recursive: true, force: true, maxRetries: 3 });
}
