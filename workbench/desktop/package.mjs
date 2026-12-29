/** Assemble and package the native Electron distribution using the prepared kit. */
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { artifact, executable, folder, linux, mac, root, title, windows } from './platform.mjs';

const runtime = join(root, 'runtime');
const tools = join(root, 'tools');
const stage = join(root, 'stage');
const appDir = join(stage, folder);
const resources = mac ? join(appDir, 'Contents', 'Resources') : join(appDir, 'resources');
const payload = join(resources, 'app');
const run = (file, args, cwd = root) => execFileSync(file, args, { cwd, stdio: 'inherit' });
const manifest = JSON.parse(readFileSync(join(runtime, 'package.json'), 'utf8'));

if (existsSync(appDir) || existsSync(artifact))
  throw new Error('Use a fresh kit for each package.');
for (const dir of [runtime, tools]) {
  const args = [
    'ci',
    '--ignore-scripts',
    '--no-bin-links',
    '--no-audit',
    '--no-fund',
    '--prefer-offline',
  ];
  if (windows) run('cmd.exe', ['/d', '/c', 'npm', ...args], dir);
  else run('npm', args, dir);
}

// No dependency install scripts run except the pinned Electron installer,
// which checks the native download against the package's bundled checksums.
const electron = join(tools, 'node_modules', 'electron');
run(process.execPath, [join(electron, 'install.js')], tools);
const dist = join(electron, 'dist');
const version = readFileSync(join(dist, 'version'), 'utf8').trim().replace(/^v/, '');
const expected = JSON.parse(readFileSync(join(tools, 'package.json'), 'utf8')).dependencies
  .electron;
if (version !== expected) throw new Error('Unexpected Electron version: ' + version);

mkdirSync(stage, { recursive: true });
mkdirSync(dirname(artifact), { recursive: true });
renameSync(mac ? join(dist, 'Electron.app') : dist, appDir);
renameSync(
  mac
    ? join(appDir, 'Contents', 'MacOS', 'Electron')
    : join(appDir, windows ? 'electron.exe' : 'electron'),
  join(appDir, executable)
);
rmSync(join(resources, 'default_app.asar'), { force: true });
mkdirSync(payload);
renameSync(join(runtime, 'node_modules'), join(payload, 'node_modules'));
const { name, productName, type, main } = manifest;
writeFileSync(
  join(payload, 'package.json'),
  JSON.stringify({ name, productName, type, main, version: manifest.version }, null, 2) + '\n'
);
for (const file of [
  'main.mjs',
  'preload.cjs',
  'worker.mjs',
  'document-worker.mjs',
  'preview-worker.mjs',
  'scieng-worker.mjs',
  'index.html',
  'renderer.js',
]) {
  if (!existsSync(join(payload, dirname(main), file)))
    throw new Error('Missing packaged resource: ' + file);
}
if (mac) {
  const plist = join(appDir, 'Contents', 'Info.plist');
  const metadata = {
    CFBundleIdentifier: 'com.danielsimonjr.mathts-workbench',
    CFBundleName: title,
    CFBundleDisplayName: title,
    CFBundleExecutable: title,
    CFBundleShortVersionString: manifest.version,
    CFBundleVersion: manifest.version.split('-')[0],
  };
  for (const [key, value] of Object.entries(metadata)) {
    run('plutil', ['-replace', key, '-string', value, plist]);
  }
  const icons = join(root, 'workbench.iconset');
  mkdirSync(icons);
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const px = String(size * scale);
      const file = 'icon_' + size + 'x' + size + (scale === 2 ? '@2x' : '') + '.png';
      run('sips', ['-z', px, px, 'icon.png', '--out', join(icons, file)]);
    }
  }
  run('iconutil', ['-c', 'icns', icons, '-o', join(resources, 'electron.icns')]);
  // Preserve the signed Electron framework and helper apps. This outer ad-hoc
  // signature supports local launch. Public notarization requires developer credentials.
  run('codesign', ['--force', '--sign', '-', '--timestamp=none', appDir]);
  run('codesign', ['--verify', '--deep', '--strict', appDir]);
  symlinkSync('/Applications', join(stage, 'Applications'));
  run('hdiutil', ['create', '-volname', title, '-srcfolder', stage, '-format', 'UDZO', artifact]);
} else if (windows) {
  const installed = join(process.env['ProgramFiles(x86)'], 'Inno Setup 6', 'ISCC.exe');
  run(existsSync(installed) ? installed : 'ISCC.exe', [
    '/Qp',
    '/DWorkbenchVersion=' + manifest.version,
    'setup.iss',
  ]);
} else if (linux) {
  copyFileSync(join(root, 'icon.png'), join(resources, 'workbench.png'));
  run('tar', ['-czf', artifact, '-C', stage, folder]);
}
console.log(
  'Packaged ' + title + ' ' + manifest.version + ' with Electron ' + version + ': ' + artifact
);
