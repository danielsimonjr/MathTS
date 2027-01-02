/**
 * Rules for every workflow and composite action under .github.
 *
 * Part 1 reads the files and checks the rules that hold for all of them:
 *   - an action of another repository is named by a full commit SHA, with its version in a comment;
 *   - a `run:` text and a github-script `script:` hold no `${{ }}` expression, because the
 *     runner pastes the value into the program text before the program starts;
 *   - no workflow starts on `pull_request_target` or `workflow_run`;
 *   - every job gets its token permissions from the file, not from the repository default;
 *   - a job whose token cannot write keeps no credential in its checkout;
 *   - a global npm install runs no install script;
 *   - Dependabot waits a week before it proposes a new release of an action.
 *
 * Part 2 runs the steps of the mathjs oracle check (mathjs-oracle.yml): the version
 * comparison in bash, and the issue script as github-script compiles it.
 *
 * The bash tests need a POSIX bash. On Windows they need Git Bash (MSYS), not WSL bash.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';
import { ciStepProblem } from './ci-step.mjs';
import { repoRoot } from './workspaces.mjs';

const GITHUB_DIR = join(repoRoot, '.github');
const WORKFLOWS_DIR = join(GITHUB_DIR, 'workflows');
const ACTIONS_DIR = join(GITHUB_DIR, 'actions');

/** @typedef {{ name: string, text: string, doc: any }} Definition */

/** Every workflow file, parsed. `name` is the path under .github. */
function loadWorkflows() {
  return readdirSync(WORKFLOWS_DIR)
    .filter((file) => /\.ya?ml$/.test(file))
    .sort()
    .map((file) => {
      const text = readFileSync(join(WORKFLOWS_DIR, file), 'utf8');
      return { name: `workflows/${file}`, text, doc: parse(text) };
    });
}

/** Every composite action of this repository, parsed. */
function loadActions() {
  if (!existsSync(ACTIONS_DIR)) return [];
  return readdirSync(ACTIONS_DIR)
    .sort()
    .flatMap((dir) =>
      ['action.yml', 'action.yaml']
        .filter((file) => existsSync(join(ACTIONS_DIR, dir, file)))
        .map((file) => {
          const text = readFileSync(join(ACTIONS_DIR, dir, file), 'utf8');
          return { name: `actions/${dir}/${file}`, text, doc: parse(text) };
        })
    );
}

const WORKFLOWS = loadWorkflows();
const ACTIONS = loadActions();
const ci = WORKFLOWS.find(({ name }) => name === 'workflows/ci.yml').doc;
const diffEnv = {
  BASE_SHA: '${{ github.event.pull_request.base.sha }}',
  HEAD_SHA: '${{ github.event.pull_request.head.sha }}',
};

/** The triggers of a workflow, as a list of event names. */
function eventNames(doc) {
  const on = doc.on;
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on;
  return Object.keys(on ?? {});
}

/** Each job that has steps, with its workflow. A job that calls a workflow has none. */
function stepJobs(definitions = WORKFLOWS) {
  return definitions.flatMap(({ name, doc }) =>
    Object.entries(doc.jobs ?? {})
      .filter(([, job]) => Array.isArray(job.steps))
      .map(([id, job]) => ({ where: `${name} job ${id}`, workflow: doc, job }))
  );
}

/** Each step of every workflow job and of every composite action. */
function allSteps() {
  const fromJobs = stepJobs().flatMap(({ where, job }) =>
    job.steps.map((step, index) => ({
      where: `${where} step ${step.name ?? index + 1}`,
      job,
      step,
    }))
  );
  const fromActions = ACTIONS.flatMap(({ name, doc }) =>
    (doc.runs?.steps ?? []).map((step, index) => ({
      where: `${name} step ${step.name ?? index + 1}`,
      job: null,
      step,
    }))
  );
  return [...fromJobs, ...fromActions];
}

// ---------------------------------------------------------------------------
// Part 1: rules for every file
// ---------------------------------------------------------------------------

/** A reference to an action or workflow of this repository. */
const isLocal = (ref) => ref.startsWith('./');

/**
 * The problems of the `uses:` lines of one file.
 * @param {string} name
 * @param {string} text
 * @returns {string[]}
 */
