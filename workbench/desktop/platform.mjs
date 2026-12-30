import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = dirname(fileURLToPath(import.meta.url));
export const title = 'MathTS Workbench';
export const windows = process.platform === 'win32';
export const mac = process.platform === 'darwin';
export const linux = process.platform === 'linux';
if (!(linux || mac || windows) || !(process.arch === 'x64' || (mac && process.arch === 'arm64'))) {
  throw new Error('Unsupported desktop build target: ' + process.platform + '/' + process.arch);
}

export const folder = mac ? title + '.app' : windows ? title : 'MathTS-Workbench-linux-x64';
export const executable = mac
  ? join('Contents', 'MacOS', title)
  : windows
    ? title + '.exe'
    : 'mathts-workbench';
export const artifact = join(
  root,
  'release',
  windows
    ? 'MathTS-Workbench-Setup-x64.exe'
    : mac
      ? 'MathTS-Workbench-' + process.arch + '.dmg'
      : folder + '.tar.gz'
);
