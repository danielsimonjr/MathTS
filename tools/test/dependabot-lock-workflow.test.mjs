/**
 * Tests of the Dependabot bun.lock workflow (.github/workflows/dependabot-bun-lock.yml).
 *
 * Part 1 reads the workflow: the install job has a read-only token and keeps no checkout
 * credential, and the commit job runs no install.
 * Part 2 runs the `run:` text of the lockfile checks in bash.
 *
 * The bash tests need a POSIX bash. On Windows they need Git Bash (MSYS), not WSL bash.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { parse } from 'yaml';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const workflow = parse(
  readFileSync(join(REPO, '.github', 'workflows', 'dependabot-bun-lock.yml'), 'utf8')
);

function stepOf(job, name) {
  const found = workflow.jobs[job].steps.find((step) => step.name === name);
  assert.ok(found, `no step named "${name}" in job ${job}`);
  return found;
}

function runOf(job, name) {
  const found = stepOf(job, name);
  assert.equal(typeof found.run, 'string', `step "${name}" has no run text`);
  return found.run;
}

test('the install job has a read-only token and keeps no checkout credential', () => {
  const job = workflow.jobs.regenerate;
  assert.equal(workflow.permissions.contents, 'read');
  assert.equal(job.permissions.contents, 'read');
  assert.equal(job.permissions.actions, undefined);
  const checkout = job.steps.find((step) => (step.uses ?? '').startsWith('actions/checkout@'));
  assert.equal(checkout.with['persist-credentials'], false);
  assert.equal(checkout.with.token, undefined);
  const bun = job.steps.find((step) => (step.uses ?? '').startsWith('oven-sh/setup-bun@'));
  assert.equal(bun.with['no-cache'], true);
  assert.match(runOf('regenerate', 'Regenerate bun.lock'), /^bun install$/);
  const text = JSON.stringify(job);
  assert.equal(text.includes('git push'), false);
});

test('the commit job pushes bun.lock and runs no install', () => {
  const job = workflow.jobs.commit;
  assert.equal(job.needs, 'regenerate');
  assert.equal(job.if, "needs.regenerate.outputs.changed == 'true'");
  assert.deepEqual(job.permissions, { contents: 'write', actions: 'write' });
  const uses = job.steps.map((step) => step.uses ?? '');
  assert.equal(
    uses.some((ref) => ref.startsWith('oven-sh/setup-bun@')),
    false
  );
  for (const step of job.steps) {
    assert.doesNotMatch(step.run ?? '', /(^|\n)\s*bun(\s|$)/);
  }
  assert.match(runOf('commit', 'Commit and push bun.lock if it changed'), /git push origin/);
});

function findBash() {
  const probe = spawnSync('bash', ['-c', 'uname -s'], { encoding: 'utf8' });
  if (probe.status !== 0) return null;
  const kernel = probe.stdout.trim();
  if (process.platform === 'win32') return /^(MINGW|MSYS|CYGWIN)/.test(kernel) ? 'bash' : null;
  return 'bash';
}
const BASH = findBash();
const bashTest = (name, fn) =>
  test(name, { skip: BASH ? false : 'needs a POSIX bash (Git Bash on Windows)' }, fn);

function git(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function repoWithLock(sb) {
  const work = join(sb.dir, 'work');
  mkdirSync(work);
  git(work, ['init']);
  git(work, ['config', 'user.name', 'lock-test']);
  git(work, ['config', 'user.email', 'lock-test@example.invalid']);
  writeFileSync(join(work, 'bun.lock'), 'old\n');
  writeFileSync(join(work, 'package.json'), '{}\n');
  git(work, ['add', 'bun.lock', 'package.json']);
  git(work, ['commit', '-m', 'base']);
  return work;
}

function runStep(sb, text, cwd, env = {}) {
  const script = join(sb.dir, `step-${Math.random().toString(36).slice(2)}.sh`);
  writeFileSync(script, text);
  const output = join(sb.dir, 'github-output');
  writeFileSync(output, '');
  const result = spawnSync(BASH, ['--noprofile', '--norc', '-e', script], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      RUNNER_TEMP: join(sb.dir, 'runner-temp'),
      GITHUB_OUTPUT: output,
      ...env,
    },
  });
  return { ...result, outputs: readFileSync(output, 'utf8') };
}

bashTest('the install job keeps bun.lock only when it is the only change', () => {
  const sb = { dir: mkdtempSync(join(tmpdir(), 'dependabot-lock-')) };
  mkdirSync(join(sb.dir, 'runner-temp'));
  try {
    const work = repoWithLock(sb);
    const unchanged = runStep(
      sb,
      runOf('regenerate', 'Keep bun.lock only when it is the only change'),
      work
    );
    assert.equal(unchanged.status, 0, unchanged.stdout + unchanged.stderr);
    assert.equal(unchanged.outputs, 'changed=false\n');

    writeFileSync(join(work, 'bun.lock'), 'new\n');
    const changed = runStep(
      sb,
      runOf('regenerate', 'Keep bun.lock only when it is the only change'),
      work
    );
    assert.equal(changed.status, 0, changed.stdout + changed.stderr);
    assert.equal(changed.outputs, 'changed=true\n');
    assert.equal(readFileSync(join(sb.dir, 'runner-temp', 'lock', 'bun.lock'), 'utf8'), 'new\n');

    writeFileSync(join(work, 'package.json'), '{"x":1}\n');
    const other = runStep(
      sb,
      runOf('regenerate', 'Keep bun.lock only when it is the only change'),
      work
    );
    assert.equal(other.status, 1, other.stdout + other.stderr);
    assert.match(other.stdout + other.stderr, /files other than bun.lock changed/);
  } finally {
    rmSync(sb.dir, { recursive: true, force: true });
  }
});

bashTest('the commit job accepts only a regular bun.lock file', () => {
  const sb = { dir: mkdtempSync(join(tmpdir(), 'dependabot-lock-')) };
  mkdirSync(join(sb.dir, 'runner-temp'));
  try {
    const work = repoWithLock(sb);
    const lockDir = join(sb.dir, 'runner-temp', 'lock');
    mkdirSync(lockDir);
    writeFileSync(join(lockDir, 'bun.lock'), 'from-artifact\n');
    const accepted = runStep(sb, runOf('commit', 'Accept only bun.lock'), work);
    assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);
    assert.equal(readFileSync(join(work, 'bun.lock'), 'utf8'), 'from-artifact\n');

    writeFileSync(join(lockDir, 'extra.txt'), 'no\n');
    const extra = runStep(sb, runOf('commit', 'Accept only bun.lock'), work);
    assert.equal(extra.status, 1, extra.stdout + extra.stderr);
    rmSync(join(lockDir, 'extra.txt'));

    rmSync(join(lockDir, 'bun.lock'));
    symlinkSync(join(work, 'package.json'), join(lockDir, 'bun.lock'));
    const link = runStep(sb, runOf('commit', 'Accept only bun.lock'), work);
    assert.equal(link.status, 1, link.stdout + link.stderr);
  } finally {
    rmSync(sb.dir, { recursive: true, force: true });
  }
});
