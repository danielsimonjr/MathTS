/**
 * Tests of the Release workflow (.github/workflows/release.yml).
 *
 * The version job runs only on the default branch, keeps no checkout credential
 * during install, and holds the git push credential only for the tag step.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { parse } from 'yaml';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const release = parse(readFileSync(join(REPO, '.github', 'workflows', 'release.yml'), 'utf8'));

const DEFAULT_BRANCH =
  "github.ref == format('refs/heads/{0}', github.event.repository.default_branch)";

function stepIndex(name) {
  return release.jobs.release.steps.findIndex((step) => step.name === name);
}

function runOf(name) {
  const found = release.jobs.release.steps.find((step) => step.name === name);
  assert.ok(found, `no step named "${name}"`);
  assert.equal(typeof found.run, 'string', `step "${name}" has no run text`);
  return found.run;
}

test('release.yml runs on main and on dispatch, and each job stays on the default branch', () => {
  assert.deepEqual(release.on.push.branches, ['main']);
  assert.equal(release.on.workflow_dispatch, null);
  assert.equal(release.jobs.release.if, DEFAULT_BRANCH);
  assert.equal(release.jobs.publish.if.startsWith(`${DEFAULT_BRANCH} && `), true);
});

test('Changesets accepts the workbook peer graph and leaves private workspaces untagged', () => {
  // HEAD works in a shallow CI checkout and validates the real workspace graph
  // even on the release branch, where all pending changesets have been consumed.
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(import.meta.resolve('@changesets/cli/bin.js')), 'status', '--since', 'HEAD'],
    { cwd: REPO, encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const config = JSON.parse(readFileSync(join(REPO, '.changeset', 'config.json'), 'utf8'));
  assert.equal(config.privatePackages.tag, false);
  assert.ok(!config.ignore.includes('@danielsimonjr/mathts-workbook'));
});

test('the version job installs before it holds a git credential, and Bun comes from the release download', () => {
  const checkout = release.jobs.release.steps.find((step) =>
    (step.uses ?? '').startsWith('actions/checkout@')
  );
  assert.equal(checkout.with['persist-credentials'], false);
  assert.equal(checkout.with['fetch-depth'], 0);
  const bun = release.jobs.release.steps.find((step) =>
    (step.uses ?? '').startsWith('oven-sh/setup-bun@')
  );
  assert.equal(bun.with['no-cache'], true);
  const order = [
    'Checkout',
    'Install dependencies',
    'Allow the tag push',
    'Tag packages and open GitHub releases',
    'Drop the tag push credential',
    'Create Release Pull Request',
  ];
  for (let i = 1; i < order.length; i += 1) {
    assert.ok(stepIndex(order[i - 1]) < stepIndex(order[i]), `${order[i - 1]} before ${order[i]}`);
  }
  assert.equal(
    release.jobs.release.steps[stepIndex('Allow the tag push')].if,
    "vars.RELEASES_ENABLED == 'true'"
  );
  assert.equal(
    release.jobs.release.steps[stepIndex('Drop the tag push credential')].if,
    "vars.RELEASES_ENABLED == 'true'"
  );
});

function findBash() {
  const probe = spawnSync('bash', ['-c', 'uname -s'], { encoding: 'utf8' });
  if (probe.status !== 0) return null;
  const kernel = probe.stdout.trim();
  if (process.platform === 'win32') return /^(MINGW|MSYS|CYGWIN)/.test(kernel) ? 'bash' : null;
  return 'bash';
}
const BASH = findBash();

test(
  'the tag push credential is written and then removed',
  { skip: BASH ? false : 'needs a POSIX bash' },
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'release-wf-'));
    try {
      const git = (args) => {
        const result = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
        assert.equal(result.status, 0, result.stderr);
        return result.stdout.trim();
      };
      git(['init']);
      const run = (name, env = {}) => {
        const script = join(dir, 'step.sh');
        writeFileSync(script, runOf(name));
        return spawnSync(BASH, ['--noprofile', '--norc', '-e', script], {
          cwd: dir,
          encoding: 'utf8',
          env: { ...process.env, ...env },
        });
      };
      const allowed = run('Allow the tag push', { GITHUB_TOKEN: 'ghs_release_test_token' });
      assert.equal(allowed.status, 0, allowed.stdout + allowed.stderr);
      const header = git(['config', '--get', 'http.https://github.com/.extraheader']);
      assert.match(header, /^AUTHORIZATION: basic /);
      const decoded = Buffer.from(
        header.slice('AUTHORIZATION: basic '.length),
        'base64'
      ).toString();
      assert.equal(decoded, 'x-access-token:ghs_release_test_token');

      const dropped = run('Drop the tag push credential');
      assert.equal(dropped.status, 0, dropped.stdout + dropped.stderr);
      const missing = spawnSync(
        'git',
        ['config', '--get', 'http.https://github.com/.extraheader'],
        {
          cwd: dir,
          encoding: 'utf8',
        }
      );
      assert.notEqual(missing.status, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
);
