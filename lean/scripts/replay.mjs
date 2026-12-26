import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  copyFileSync,
  writeFileSync,
  rmSync,
  readFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accepted, challengeConfig } from './comparator.mjs';

/** Replay generated terms in a clean Linux sandbox with read-only inputs. */
export function replay(items, emitSolution = () => 'by grind', library = '') {
  return runComparator(items, emitSolution, library, spawnSync, process.env);
}

/** Assemble an isolated project and validate a process report. The production entry fixes both the launcher and environment. */
export function runComparator(items, emitSolution, library, launch, env) {
  const template = fileURLToPath(new URL('../lake/', import.meta.url));
  const pin = readFileSync(join(template, 'lean-toolchain'), 'utf8').trim().split(':v')[1];
  const install =
    'Install leanprover/lean4:v' +
    pin +
    ' manually and set LEAN_SYSROOT to the unpacked toolchain.';
  if (!env.LEAN_SYSROOT) throw new Error(install);
  const root = resolve(env.LEAN_SYSROOT);
  if (!existsSync(join(root, 'lib/lean/Init.olean'))) throw new Error(install);
  const probe = launch(join(root, 'bin/lake'), ['--version'], {
    encoding: 'utf8',
    env: {},
    timeout: 5000,
  });
  if (probe.status !== 0 || !probe.stdout.includes('(Lean version ' + pin + ')'))
    throw new Error(install);
  const project = mkdtempSync(join(tmpdir(), 'mathts-cert-'));
  try {
    const names = items.map((i) => i.name);
    const config = challengeConfig(names);
    const files = [
      'lakefile.toml',
      'lake-manifest.json',
      'lean-toolchain',
      'comparator.json',
      'Challenge.lean',
      'Solution.lean',
    ];
    for (const f of ['lake-manifest.json', 'lean-toolchain'])
      copyFileSync(join(template, f), join(project, f));
    writeFileSync(
      join(project, 'lakefile.toml'),
      'name = "mathts"\n[[lean_lib]]\nname = "Challenge"\n[[lean_lib]]\nname = "Solution"\n'
    );
    writeFileSync(join(project, 'comparator.json'), JSON.stringify(config));
    for (const [file, proof] of [
      ['Challenge.lean', 'sorry'],
      ['Solution.lean', null],
    ]) {
      writeFileSync(
        join(project, file),
        library +
          '\n' +
          items
            .map(
              (i) =>
                'set_option maxHeartbeats 400000 in\ntheorem ' +
                i.name +
                ' ' +
                i.statement +
                ' := ' +
                (proof ?? emitSolution(i)) +
                '\n'
            )
            .join('\n')
      );
    }
    const result = launch(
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
        root,
        '/lean',
        '--setenv',
        'HOME',
        '/tmp/home',
        '--setenv',
        'PATH',
        '/lean/bin:/usr/bin:/bin',
        '--setenv',
        'LEAN_NUM_THREADS',
        '2',
        '--dir',
        '/project',
        ...files.flatMap((f) => ['--ro-bind', join(project, f), '/project/' + f]),
        '--chdir',
        '/project',
        '--',
        'prlimit',
        '--as=34359738368',
        '--cpu=120',
        '--',
        'lake',
        'comparator',
        '--json',
        ...(env.GITHUB_EVENT_NAME === 'schedule' ? ['--paranoid'] : []),
      ],
      {
        env: { PATH: '/usr/bin:/bin' },
        encoding: 'utf8',
        timeout: 180000,
        maxBuffer: 8 * 1024 * 1024,
      }
    );
    if (result.error?.code === 'ETIMEDOUT') return 'timed out';
    if (result.error) throw result.error;
    if (!result.stdout.trim())
      throw new Error('Comparator unavailable: ' + result.stderr.slice(0, 500));
    return result.status === 0 && accepted(result.stdout, names) ? 'proved' : 'not proved';
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
}
