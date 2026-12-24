/**
 * Tests of the Publish workflow (.github/workflows/publish.yml).
 *
 * Part 1 reads the workflow and pins its structure: the pack job holds no npm token,
 * the publish job runs no checkout and no install, and the token is set only on the
 * steps that call the registry.
 * Part 2 runs the `run:` text of the guard, the artifact check and the publish step
 * in bash, against a local git repository and a stub `npm`.
 *
 * The bash tests need a POSIX bash. On Windows they need Git Bash (MSYS), not WSL bash.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { parse } from 'yaml';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const publish = parse(readFileSync(join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8'));

const GUARD = 'Build only a commit of the default branch';
const ACCEPT = 'Accept only the plan and its tarballs';
const PUBLISH = 'Publish unpublished versions';

function stepOf(job, name) {
  const found = publish.jobs[job].steps.find((step) => step.name === name);
  assert.ok(found, `no step named "${name}" in job ${job}`);
  return found;
}

function runOf(job, name) {
  const found = stepOf(job, name);
  assert.equal(typeof found.run, 'string', `step "${name}" has no run text`);
  return found.run;
}

// ---------------------------------------------------------------------------
// Part 1: structure
// ---------------------------------------------------------------------------

test('the pack job holds no npm token and takes Bun from the release download', () => {
  const pack = publish.jobs.pack;
  assert.equal(pack.env?.NODE_AUTH_TOKEN, undefined);
  assert.equal(publish.env?.NODE_AUTH_TOKEN, undefined);
  const text = JSON.stringify(pack);
  assert.equal(text.includes('secrets.NPM'), false);
  const checkout = pack.steps.find((step) => (step.uses ?? '').startsWith('actions/checkout@'));
  assert.equal(checkout.with['persist-credentials'], false);
  assert.equal(checkout.with['fetch-depth'], 0);
  const bun = pack.steps.find((step) => (step.uses ?? '').startsWith('oven-sh/setup-bun@'));
  assert.equal(bun.with['no-cache'], true);
  const node = pack.steps.find((step) => (step.uses ?? '').startsWith('actions/setup-node@'));
  assert.equal(node.with['registry-url'], undefined);
  assert.equal(node.with['package-manager-cache'], false);
  const names = pack.steps.map((step) => step.name);
  assert.ok(names.indexOf(GUARD) < names.indexOf('Install dependencies'));
  assert.ok(names.indexOf('Install dependencies') < names.indexOf('Build'));
  assert.ok(names.indexOf('Build') < names.indexOf('Pack unpublished versions'));
  assert.match(runOf('pack', 'Pack unpublished versions'), /changeset pack --out-dir/);
});

test('the publish job runs no checkout and no install, and the token stays on the registry steps', () => {
  const job = publish.jobs.publish;
  assert.equal(job.needs, 'pack');
  const uses = job.steps.map((step) => step.uses ?? '');
  assert.equal(
    uses.some((ref) => ref.startsWith('actions/checkout@')),
    false
  );
  assert.equal(
    uses.some((ref) => ref.startsWith('oven-sh/setup-bun@')),
    false
  );
  for (const step of job.steps) {
    assert.doesNotMatch(step.run ?? '', /\bbun\b|\bnpm\s+install\b|\bbun\s+install\b/);
  }
  const tokenSteps = job.steps
    .filter((step) => step.env?.NODE_AUTH_TOKEN !== undefined)
    .map((step) => step.name);
  assert.deepEqual(tokenSteps, [
    'Require the NPM secret',
    'Confirm the npm token',
    'Publish unpublished versions',
  ]);
  for (const step of job.steps) {
    if (tokenSteps.includes(step.name)) {
      assert.equal(step.env.NODE_AUTH_TOKEN, '${{ secrets.NPM }}');
    }
  }
  assert.equal(publish.permissions.contents, 'read');
  assert.equal(job.permissions.contents, 'read');
  assert.equal(publish.jobs.pack.permissions.contents, 'read');
});

test('both jobs stay gated by RELEASES_ENABLED, and the site job still follows publish', () => {
  assert.equal(publish.jobs.pack.if, "vars.RELEASES_ENABLED == 'true'");
  assert.equal(publish.jobs.publish.if, "vars.RELEASES_ENABLED == 'true'");
  assert.equal(publish.jobs.site.needs, 'publish');
  assert.equal(publish.jobs.site.uses, './.github/workflows/site.yml');
});

// ---------------------------------------------------------------------------
// Part 2: the steps in bash
// ---------------------------------------------------------------------------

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

const PATH_KEY = Object.keys(process.env).find((key) => key.toLowerCase() === 'path') ?? 'PATH';

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'publish-wf-'));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  mkdirSync(join(dir, 'runner-temp'));
  return { dir, bin, done: () => rmSync(dir, { recursive: true, force: true }) };
}

function writeStub(bin, name, body) {
  const file = join(bin, name);
  writeFileSync(file, `#!/usr/bin/env bash\n${body}\n`);
  chmodSync(file, 0o755);
}

function runStep(sb, text, env = {}, cwd = sb.dir) {
  const script = join(sb.dir, `step-${Math.random().toString(36).slice(2)}.sh`);
  writeFileSync(script, text);
  return spawnSync(BASH, ['--noprofile', '--norc', '-e', script], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      [PATH_KEY]: `${sb.bin}${delimiter}${process.env[PATH_KEY]}`,
      RUNNER_TEMP: join(sb.dir, 'runner-temp'),
      PACK_DIR: 'release-pack',
      PACKAGE_NAME_PATTERN: '^@danielsimonjr/mathts-[a-z0-9-]+$',
      ...env,
    },
  });
}

function git(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

/** A bare origin with `main`, and a clone whose HEAD is the commit the test names. */
function gitFixture(sb, { sideBranch = false } = {}) {
  const origin = join(sb.dir, 'origin.git');
  const work = join(sb.dir, 'work');
  git(sb.dir, ['init', '--bare', origin]);
  git(sb.dir, ['clone', origin, work]);
  git(work, ['config', 'user.name', 'publish-test']);
  git(work, ['config', 'user.email', 'publish-test@example.invalid']);
  writeFileSync(join(work, 'README'), 'main\n');
  git(work, ['add', 'README']);
  git(work, ['commit', '-m', 'main']);
  git(work, ['branch', '-M', 'main']);
  git(work, ['push', '-u', 'origin', 'main']);
  if (sideBranch) {
    git(work, ['checkout', '-b', 'side']);
    writeFileSync(join(work, 'README'), 'side\n');
    git(work, ['add', 'README']);
    git(work, ['commit', '-m', 'side']);
  }
  return work;
}

