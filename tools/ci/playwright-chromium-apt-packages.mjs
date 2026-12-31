#!/usr/bin/env node
/**
 * Apt packages Playwright needs for Chromium on Ubuntu 22.04, 24.04 and 26.04 x64.
 * Derived from playwright@1.62.1 nativeDeps. ubuntu26.04-x64 chromium + tools
 * is the same list as ubuntu24.04-x64. Ubuntu 22.04 has no t64 package names.
 * tools/test/playwright-chromium-apt-packages.test.mjs compares the lists with
 * the installed Playwright.
 *
 * MATHTS_OS_RELEASE names another os-release file (default /etc/os-release).
 */
import { readFileSync } from 'node:fs';

const TOOLS = [
  'xvfb',
  'fonts-noto-color-emoji',
  'fonts-unifont',
  'libfontconfig1',
  'libfreetype6',
  'xfonts-cyrillic',
  'xfonts-scalable',
  'fonts-liberation',
  'fonts-ipafont-gothic',
  'fonts-wqy-zenhei',
  'fonts-tlwg-loma-otf',
  'fonts-freefont-ttf',
];

const JAMMY_CHROMIUM = [
  'libasound2',
  'libatk-bridge2.0-0',
  'libatk1.0-0',
  'libatspi2.0-0',
  'libcairo2',
  'libcups2',
  'libdbus-1-3',
  'libdrm2',
  'libgbm1',
  'libglib2.0-0',
  'libnspr4',
  'libnss3',
  'libpango-1.0-0',
  'libwayland-client0',
  'libx11-6',
  'libxcb1',
  'libxcomposite1',
  'libxdamage1',
  'libxext6',
  'libxfixes3',
  'libxkbcommon0',
  'libxrandr2',
];

const NOBLE_CHROMIUM = [
  'libasound2t64',
  'libatk-bridge2.0-0t64',
  'libatk1.0-0t64',
  'libatspi2.0-0t64',
  'libcairo2',
  'libcups2t64',
  'libdbus-1-3',
  'libdrm2',
  'libgbm1',
  'libglib2.0-0t64',
  'libnspr4',
  'libnss3',
  'libpango-1.0-0',
  'libx11-6',
  'libxcb1',
  'libxcomposite1',
  'libxdamage1',
  'libxext6',
  'libxfixes3',
  'libxkbcommon0',
  'libxrandr2',
];

const CHROMIUM_BY_VERSION = new Map([
  ['22.04', JAMMY_CHROMIUM],
  ['24.04', NOBLE_CHROMIUM],
  ['26.04', NOBLE_CHROMIUM],
]);

function ubuntuVersionId() {
  try {
    const osRelease = readFileSync(process.env.MATHTS_OS_RELEASE || '/etc/os-release', 'utf8');
    const match = osRelease.match(/^VERSION_ID="([^"]+)"/m);
    return match ? match[1] : 'unknown';
  } catch {
    return 'unknown';
  }
}

const versionId = ubuntuVersionId();
const chromium = CHROMIUM_BY_VERSION.get(versionId);
if (!chromium) {
  const supported = [...CHROMIUM_BY_VERSION.keys()].join(', ');
  console.error(
    `playwright-chromium-apt-packages.mjs: expected Ubuntu ${supported}; got ${versionId}. Package list may be wrong`
  );
  process.exit(1);
}

for (const pkg of [...TOOLS, ...chromium]) {
  console.log(pkg);
}