export function usesProblems(name, text) {
  const problems = [];
  text.split('\n').forEach((line, index) => {
    const match = /^\s*(?:-\s+)?uses:\s*(\S+)\s*(?:#\s*(.*))?$/.exec(line);
    if (!match) return;
    const [, ref, comment] = match;
    if (isLocal(ref)) return;
    const at = `${name}:${index + 1}`;
    if (!/^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/.test(ref)) {
      problems.push(`${at}: \`${ref}\` is not pinned to a full commit SHA`);
    } else if (!/^v\d/.test(comment ?? '')) {
      problems.push(`${at}: \`${ref}\` has no version comment (\`# v1.2.3\`)`);
    }
  });
  return problems;
}

test('an action of another repository is pinned to a full commit SHA with a version comment', () => {
  const problems = [...WORKFLOWS, ...ACTIONS].flatMap(({ name, text }) => usesProblems(name, text));
  assert.deepEqual(problems, []);
  const pinned = [...WORKFLOWS, ...ACTIONS].flatMap(
    ({ text }) => text.match(/@[0-9a-f]{40}\b/g) ?? []
  );
  assert.ok(pinned.length > 20, `only ${pinned.length} pinned references were found`);
});

test('the pin rule rejects a tag, a branch, a short SHA and a missing comment', () => {
  const sha = 'a'.repeat(40);
  const line = (ref) => `      - uses: ${ref}\n`;
  assert.deepEqual(usesProblems('f', line(`actions/checkout@${sha} # v7.0.1`)), []);
  assert.deepEqual(usesProblems('f', line('./.github/actions/detect-changes')), []);
  assert.deepEqual(usesProblems('f', `        uses: owner/repo/path@${sha} # v1\n`), []);
  for (const ref of [
    'actions/checkout@v7',
    'actions/checkout@main',
    `actions/checkout@${sha.slice(1)}`,
  ]) {
    assert.match(usesProblems('f', line(`${ref} # v7`))[0], /not pinned to a full commit SHA/, ref);
  }
  assert.match(usesProblems('f', line(`actions/checkout@${sha}`))[0], /no version comment/);
  assert.match(
    usesProblems('f', line(`actions/checkout@${sha} # latest`))[0],
    /no version comment/
  );
});

/** True when a matrix is written in the file as plain values, with no expression in it. */
function isLiteralMatrix(matrix) {
  if (matrix === null || typeof matrix !== 'object') return false;
  const leaves = (value) =>
    value !== null && typeof value === 'object' ? Object.values(value).flatMap(leaves) : [value];
  return leaves(matrix).every((leaf) => typeof leaf !== 'string' || !leaf.includes('${{'));
}

/**
 * The expressions of a program text that the runner would paste from a value that the
 * file does not hold. A `matrix.<key>` of a matrix that the file writes out is text of the
 * file itself, so it is not one of them.
 * @param {string} text
 * @param {unknown} matrix the `strategy.matrix` of the job
 * @returns {string[]}
 */
export function pastedExpressions(text, matrix) {
  const found = [...text.matchAll(/\$\{\{([\s\S]*?)\}\}/g)].map((m) => m[1].trim());
  const literal = isLiteralMatrix(matrix);
  return found.filter((expression) => !(literal && /^matrix\.[\w-]+$/.test(expression)));
}

test('no run text and no github-script text holds an expression', () => {
  const problems = [];
  for (const { where, job, step } of allSteps()) {
    const matrix = job?.strategy?.matrix;
    const programs = [step.run];
    if ((step.uses ?? '').startsWith('actions/github-script@')) programs.push(step.with?.script);
    for (const program of programs) {
      if (typeof program !== 'string') continue;
      for (const expression of pastedExpressions(program, matrix)) {
        problems.push(`${where}: \${{ ${expression} }} is pasted into the program text`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test('the expression rule accepts only a key of a matrix that the file writes out', () => {
  const literal = { include: [{ part: 'a', run: 'echo a' }] };
  assert.deepEqual(pastedExpressions('(${{ matrix.run }}) | tee log', literal), []);
  assert.deepEqual(
    pastedExpressions('echo ${{ matrix.run }}', '${{ fromJSON(needs.plan.outputs.m) }}'),
    ['matrix.run']
  );
  assert.deepEqual(pastedExpressions('echo ${{ matrix.run }}', undefined), ['matrix.run']);
  assert.deepEqual(pastedExpressions('echo ${{ matrix.run }}', { shard: ['${{ inputs.n }}'] }), [
    'matrix.run',
  ]);
  for (const expression of [
    'github.event.pull_request.title',
    'github.head_ref',
    'steps.check.outputs.latest',
    'needs.build.outputs.version',
    'inputs.ref',
    "matrix.run || 'x'",
  ]) {
    assert.deepEqual(pastedExpressions(`echo "\${{ ${expression} }}"`, literal), [expression]);
  }
});

test('no workflow starts on pull_request_target or workflow_run', () => {
  for (const { name, doc } of WORKFLOWS) {
    for (const event of eventNames(doc)) {
      assert.ok(
        event !== 'pull_request_target' && event !== 'workflow_run',
        `${name} starts on ${event}`
      );
    }
  }
});

test('every job takes its token permissions from the workflow file', () => {
  for (const { name, doc } of WORKFLOWS) {
    if (doc.permissions !== undefined) continue;
    for (const [id, job] of Object.entries(doc.jobs ?? {})) {
      assert.notEqual(
        job.permissions,
        undefined,
        `${name}: job ${id} has no permissions and the file has no top-level permissions`
      );
    }
  }
});

/** The `contents` permission a job runs with. `write-all` and an absent block count as write. */
function contentsPermission(workflow, job) {
  const permissions = job.permissions ?? workflow.permissions;
  if (permissions === undefined || permissions === 'write-all') return 'write';
  if (typeof permissions === 'string') return permissions === 'read-all' ? 'read' : 'none';
  return permissions.contents ?? 'none';
}

test('a job whose token cannot write keeps no credential in its checkout', () => {
  let checked = 0;
  for (const { where, workflow, job } of stepJobs()) {
    if (contentsPermission(workflow, job) === 'write') continue;
    for (const step of job.steps) {
      if (!(step.uses ?? '').startsWith('actions/checkout@')) continue;
      checked += 1;
      assert.equal(
        step.with?.['persist-credentials'],
        false,
        `${where}: the checkout must set persist-credentials: false`
      );
    }
  }
  assert.ok(checked > 10, `only ${checked} checkouts were checked`);
});

test('a global npm install in a workflow runs no install script', () => {
  let found = 0;
  for (const { where, step } of allSteps()) {
    for (const line of (step.run ?? '').split('\n')) {
      if (!/\bnpm\s+(?:install|i|add)\b.*(?:\s--global\b|\s-g\b)/.test(line)) continue;
      found += 1;
      assert.match(line, /\s--ignore-scripts\b/, `${where}: ${line.trim()}`);
    }
  }
  assert.ok(found >= 1, 'the Architecture docs job installs repo-tools globally');
});

test('the full unit oracle builds the internal typed-function export before either runtime', () => {
  const file = WORKFLOWS.find(({ name }) => name === 'workflows/unit-oracle-full.yml');
  const steps = file.doc.jobs['full-oracle'].steps;
  const install = steps.findIndex((step) => step.run === 'bun install --frozen-lockfile');
  const build = steps.findIndex(
    (step) => step['working-directory'] === 'typed-function' && step.run === 'bun run build'
  );
  const oracles = steps.filter((step) => step.env?.UNIT_ORACLE_FULL === '1');
  assert.equal(oracles.length, 2);
  assert.ok(install >= 0 && install < build);
  for (const step of oracles) assert.ok(build < steps.indexOf(step));
});

test('Node 22 documentation tests install the same pinned repo-tools as architecture checks', () => {
  assert.match(ci.env.REPO_TOOLS_VERSION, /^\d+\.\d+\.\d+$/);
  const steps = ci.jobs['test-22'].steps;
  const gate = steps.findIndex((step) => step.run === 'node tools/ci/run-docs-only-tests.mjs');
  const install = ci.jobs['architecture-docs'].steps.find(
    (step) => step.id === 'install_repo_tools'
  );
  assert.ok(gate > 0);
  assert.ok(install.run.includes('@danielsimonjr/repo-tools@${REPO_TOOLS_VERSION}'));
  assert.ok(
    steps.slice(0, gate).some((step) => step.run === install.run && step.if === steps[gate].if),
    'Install repo-tools whenever the documentation runner can select check-code-docs.test.mjs'
  );
});

test('the docs build decision and gates use the same diff, and code always builds', () => {
  const steps = ci.jobs['test-22'].steps;
  const plan = steps.findIndex((step) => step.id === 'docs_plan');
  const build = steps.findIndex((step) => step.name === 'Build');
  const gate = steps.findIndex((step) => step.run === 'node tools/ci/run-docs-only-tests.mjs');
  assert.ok(plan >= 0 && plan < build && build < gate);
  assert.equal(
    steps[plan].run,
    'node tools/ci/run-docs-only-tests.mjs --build-required >> "$GITHUB_OUTPUT"'
  );
  const docs = "needs.test-plan.outputs.docs_gates == 'true' && matrix.node-version == '22.x'";
  assert.equal(steps[build].env.LANE, '${{ ' + docs + " && 'all' || matrix.lane }}");
  const compatBuild = 'bun run build --filter=@danielsimonjr/mathts-compat';
  assert.equal(
    ci.jobs['coverage-compat'].steps.find((step) => step.name === 'Build').run,
    compatBuild
  );
  assert.deepEqual(
    steps[build].run
      .trim()
      .split('\n')
      .map((line) => line.trim()),
    [
      'case "$LANE" in',
      'compat-*) ' + compatBuild + ' ;;',
      'functions-*) ' + compatBuild + ' --filter=@danielsimonjr/mathts-cas ;;',
      '*) bun run build ;;',
      'esac',
    ]
  );
  for (const step of [steps[plan], steps[gate]]) {
    assert.equal(step.if, docs);
    assert.deepEqual(step.env, diffEnv);
  }
  assert.equal(
    steps[build].if,
    `needs.test-plan.outputs.non_code != 'true' || (${docs} && steps.docs_plan.outputs.build_required != 'false')`
  );
  assert.equal(
    ciStepProblem(
      'node --test tools/test/run-docs-only-runner.test.mjs tools/test/select-docs-gates.test.mjs'
    ),
    null
  );
});

test('CI schedules workers before checkout and keeps the named checks', () => {
  const jobs = ci.jobs;
  const plan = jobs['test-plan'];
  const detecting = Object.keys(jobs).filter((id) =>
    jobs[id].steps?.some((step) => step.uses === './.github/actions/detect-changes')
  );
  assert.deepEqual(detecting.sort(), ['compile', 'test-plan']);
  for (const [key, workers, id, name] of [
    ['22', ['test-22'], 'test-22-result', 'Test (22.x)'],
    ['24', ['test-24'], 'test-24-result', 'Test (24.x)'],
    ['coverage', ['coverage-packages', 'coverage-compat'], 'coverage', 'Coverage'],
  ]) {
    const expected = 'expected_' + key;
    assert.equal(plan.outputs[expected], '${{ steps.schedule.outputs.' + expected + ' }}');
    for (const worker of workers) {
      assert.equal(jobs[worker].needs, 'test-plan');
      assert.equal(jobs[worker].if, `needs.test-plan.outputs.${expected} == 'success'`);
    }
    const result = jobs[id];
    assert.equal(result.name, name);
    assert.deepEqual(result.needs, ['test-plan', ...workers]);
    assert.equal(result.if, 'always()');
    assert.equal(result.steps[0].if, undefined);
    assert.equal(result.steps[0].env.PLAN, '${{ needs.test-plan.result }}');
    assert.equal(result.steps[0].env.EXPECTED, '${{ needs.test-plan.outputs.' + expected + ' }}');
    for (const step of result.steps.slice(1)) assert.equal(step.if, jobs[workers[0]].if);
  }
  assert.equal(jobs.browser.name, 'Browser (WebGPU smoke)');
  assert.equal(jobs.browser.if, undefined);
  assert.equal(jobs.browser.needs, 'test-plan');
  for (const step of jobs.browser.steps.slice(1)) {
    assert.equal(step.if, "needs.test-plan.outputs.non_code != 'true'");
  }
  assert.equal(
    jobs['benchmark-baseline'].if,
    "needs.test-plan.outputs.non_code != 'true' && needs.test-plan.outputs.compat_test_only != 'true'"
  );
});

test('wall-clock benchmarks run on an isolated hosted runner', () => {
  const job = ci.jobs['benchmark-baseline'];
  assert.equal(job['runs-on'], 'ubuntu-latest');
  const commands = job.steps.map((step) => step.run);
  assert.ok(commands.includes('node --test tools/test/wall-clock-perf-gate.test.mjs'));
  assert.ok(commands.includes('node tools/test/run-wall-clock-gates.mjs'));
});

test('the published package comparison always revalidates registry metadata', () => {
  // With prefer-offline, a stale package index in the npm cache gives ETARGET for a new
  // release, and the check then skips that package as unpublished.
  const job = ci.jobs['surface-checks'];
  const step = job.steps.find((s) => s.run === 'node tools/test/check-unpublished-surface.mjs');
  assert.ok(step);
  for (const env of [ci.env, job.env, step.env]) {
    const keys = Object.keys(env ?? {}).map((key) => key.toLowerCase().replaceAll('-', '_'));
    assert.ok(!keys.includes('npm_config_prefer_offline'));
    assert.ok(!keys.includes('npm_config_offline'));
  }
  // The setting is safe only where the npm cache starts empty.
  for (const { name, doc } of WORKFLOWS) {
    for (const [id, other] of Object.entries(doc.jobs ?? {})) {
      if (!JSON.stringify(other).includes('prefer_offline')) continue;
      // The next test pins the empty cache of the one job that a variable can move.
      if (name === 'workflows/ci.yml' && id === 'package-checks') continue;
      assert.equal(other['runs-on'], 'ubuntu-latest', `${name} ${id}`);
    }
  }
});

test('timed workbook tests and Electron smoke run on an isolated hosted runner', () => {
  const workflow = WORKFLOWS.find(({ name }) => name === 'workflows/workbench.yml');
  const job = workflow.doc.jobs.workbench;
  assert.equal(job['runs-on'], 'ubuntu-latest');
  const commands = job.steps.map((step) => step.run);
  assert.ok(
    commands.includes(
      'bunx turbo run build typecheck test --filter=@danielsimonjr/mathts-workbench'
    )
  );
  assert.ok(commands.includes('bun run --filter @danielsimonjr/mathts-workbench smoke'));
});

test('Dependabot waits at least a week before it proposes a release of an action', () => {
  const config = parse(readFileSync(join(GITHUB_DIR, 'dependabot.yml'), 'utf8'));
  const actions = config.updates.filter((entry) => entry['package-ecosystem'] === 'github-actions');
  assert.equal(actions.length, 1);
  assert.ok(actions[0].cooldown?.['default-days'] >= 7, JSON.stringify(actions[0].cooldown));
});

test('ci.yml runs this file', () => {
  assert.equal(ciStepProblem('node --test tools/test/workflow-policy.test.mjs'), null);
});

// ---------------------------------------------------------------------------
// Part 2: the mathjs oracle check
// ---------------------------------------------------------------------------

const oracle = WORKFLOWS.find(({ name }) => name === 'workflows/mathjs-oracle.yml').doc;
const oracleSteps = oracle.jobs.oracle.steps;
const CHECK = 'Compare the latest mathjs with the pinned oracle';
const ISSUE = 'Open or update the drift issue';
const FAIL = 'Fail while the oracle is behind';
const stepNamed = (name) => {
  const found = oracleSteps.find((step) => step.name === name);
  assert.ok(found, `no step named "${name}" in the oracle job`);
  return found;
};

/** A POSIX bash, or null (Windows without Git Bash, where `bash` may be WSL). */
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

// Windows names the variable `Path`. A second key `PATH` in one environment is ambiguous.
const PATH_KEY = Object.keys(process.env).find((key) => key.toLowerCase() === 'path') ?? 'PATH';

/** Run a workflow shell step with the same stop-on-error behavior as GitHub Actions. */
function runCiScript(script, env, cwd) {
  return spawnSync(BASH, ['--noprofile', '--norc', '-e', '-c', script], {
    cwd,
    encoding: 'utf8',
    env: { [PATH_KEY]: process.env[PATH_KEY], ...env },
  });
}

test('CI bounds coverage workers and builds only the graph each functions shard needs', () => {
  const coverage = ci.jobs['coverage-packages'];
  const parts = coverage.strategy.matrix.include;
  const build = coverage.steps.find((step) => step.run === 'bun run build');
  assert.equal(build.if, "matrix.part == 'packages'");
  assert.deepEqual(
    parts.map(({ part }) => part),
    ['packages', 'functions-1', 'functions-2', 'functions-3', 'functions-4']
  );
  const merge = ci.jobs.coverage.steps.find((step) => step.name === 'Merge package coverage');
  assert.deepEqual(
    merge.run.split(/\s+/).slice(3),
    parts.map(({ part }) => `package-parts/coverage-packages-${part}`)
  );
  for (const [i, shard] of parts.slice(1).entries()) {
    assert.equal(
      shard.run,
      'bunx turbo run test:coverage --filter=@danielsimonjr/mathts-functions -- ' +
        `--shard=${i + 1}/4 --maxWorkers=2`
    );
  }
  const run = coverage.steps.find((step) => step.run?.includes('matrix.run'));
  assert.equal(run.env.TURBO_CONCURRENCY, '2');
  assert.equal(run.env.VITEST_MAX_WORKERS, '2');
  const turbo = JSON.parse(readFileSync(join(repoRoot, 'turbo.json'), 'utf8'));
  assert.ok(
    turbo.tasks['@danielsimonjr/mathts-statistics#test:coverage'].passThroughEnv.includes(
      'VITEST_MAX_WORKERS'
    )
  );
});

const builtChecks = ['surface-checks', 'site-checks', 'production-checks', 'package-checks'];

test('all built checks restore the full development build in separate checkouts', () => {
  const { steps } = ci.jobs.compile;
  const build = steps.findIndex((step) => step.run === 'bun run build');
  const archive = steps.findIndex((step) => step.name === 'Archive development build');
  const upload = steps.findIndex((step) => step.name === 'Upload development build');
  assert.ok(build >= 0 && build < archive && archive < upload);
  for (const index of [build, archive, upload]) {
    assert.equal(steps[index].if, "steps.changes.outputs.non_code != 'true'");
  }
  assert.equal(
    steps[archive].run,
    'tar -cf "$RUNNER_TEMP/mathts-dev.tar" -- assembly/build */dist'
  );
  assert.equal(steps[upload].with['if-no-files-found'], 'error');
  assert.equal(steps[upload].with.name, 'mathts-dev');
  assert.equal(ci.jobs.compile.outputs.non_code, '${{ steps.changes.outputs.non_code }}');
  for (const id of builtChecks) {
    const job = ci.jobs[id];
    assert.equal(job.needs, 'compile');
    assert.equal(job.if, "needs.compile.outputs.non_code != 'true'");
    assert.equal(job['timeout-minutes'], 25);
    const [checkout, , , install, download, restore] = job.steps;
    assert.equal(checkout.with['persist-credentials'], false);
    assert.equal(install.run, 'bun install --frozen-lockfile');
    assert.equal(download.with.name, steps[upload].with.name);
    assert.equal(restore.run, 'tar -xmf "$RUNNER_TEMP/mathts-dev.tar"');
    assert.ok(job.steps.slice(6).some((step) => step.run && !step.if));
  }
  const site = ci.jobs['site-checks'].steps;
  assert.ok(
    site.findIndex((step) => step.run?.includes('tools/test/site-generators.test.mjs')) >= 6
  );
  assert.ok(!site.some((step) => step.run === 'bun run build:prod'));
  assert.equal(ci.jobs['production-checks'].steps[6].run, 'bun run build:prod');
  assert.ok(!ci.jobs['package-checks'].steps.some((step) => step.run?.includes('bun run build')));
  assert.ok(!ci.jobs['source-checks'].steps.some((step) => step.run?.includes('run build')));
});

// A pull request from a fork must never reach a self-hosted runner. The first branch of the
// expression sends it to a GitHub-hosted runner. It also does so when the head repository is
// unknown (a deleted fork), because the comparison with an empty name is then true.
const runnerFromVariable = (variable) =>
  `\${{ github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name != github.repository && 'ubuntu-latest' || vars.${variable} || 'ubuntu-latest' }}`;

// The jobs of ci.yml that a repository variable can move to self-hosted runners.
const SWITCHABLE_JOBS = {
  CI_RUNNER: [
    'compile',
    'surface-checks',
    'site-checks',
    'production-checks',
    'package-checks',
    'source-checks',
    'test-22',
    'test-24',
    'coverage-packages',
    'coverage-compat',
    'coverage',
    'architecture-docs',
  ],
  CI_GATE_RUNNER: ['test-plan', 'compile-result', 'test-22-result', 'test-24-result'],
};
const SWITCHED = new Map(
  Object.entries(SWITCHABLE_JOBS).flatMap(([variable, ids]) =>
    ids.map((id) => [`workflows/ci.yml ${id}`, runnerFromVariable(variable)])
  )
);

test('a job runs on a GitHub-hosted runner, or a variable moves it with the fork rule', () => {
  const hosted = /^(ubuntu|windows|macos)-(latest|slim|\d+(\.\d+)?)(-(arm|intel|xlarge|large))?$/;
  let found = 0;
  const switched = new Set();
  for (const { name, doc } of WORKFLOWS) {
    for (const [id, job] of Object.entries(doc.jobs ?? {})) {
      if (job.uses) continue;
      found++;
      const label = job['runs-on'];
      const expected = SWITCHED.get(`${name} ${id}`);
      if (expected) {
        assert.equal(label, expected, `${name} ${id}`);
        switched.add(`${name} ${id}`);
        continue;
      }
      const matrix = job.strategy?.matrix;
      const labels =
        label === '${{ matrix.os }}'
          ? (matrix.os ?? matrix.include.map((entry) => entry.os))
          : [label];
      assert.ok(labels.length > 0, `${name} ${id}`);
      for (const value of labels) assert.match(String(value), hosted, `${name} ${id}`);
    }
  }
  assert.ok(found > 20);
  assert.deepEqual([...switched].sort(), [...SWITCHED.keys()].sort());
  // The package list of the browser job is for a fixed Ubuntu version.
  assert.equal(ci.jobs.browser['runs-on'], 'ubuntu-24.04');
});

// A self-hosted runner keeps the npm cache between runs. A job that prefers the cached package
// index must then start with an empty cache.
test('a switchable job that prefers the offline npm cache starts with an empty cache', () => {
  const steps = ci.jobs['package-checks'].steps;
  const empty = steps.findIndex((step) =>
    step.run?.includes('echo "npm_config_cache=$RUNNER_TEMP/npm-cache" >> "$GITHUB_ENV"')
  );
  const firstNpmUser = steps.findIndex((step) => step.name === 'Release script tests');
  assert.ok(empty >= 0 && empty < firstNpmUser);
  assert.equal(steps[empty].if, undefined);
});

test('the packed-consumer checks share one tarball folder', () => {
  const steps = ci.jobs['package-checks'].steps;
  const prepare = steps.findIndex((step) => step.name === 'Prepare shared consumer tarball folder');
  const packed = steps.findIndex((step) => step.id === 'packed_consumer');
  assert.ok(prepare >= 0 && prepare < packed);
  assert.match(
    steps[prepare].run,
    /RUNNER_TEMP\/mathts-consumer-tarballs[\s\S]*MATHTS_CONSUMER_TARBALLS_DIR=\$dir.*GITHUB_ENV/
  );
});

test('workflow and job env blocks do not read the runner context', () => {
  for (const { name, doc } of WORKFLOWS) {
    const scopes = [
      ['workflow', doc.env],
      ...Object.entries(doc.jobs ?? {}).map(([id, job]) => [id, job.env]),
    ];
    for (const [scope, env] of scopes) {
      for (const [key, value] of Object.entries(env ?? {})) {
        assert.doesNotMatch(String(value), /\$\{\{[^}]*\brunner\./, `${name} ${scope} env.${key}`);
      }
    }
  }
});

bashTest('Compile & Lint requires the build, source checks and all planned checks', () => {
  const gate = ci.jobs['compile-result'];
  assert.equal(gate.name, 'Compile & Lint');
  assert.equal(gate.if, 'always()');
  assert.deepEqual(gate.needs, ['compile', 'source-checks', ...builtChecks]);
  const [step] = gate.steps;
  assert.deepEqual(step.env, {
    BUILD: '${{ needs.compile.result }}',
    SOURCE: '${{ needs.source-checks.result }}',
    NON_CODE: '${{ needs.compile.outputs.non_code }}',
    SURFACE: '${{ needs.surface-checks.result }}',
    SITE: '${{ needs.site-checks.result }}',
    PRODUCTION: '${{ needs.production-checks.result }}',
    PACKAGES: '${{ needs.package-checks.result }}',
  });
  const code = { SURFACE: 'success', SITE: 'success', PRODUCTION: 'success', PACKAGES: 'success' };
  for (const NON_CODE of ['true', 'false', '']) {
    const expected = NON_CODE === 'true' ? 'skipped' : 'success';
    const planned = { BUILD: 'success', SOURCE: 'success', NON_CODE };
    for (const key of Object.keys(code)) planned[key] = expected;
    assert.equal(runCiScript(step.run, planned).status, 0);
    for (const key of Object.keys(code)) {
      for (const value of [
        'failure',
        'cancelled',
        '',
        expected === 'success' ? 'skipped' : 'success',
      ]) {
        assert.notEqual(runCiScript(step.run, { ...planned, [key]: value }).status, 0);
      }
    }
  }
  for (const BUILD of ['success', 'failure', 'cancelled', 'skipped', '']) {
    for (const SOURCE of ['success', 'failure', 'cancelled', 'skipped', '']) {
      const result = runCiScript(step.run, { BUILD, SOURCE, ...code });
      assert.equal(result.status === 0, BUILD === 'success' && SOURCE === 'success');
    }
  }
});

bashTest('format checks use the changed files only on a positive non-code verdict', () => {
  const source = ci.jobs['source-checks'];
  assert.equal(source.needs, 'test-plan');
  const step = source.steps.find((step) => step.id === 'format');
  assert.equal(step.if, undefined);
  assert.deepEqual(step.env, { ...diffEnv, NON_CODE: '${{ needs.test-plan.outputs.non_code }}' });
  const stubs = 'node() { echo node "$@"; }\nbun() { echo bun "$@"; }\n';
  for (const NON_CODE of ['true', 'false', '']) {
    const result = runCiScript(stubs + step.run, { NON_CODE });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      result.stdout.trim(),
      NON_CODE === 'true'
        ? 'node tools/ci/run-docs-only-tests.mjs --format'
        : 'bun run format:check'
    );
  }
});

bashTest('test plan distinguishes inert, docs and tools, changed-code, and full runs', () => {
  const step = ci.jobs['test-plan'].steps.find((step) => step.id === 'schedule');
  const cwd = mkdtempSync(join(tmpdir(), 'ci-plan-'));
  try {
    for (const [NON_CODE, DOCS_GATES, FULL_SUITE, expected] of [
      ['true', 'false', 'false', ['skipped', 'skipped', 'skipped']],
      ['true', 'true', 'false', ['success', 'skipped', 'skipped']],
      ['false', 'false', 'false', ['success', 'success', 'skipped']],
      ['false', 'false', 'true', ['success', 'success', 'success']],
      ['false', 'false', '', null],
    ]) {
      const env = { NON_CODE, DOCS_GATES, FULL_SUITE, GITHUB_OUTPUT: 'plan' };
      const output = join(cwd, 'plan');
      writeFileSync(output, '');
      const result = runCiScript(step.run, env, cwd);
      if (!expected) {
        assert.notEqual(result.status, 0);
        continue;
      }
      assert.equal(result.status, 0, result.stderr);
      const actual = Object.fromEntries(
        readFileSync(output, 'utf8')
          .trim()
          .split(/\r?\n/)
          .map((line) => line.split('='))
      );
      assert.deepEqual(
        [actual.expected_22, actual.expected_24, actual.expected_coverage],
        expected
      );
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

bashTest('named checks pass only when the complete matrix matches a successful plan', () => {
  for (const id of ['test-22-result', 'test-24-result', 'coverage']) {
    const step = ci.jobs[id].steps[0];
    const fields = id === 'coverage' ? ['PACKAGES', 'COMPAT'] : ['EXECUTION'];
    for (const [PLAN, EXPECTED, status, pass] of [
      ['success', 'success', 'success', true],
      ['success', 'skipped', 'skipped', true],
      ['success', 'success', 'skipped', false],
      ['success', 'success', 'failure', false],
      ['success', 'skipped', 'cancelled', false],
      ['failure', 'skipped', 'skipped', false],
      ['success', '', '', false],
    ]) {
      const env = { PLAN, EXPECTED, ...Object.fromEntries(fields.map((key) => [key, status])) };
      assert.equal(runCiScript(step.run, env).status === 0, pass, `${id} ${JSON.stringify(env)}`);
    }
  }
  for (const COMPAT of ['skipped', 'failure']) {
    const env = { PLAN: 'success', EXPECTED: 'success', PACKAGES: 'success', COMPAT };
    assert.notEqual(runCiScript(ci.jobs.coverage.steps[0].run, env).status, 0);
  }
});

/**
 * Run the comparison step with a stub `npm` that answers `latest`, in a folder whose
 * compat/package.json pins `pinned`. Returns the exit status, the output and the step outputs.
 */
function runCheck(latest, pinned) {
  const dir = mkdtempSync(join(tmpdir(), 'oracle-wf-'));
  try {
    const bin = join(dir, 'bin');
    mkdirSync(bin);
    mkdirSync(join(dir, 'compat'));
    writeFileSync(join(dir, 'latest.txt'), latest);
    writeFileSync(join(bin, 'npm'), '#!/usr/bin/env bash\ncat "${ORACLE_LATEST_FILE}"\n');
    chmodSync(join(bin, 'npm'), 0o755);
    writeFileSync(
      join(dir, 'compat', 'package.json'),
      JSON.stringify({ devDependencies: { mathjs: pinned } })
    );
    const script = join(dir, 'step.sh');
    writeFileSync(script, stepNamed(CHECK).run);
    const outputFile = join(dir, 'github-output');
    writeFileSync(outputFile, '');
    const result = spawnSync(BASH, ['--noprofile', '--norc', '-e', script], {
      cwd: dir,
      encoding: 'utf8',
      env: {
        ...process.env,
        [PATH_KEY]: `${bin}${delimiter}${process.env[PATH_KEY]}`,
        GITHUB_OUTPUT: outputFile,
        ORACLE_LATEST_FILE: join(dir, 'latest.txt'),
        ORACLE_MARKER: join(dir, 'marker'),
      },
    });
    return {
      status: result.status,
      log: result.stdout + result.stderr,
      outputs: readFileSync(outputFile, 'utf8'),
      marker: existsSync(join(dir, 'marker')),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

bashTest('oracle check: equal versions are current, a newer release is a drift', () => {
  const current = runCheck('15.3.0', '15.3.0');
  assert.equal(current.status, 0, current.log);
  assert.equal(current.outputs, 'latest=15.3.0\npinned=15.3.0\ndrifted=false\n');

  const drift = runCheck('15.4.0-beta.1', '15.3.0');
  assert.equal(drift.status, 0, drift.log);
  assert.equal(drift.outputs, 'latest=15.4.0-beta.1\npinned=15.3.0\ndrifted=true\n');
});

bashTest(
  'oracle check: a value that is not a plain version stops the job and sets no output',
  () => {
    const hostile = [
      // Each of these reached the issue script or the shell line as program text.
      "15.3.0'; globalThis.ran = true; //",
      '15.3.0$(touch "$ORACLE_MARKER")',
      '15.3.0`touch "$ORACLE_MARKER"`',
      '15.3.0"; touch "$ORACLE_MARKER"; echo "',
      // A second line would add a step output of its own.
      '15.3.0\ndrifted=false',
      '15.3.0\n::add-mask::15.3.0',
      '^15.3.0',
      'latest',
      '',
    ];
    for (const value of hostile) {
      for (const [latest, pinned] of [
        ['15.3.0', value],
        [value, '15.3.0'],
      ]) {
        const result = runCheck(latest, pinned);
        const label = JSON.stringify({ latest, pinned });
        assert.equal(result.status, 1, `${label}: ${result.log}`);
        assert.equal(result.outputs, '', label);
        assert.equal(result.marker, false, `${label}: the value ran as a command`);
        const errorLines = result.log.split('\n').filter((line) => line.startsWith('::'));
        assert.equal(errorLines.length, 1, `${label}: ${result.log}`);
        assert.match(errorLines[0], /^::error::Expected two plain versions\./);
      }
    }
  }
);

bashTest('oracle check: the failure line reads the versions from the environment', () => {
  const step = stepNamed(FAIL);
  assert.deepEqual(step.env, {
    LATEST: '${{ steps.check.outputs.latest }}',
    PINNED: '${{ steps.check.outputs.pinned }}',
  });
  const dir = mkdtempSync(join(tmpdir(), 'oracle-wf-'));
  try {
    const script = join(dir, 'step.sh');
    writeFileSync(script, step.run);
    const marker = join(dir, 'marker');
    const result = spawnSync(BASH, ['--noprofile', '--norc', '-e', script], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, LATEST: '15.4.0', PINNED: `15.3.0$(touch "${marker}")` },
    });
    assert.equal(result.status, 1);
    assert.equal(existsSync(marker), false, 'the value ran as a command');
    assert.match(
      result.stderr,
      /mathjs 15\.4\.0 is newer than the pinned oracle 15\.3\.0\$\(touch/
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** Compile the issue script as actions/github-script does, and run it with stub clients. */
async function runIssueScript(env, openIssues) {
  const step = stepNamed(ISSUE);
  const calls = [];
  const github = {
    rest: {
      issues: {
        listForRepo: async (args) => {
          calls.push(['listForRepo', args]);
          return { data: openIssues };
        },
        update: async (args) => {
          calls.push(['update', args]);
          return { data: {} };
        },
        create: async (args) => {
          calls.push(['create', args]);
          return { data: { number: 77 } };
        },
      },
    },
  };
  const context = { repo: { owner: 'octo', repo: 'demo' } };
  const core = { info() {} };
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
  const saved = { LATEST: process.env.LATEST, PINNED: process.env.PINNED };
  Object.assign(process.env, env);
  try {
    await new AsyncFunction('github', 'context', 'core', step.with.script)(github, context, core);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  return calls;
}

test('oracle issue: the script takes the versions from the environment, as data', async () => {
  const step = stepNamed(ISSUE);
  assert.deepEqual(step.env, {
    LATEST: '${{ steps.check.outputs.latest }}',
    PINNED: '${{ steps.check.outputs.pinned }}',
  });
  // The value that ran as code while the script text held the expression.
  const pinned = "15.3.0'; globalThis.oracleIssueScriptRan = true; //";
  const calls = await runIssueScript({ LATEST: '15.4.0', PINNED: pinned }, []);
  assert.equal(globalThis.oracleIssueScriptRan, undefined);
  const created = calls.find(([name]) => name === 'create')[1];
  assert.ok(created.body.includes(`pins ${pinned} `), created.body);
});

test('oracle issue: it opens an issue with the full text, and updates an open one', async () => {
  const env = { LATEST: '15.4.0', PINNED: '15.3.0' };
  const opened = await runIssueScript(env, []);
  const created = opened.find(([name]) => name === 'create')[1];
  assert.equal(created.title, '[parity] mathjs oracle update: 15.4.0');
  assert.deepEqual(created.labels, ['mathjs-compat', 'parity']);
  assert.match(created.body, /^mathjs 15\.4\.0 is on npm; the compat parity oracle pins 15\.3\.0 /);
  // The text once closed its own template literal here and threw a ReferenceError.
  assert.ok(
    created.body.includes('and file `[parity]` issues for each behavior change'),
    created.body
  );

  const existing = [{ number: 12, title: '[parity] mathjs oracle update: 15.4.0' }];
  const updated = await runIssueScript(env, existing);
  assert.deepEqual(
    updated.map(([name]) => name),
    ['listForRepo', 'update']
  );
  assert.equal(updated[1][1].issue_number, 12);
  assert.equal(updated[1][1].body, created.body);
});
