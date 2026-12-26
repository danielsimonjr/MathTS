import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkInventory, sources, statements } from './policy.mjs';

// Run from the repository root. Expose only the core toolchain and reviewed
// source inputs. Each invocation gets an empty .lake and no network or secrets.
const started = Date.now();
const root = resolve('lean/lake');
const modules = sources(root);
const config = ['lean-toolchain', 'lakefile.toml', 'lake-manifest.json', 'MathTS'];
function isolated(command) {
  return execFileSync(
    'bwrap',
    [
      '--unshare-all',
      '--die-with-parent',
      '--new-session',
      '--clearenv',
      '--ro-bind',
      '/etc/alternatives',
      '/etc/alternatives',
      '--ro-bind',
      '/usr',
      '/usr',
      '--symlink',
      'usr/bin',
      '/bin',
      '--symlink',
      'usr/lib',
      '/lib',
      '--symlink',
      'usr/lib64',
      '/lib64',
      '--proc',
      '/proc',
      '--dev',
      '/dev',
      '--tmpfs',
      '/tmp',
      '--dir',
      '/tmp/home',
      '--dir',
      '/home',
      '--dir',
      '/root',
      '--dir',
      '/run/user',
      '--dir',
      '/var/tmp',
      '--ro-bind',
      process.env.LEAN_SYSROOT,
      '/lean',
      '--setenv',
      'HOME',
      '/tmp/home',
      '--setenv',
      'PATH',
      '/lean/bin:/usr/bin:/bin',
      '--ro-bind',
      resolve('lean/scripts/Audit.lean'),
      '/Audit.lean',
      '--dir',
      '/project',
      ...config.flatMap((file) => ['--ro-bind', resolve(root, file), '/project/' + file]),
      '--chdir',
      '/project',
      '--',
      ...command,
    ],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 600_000 }
  );
}

const report = JSON.parse(
  isolated([
    'lake',
    'check',
    '--json',
    ...(process.env.GITHUB_EVENT_NAME === 'schedule' ? ['--paranoid'] : []),
  ])
);
if (!report.sandboxed || report.judgement !== 'accepted')
  throw new Error('No sandboxed kernel replay');
const output = isolated([
  'sh',
  '-ec',
  'lake build --wfail >&2 && exec lake env lean --run /Audit.lean "$@"',
  'audit',
  ...modules,
]);
const actual = statements(output);
checkInventory(actual, JSON.parse(readFileSync('lean/scripts/theorems.json', 'utf8')));
const summary =
  'Replayed ' +
  actual.length +
  ' theorem declarations including compiler-generated helpers. Certificates: 0. Elapsed: ' +
  Math.ceil((Date.now() - started) / 1000) +
  ' s.\n';
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