function integrityOf(file) {
  return `sha256-${createHash('sha256').update(readFileSync(file)).digest('base64')}`;
}

function writeTarball(dir, fileName, manifest) {
  const root = mkdtempSync(join(tmpdir(), 'publish-tar-'));
  try {
    mkdirSync(join(root, 'package'));
    writeFileSync(join(root, 'package', 'package.json'), JSON.stringify(manifest));
    const packed = spawnSync('tar', ['-czf', join(dir, fileName), '-C', root, 'package'], {
      encoding: 'utf8',
    });
    assert.equal(packed.status, 0, packed.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function writePack(sb, releases, extra = {}) {
  const pack = join(sb.dir, 'release-pack');
  mkdirSync(join(pack, 'packages'), { recursive: true });
  const plan = [];
  for (const release of releases) {
    const fileName = `${release.name.replace(/^@/, '').replace('/', '-')}-${release.version}.tgz`;
    const path = `packages/${fileName}`;
    if (!extra.skipTarball) {
      writeTarball(join(pack, 'packages'), fileName, {
        name: extra.manifestName ?? release.name,
        version: extra.manifestVersion ?? release.version,
      });
    }
    const integrity =
      extra.integrity ?? (extra.skipTarball ? 'sha256-missing' : integrityOf(join(pack, path)));
    plan.push({
      kind: 'publish',
      name: release.name,
      version: release.version,
      access: release.access ?? 'public',
      tag: release.tag ?? 'latest',
      tarball: { path: extra.path ?? path, integrity },
    });
  }
  writeFileSync(
    join(pack, 'publish-plan.json'),
    JSON.stringify({ version: extra.planVersion ?? 1, plan: [plan] }, null, 2)
  );
  if (extra.extraFile) writeFileSync(join(pack, extra.extraFile), 'no\n');
  if (extra.symlink) {
    symlinkSync('publish-plan.json', join(pack, 'packages', 'link.tgz'));
  }
  return pack;
}

const CORE = { name: '@danielsimonjr/mathts-core', version: '1.2.3' };
const MATRIX = { name: '@danielsimonjr/mathts-matrix', version: '1.2.3' };

bashTest('the default-branch guard accepts a commit of main and refuses a side branch', () => {
  const sb = sandbox();
  try {
    const onMain = gitFixture(sb);
    const accepted = runStep(sb, runOf('pack', GUARD), { DEFAULT_BRANCH: 'main' }, onMain);
    assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);

    const side = sandbox();
    try {
      const work = gitFixture(side, { sideBranch: true });
      const refused = runStep(side, runOf('pack', GUARD), { DEFAULT_BRANCH: 'main' }, work);
      assert.equal(refused.status, 1, refused.stdout + refused.stderr);
      assert.match(refused.stdout + refused.stderr, /is not on main/);
    } finally {
      side.done();
    }

    const missing = runStep(sb, runOf('pack', GUARD), { DEFAULT_BRANCH: '' }, onMain);
    assert.equal(missing.status, 1);
  } finally {
    sb.done();
  }
});

bashTest('the artifact check accepts the plan and its tarballs, including an empty plan', () => {
  const sb = sandbox();
  try {
    writePack(sb, [CORE, MATRIX]);
    const accepted = runStep(sb, runOf('publish', ACCEPT));
    assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);
    assert.match(accepted.stdout, /2 package/);
    const lines = readFileSync(join(sb.dir, 'runner-temp', 'releases.tsv'), 'utf8')
      .trim()
      .split('\n');
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^@danielsimonjr\/mathts-core\t1\.2\.3\tpublic\tlatest\t/);

    const empty = sandbox();
    try {
      writePack(empty, []);
      const none = runStep(empty, runOf('publish', ACCEPT));
      assert.equal(none.status, 0, none.stdout + none.stderr);
      assert.match(none.stdout, /0 package/);
    } finally {
      empty.done();
    }
  } finally {
    sb.done();
  }
});

