/**
 * Tests of the Release workflow (.github/workflows/release.yml).
 *
 * The version job runs only on the default branch, keeps no checkout credential
 * during install, and holds the git push credential only for the tag step.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { parse } from 'yaml';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const release = parse(readFileSync(join(REPO, '.github', 'workflows', 'release.yml'), 'utf8'));
const installers = parse(
  readFileSync(join(REPO, '.github/workflows/workbench-installers.yml'), 'utf8')
);
const desktop = parse(readFileSync(join(REPO, '.github/workflows/workbench.yml'), 'utf8'));
const files = installers.jobs.native.strategy.matrix.include.map(({ asset }) => asset);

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

test('Workbook PRs exercise both browser and desktop builds, including dispatch for bot PRs', () => {
  for (const workflow of [desktop, installers]) {
    assert.equal(workflow.on.workflow_dispatch, null);
    assert.ok(workflow.on.pull_request.paths.includes('workbench/**'));
    assert.ok(workflow.on.pull_request.paths.includes('workbook/**'));
    assert.deepEqual(workflow.permissions, { contents: 'read' });
  }
  const steps = desktop.jobs.workbench.steps;
  const smoke = steps.findIndex((step) => step.run?.endsWith('mathts-workbench smoke'));
  assert.ok(smoke >= 0);
  assert.equal(steps[smoke + 1]['working-directory'], 'workbench');
  assert.deepEqual(steps[smoke + 1].run.trim().split('\n'), [
    'node web/build.mjs',
    '../node_modules/.bin/tsc -p web/tsconfig.json',
    'node --test web/*.test.mjs',
    'node web/smoke.mjs',
  ]);

  const { kit, native } = installers.jobs;
  assert.match(kit.if, /github\.event_name == 'pull_request'/);
  assert.match(
    kit.if,
    /github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/changeset-release\/main'/
  );
  assert.equal(kit.permissions, undefined);
  assert.equal(native.permissions, undefined);
  assert.equal(kit.steps[0].with['persist-credentials'], false);
  assert.ok(
    kit.steps.some((step) => step.run === 'node workbench/desktop/prepare.mjs --out=workbench-kit')
  );
  assert.equal(native.needs, 'kit');
  assert.deepEqual(
    native.strategy.matrix.include.map(({ os, arch }) => [os, arch]),
    [
      ['windows-latest', 'x64'],
      ['macos-15', 'arm64'],
      ['macos-15-intel', 'x64'],
      ['ubuntu-latest', 'x64'],
    ]
  );
  const installUI = readFileSync(join(REPO, 'workbench/web/install.mts'), 'utf8');
  assert.deepEqual(
    files,
    [...installUI.matchAll(/['"](MathTS-Workbench-[\w.-]+)['"]/g)].map((match) => match[1])
  );
  const pkg = native.steps.findIndex((step) => step.run === 'node package.mjs');
  const launch = native.steps.findIndex((step) => step.run?.includes('node smoke.mjs'));
  const upload = native.steps.findIndex((step) =>
    step.uses?.startsWith('actions/upload-artifact@')
  );
  assert.ok(pkg >= 0 && launch > pkg && upload > launch);
  assert.equal(native.steps[upload].with.path, 'workbench-kit/release/${{ matrix.asset }}');
});

test('only the enabled default branch can attach installers or refresh the site', () => {
  const { kit, attach, 'refresh-site': refresh } = installers.jobs;
  const { installers: build, publish } = release.jobs;
  assert.equal(installers.on.workflow_call, null);
  assert.equal(build.needs, 'release');
  assert.equal(build.uses, './.github/workflows/workbench-installers.yml');
  assert.match(build.if, /needs\.release\.outputs\.workbench_bumped == 'true'/);
  for (const job of [build, attach, refresh]) {
    assert.equal(job.if.includes(DEFAULT_BRANCH), true);
    assert.match(job.if, /vars\.RELEASES_ENABLED == 'true'/);
    assert.deepEqual(job.permissions, { contents: 'write' });
  }
  assert.ok(kit.steps.find((step) => step.id === 'target').if.includes(DEFAULT_BRANCH));
  assert.match(attach.if, /github\.event_name != 'pull_request'/);
  assert.deepEqual(attach.needs, ['kit', 'native']);
  assert.equal(attach.steps.length, 2);
  assert.match(attach.steps[0].uses, /^actions\/download-artifact@/);
  assert.equal(attach.steps[1]['working-directory'], 'downloads');
  assert.doesNotMatch(attach.steps[1].run, /--clobber|checkout|npm |bun /);
  assert.deepEqual(publish.needs, ['release', 'installers']);
  assert.match(publish.if, /!cancelled\(\) && needs\.release\.result == 'success'/);
  assert.equal(refresh.needs, 'attach');
  assert.match(refresh.if, /github\.event_name == 'workflow_dispatch'/);
  assert.equal(refresh.uses, './.github/workflows/site.yml');
});

const linuxShell =
  BASH && process.platform === 'linux' && spawnSync('jq', ['--version']).status === 0;
const linux = { skip: linuxShell ? false : 'runs the Linux release steps with bash and jq' };
const tag = '@danielsimonjr/mathts-workbench@1.0.1';

test(
  'only a Workbench version bump starts packaging and a retry builds the tagged commit',
  linux,
  () => {
    const cwd = mkdtempSync(join(tmpdir(), 'installer-tag-'));
    try {
      const git = (...args) => {
        const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
        assert.equal(result.status, 0, result.stderr);
        return result.stdout.trim();
      };
      git('init');
      git('config', 'user.email', 'ci@example.invalid');
      git('config', 'user.name', 'CI');
      mkdirSync(join(cwd, 'workbench'));
      const commit = (version, message) => {
        writeFileSync(
          join(cwd, 'workbench/package.json'),
          JSON.stringify({ name: '@danielsimonjr/mathts-workbench', version, message })
        );
        git('add', 'workbench/package.json');
        git('commit', '-m', message);
        return git('rev-parse', 'HEAD');
      };
      const before = commit('1.0.0', 'prior version');
      const tagged = commit('1.0.1', 'version bump');
      git('tag', '-a', tag, '-m', tag);
      commit('1.0.1', 'another change');
      const output = join(cwd, 'output');
      const run = (script, sha) => {
        writeFileSync(output, '');
        return spawnSync(
          BASH,
          ['-ec', 'gh() { [[ $1 == release && $2 == view ]] && echo "$3"; }\n' + script],
          {
            cwd,
            encoding: 'utf8',
            env: {
              ...process.env,
              BEFORE_SHA: sha,
              GH_REPO: 'fixture/repo',
              GITHUB_OUTPUT: output,
            },
          }
        );
      };
      const detect = runOf('Detect a Workbench version bump');
      for (const [sha, expected] of [
        [tagged, ''],
        [before, 'bumped=true\n'],
      ]) {
        const result = run(detect, sha);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(readFileSync(output, 'utf8'), expected);
      }
      const verify = installers.jobs.kit.steps.find((step) => step.id === 'target').run;
      const retry = run(verify, before);
      assert.equal(retry.status, 0, retry.stderr);
      assert.equal(git('rev-parse', 'HEAD'), tagged);
      assert.equal(readFileSync(output, 'utf8'), 'tag=' + tag + '\nsha=' + tagged + '\n');
      git('tag', '-f', tag, before);
      assert.notEqual(run(verify, before).status, 0);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
);

test(
  'installer upload verifies all four files, tag, release and existing digests before writing',
  linux,
  () => {
    const sha = 'a'.repeat(40);
    const digest = (data) => createHash('sha256').update(data).digest('hex');
    const sums = files.map((name) => digest(name) + '  ' + name + '\n').join('');
    const published = [...files, 'SHA256SUMS'].map((name) => ({
      name,
      state: 'uploaded',
      digest: 'sha256:' + digest(name === 'SHA256SUMS' ? sums : name),
    }));
    const stub = [
      'gh() {',
      '  if [[ $1 == api && $2 == repos/fixture/repo/commits/%40danielsimonjr%2Fmathts-workbench%401.0.1 ]]; then echo "$REMOTE_SHA"',
      '  elif [[ $1 == api && $2 == repos/fixture/repo/releases/tags/%40danielsimonjr%2Fmathts-workbench%401.0.1 ]]; then echo "$RELEASE_JSON"',
      '  elif [[ $1 == release && $2 == upload && $3 == "$TAG" && $5 == --repo && $6 == "$GH_REPO" && $# == 6 ]]; then echo "$4" >> ../uploaded',
      '  else return 2; fi',
      '}',
    ].join('\n');
    const upload = (
      { remote = sha, metadata = {}, artifacts = files, expected = [] } = {},
      valid = false
    ) => {
      const dir = mkdtempSync(join(tmpdir(), 'installer-upload-'));
      const cwd = join(dir, 'downloads');
      try {
        mkdirSync(cwd);
        for (const file of artifacts) writeFileSync(join(cwd, file), file);
        const result = spawnSync(BASH, ['-ec', stub + '\n' + installers.jobs.attach.steps[1].run], {
          cwd,
          encoding: 'utf8',
          env: {
            ...process.env,
            TAG: tag,
            EXPECTED_SHA: sha,
            REMOTE_SHA: remote,
            GH_REPO: 'fixture/repo',
            RELEASE_JSON: JSON.stringify({ tag_name: tag, draft: false, assets: [], ...metadata }),
          },
        });
        assert.equal(result.status === 0, valid, result.stderr + result.stdout);
        const log = join(dir, 'uploaded');
        assert.deepEqual(
          existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [],
          expected
        );
        if (valid) assert.equal(readFileSync(join(cwd, 'SHA256SUMS'), 'utf8'), sums);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    };
    upload({ expected: [...files, 'SHA256SUMS'] }, true);
    upload(
      { metadata: { assets: published.slice(0, 2) }, expected: [...files.slice(2), 'SHA256SUMS'] },
      true
    );
    upload({ metadata: { assets: published } }, true);
    upload({ remote: 'b'.repeat(40) });
    upload({ metadata: { draft: true } });
    upload({ metadata: { tag_name: tag + '-other' } });
    upload({ metadata: { assets: null } });
    upload({ artifacts: files.slice(1) });
    upload({ artifacts: [...files, 'extra'] });
    upload({
      metadata: { assets: [{ ...published.at(-1), digest: 'sha256:' + digest('conflict') }] },
    });
  }
);
