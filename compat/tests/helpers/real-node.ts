/**
 * The path of a real Node binary, for a test that must start a Node child process.
 *
 * The compat suite runs under `bun test`, where `process.execPath` is Bun, and inside a
 * `bun run` script the name `node` on the PATH is a shim that starts Bun too. The mathjs
 * unit oracle needs Node itself: its loader registers `node:module` resolve hooks.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';

function isRealNode(binary: string): boolean {
  const probe = spawnSync(binary, ['-p', "process.versions.bun ? 'bun' : 'node'"], {
    encoding: 'utf8',
  });
  return probe.status === 0 && probe.stdout.trim() === 'node';
}

let cached: string | undefined;

/**
 * Find a Node binary that is not Bun: the current executable on Node, else the first
 * `node` on the PATH that reports no Bun version.
 *
 * @returns The path of a Node binary that is not Bun.
 * @throws When the PATH holds no real Node. The caller's test then fails; it is not skipped.
 */
export function realNode(): string {
  if (cached !== undefined) return cached;
  if (!process.versions.bun) {
    cached = process.execPath;
    return cached;
  }
  const names = process.platform === 'win32' ? ['node.exe'] : ['node'];
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    for (const name of names) {
      const candidate = join(dir, name);
      if (dir !== '' && existsSync(candidate) && isRealNode(candidate)) {
        cached = candidate;
        return cached;
      }
    }
  }
  throw new Error(
    'No real Node binary on the PATH (every `node` there starts Bun). ' +
      'The mathjs unit oracle loader needs Node: install Node 22 or later.'
  );
}
