import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Run Lake from a previously installed, pinned toolchain in a trusted local project.
 * The caller may supply LEAN_SYSROOT for an unpacked release. Never invoke an
 * elan proxy from PATH, since it can fetch a missing toolchain.
 */
export function runLake(project: string, args: string[], env = process.env): void {
  const pin = readFileSync(join(project, 'lean-toolchain'), 'utf8').trim();
  const version = /^leanprover\/lean4:v(\d+\.\d+\.\d+)$/.exec(pin)?.[1];
  if (!version) throw new Error('Invalid lean-toolchain release pin');
  const elan = env.ELAN_HOME || join(homedir(), '.elan');
  const root = env.LEAN_SYSROOT || join(elan, 'toolchains', 'leanprover--lean4---v' + version);
  const bin = join(root, 'bin');
  const lake = join(bin, process.platform === 'win32' ? 'lake.exe' : 'lake');
  const options = {
    cwd: project,
    env: { ...env, PATH: bin + (process.platform === 'win32' ? ';' : ':') + (env.PATH ?? '') },
  };
  const probe = spawnSync(lake, ['--version'], { ...options, encoding: 'utf8' });
  if (probe.status !== 0 || !probe.stdout.includes('(Lean version ' + version + ')')) {
    throw new Error(
      'Install the pinned toolchain with "elan toolchain install ' +
        pin +
        '" or point LEAN_SYSROOT at the unpacked release.'
    );
  }
  const result = spawnSync(lake, args, { ...options, stdio: 'inherit' });
  if (result.status !== 0)
    throw new Error('Lake failed: ' + (result.error?.message ?? result.signal ?? result.status));
}