bashTest('the artifact check refuses a bad plan, a bad tarball, a link and an extra file', () => {
  const cases = [
    ['unknown plan version', { planVersion: 2 }, /unknown publish plan version/],
    ['a tarball whose package name differs', { manifestName: 'left-pad' }, /holds/],
    ['a name outside the pattern', {}, /does not publish/, { name: 'left-pad', version: '1.2.3' }],
    ['a bad version', {}, /bad version/, { name: CORE.name, version: 'latest' }],
    [
      'a digest that does not match',
      { integrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=' },
      /digest/,
    ],
    ['a tarball whose manifest differs', { manifestVersion: '9.9.9' }, /holds/],
    ['a missing tarball', { skipTarball: true }, /missing/],
    ['a path outside packages/', { path: 'packages/../secret.tgz' }, /bad tarball path/],
    ['an extra file', { extraFile: 'notes.txt' }, /unexpected file/],
    ['a link', { symlink: true }, /link in the artifact/],
  ];
  for (const [label, extra, pattern, release] of cases) {
    const sb = sandbox();
    try {
      writePack(sb, [release ?? CORE], extra);
      const result = runStep(sb, runOf('publish', ACCEPT));
      assert.equal(result.status, 1, `${label}: ${result.stdout}${result.stderr}`);
      assert.match(result.stdout + result.stderr, pattern, label);
    } finally {
      sb.done();
    }
  }
});

bashTest(
  'the publish step ships each tarball in plan order and skips a version npm already has',
  () => {
    const sb = sandbox();
    try {
      writePack(sb, [CORE, MATRIX]);
      const accepted = runStep(sb, runOf('publish', ACCEPT));
      assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);

      writeStub(
        sb.bin,
        'npm',
        `
echo "$@" >> "$NPM_LOG"
if [ "$1" = view ]; then
  if [ -f "$NPM_HAVE" ] && grep -qx "$2" "$NPM_HAVE"; then
    echo "\${2##*@}"
    exit 0
  fi
  exit 1
fi
if [ "$1" = publish ]; then
  if [ -f "$NPM_FAIL" ]; then
    cat "$NPM_FAIL"
    exit 1
  fi
  exit 0
fi
exit 1
`
      );
      const log = join(sb.dir, 'npm.log');
      writeFileSync(log, '');
      const published = runStep(sb, runOf('publish', PUBLISH), {
        NPM_LOG: log,
        NPM_HAVE: join(sb.dir, 'have.txt'),
        NPM_FAIL: join(sb.dir, 'fail.txt'),
        NODE_AUTH_TOKEN: 'token',
      });
      assert.equal(published.status, 0, published.stdout + published.stderr);
      assert.match(published.stdout, /Published 2 package/);
      const calls = readFileSync(log, 'utf8')
        .trim()
        .split('\n')
        .filter((line) => line.startsWith('publish '));
      assert.equal(calls.length, 2);
      assert.match(calls[0], /danielsimonjr-mathts-core-1\.2\.3\.tgz --access public --tag latest/);
      assert.match(
        calls[1],
        /danielsimonjr-mathts-matrix-1\.2\.3\.tgz --access public --tag latest/
      );

      writeFileSync(
        join(sb.dir, 'have.txt'),
        `${CORE.name}@${CORE.version}\n${MATRIX.name}@${MATRIX.version}\n`
      );
      writeFileSync(log, '');
      const skipped = runStep(sb, runOf('publish', PUBLISH), {
        NPM_LOG: log,
        NPM_HAVE: join(sb.dir, 'have.txt'),
        NPM_FAIL: join(sb.dir, 'fail.txt'),
        NODE_AUTH_TOKEN: 'token',
      });
      assert.equal(skipped.status, 0, skipped.stdout + skipped.stderr);
      assert.match(skipped.stdout, /Published 0 package/);
      assert.match(skipped.stdout, /2 already on npm/);
      assert.equal(
        readFileSync(log, 'utf8')
          .trim()
          .split('\n')
          .filter((line) => line.startsWith('publish ')).length,
        0
      );

      writeFileSync(join(sb.dir, 'have.txt'), '');
      writeFileSync(
        join(sb.dir, 'fail.txt'),
        'npm error cannot publish over the previously published\n'
      );
      const raced = runStep(sb, runOf('publish', PUBLISH), {
        NPM_LOG: log,
        NPM_HAVE: join(sb.dir, 'have.txt'),
        NPM_FAIL: join(sb.dir, 'fail.txt'),
        NODE_AUTH_TOKEN: 'token',
      });
      assert.equal(raced.status, 0, raced.stdout + raced.stderr);
      assert.match(raced.stdout, /already on npm/);

      writeFileSync(join(sb.dir, 'fail.txt'), 'npm error network\n');
      const failed = runStep(sb, runOf('publish', PUBLISH), {
        NPM_LOG: log,
        NPM_HAVE: join(sb.dir, 'have.txt'),
        NPM_FAIL: join(sb.dir, 'fail.txt'),
        NODE_AUTH_TOKEN: 'token',
      });
      assert.equal(failed.status, 1, failed.stdout + failed.stderr);
      assert.match(failed.stdout + failed.stderr, /npm publish failed/);
    } finally {
      sb.done();
    }
  }
);
