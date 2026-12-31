import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Workspace order lists short packages before `functions`. The runner must still *start*
 * `functions` first. Node 22 shards it 4 ways; Node 24+ runs one unsharded process with
 * `--maxWorkers` equal to machine CPUs. `compat` is four shards in the pool on every Node.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const REAL_RUNNER = join(HERE, 'run-vitest-node.mjs');
const REAL_WORKSPACES = join(HERE, 'workspaces.mjs');
const nodeMajor = Number.parseInt(process.versions.node, 10);

function makeFixture(packages = ['core', 'functions']) {
  const root = mkdtempSync(join(tmpdir(), 'run-vitest-node-schedule-'));
  mkdirSync(join(root, 'tools', 'test'), { recursive: true });
  copyFileSync(REAL_RUNNER, join(root, 'tools', 'test', 'run-vitest-node.mjs'));
  copyFileSync(REAL_WORKSPACES, join(root, 'tools', 'test', 'workspaces.mjs'));

  writeFileSync(
    join(root, 'package.json'),
    `${JSON.stringify({ name: 'fixture', private: true, workspaces: packages }, null, 2)}\n`
  );
  for (const name of packages) {
    mkdirSync(join(root, name), { recursive: true });
    writeFileSync(
      join(root, name, 'package.json'),
      `${JSON.stringify({ name: `@fixture/${name}`, version: '1.0.0', scripts: { test: 'vitest run' } }, null, 2)}\n`
    );
    writeFileSync(join(root, name, 'vitest.config.ts'), 'export default {};\n');
  }

  const argvLog = join(root, 'argv.log');
  writeFileSync(argvLog, '');
  mkdirSync(join(root, 'node_modules', 'vitest'), { recursive: true });
  writeFileSync(
    join(root, 'node_modules', 'vitest', 'vitest.mjs'),
    [
      "import { appendFileSync } from 'node:fs';",
      `appendFileSync(${JSON.stringify(argvLog)}, JSON.stringify(process.argv.slice(2)) + '\\n');`,
      '',
    ].join('\n')
  );
  chmodSync(join(root, 'node_modules', 'vitest', 'vitest.mjs'), 0o755);

  return { root, argvLog, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

function runRunner(root, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(root, 'tools', 'test', 'run-vitest-node.mjs')], {
      cwd: root,
      stdio: ['ignore', 'ignore', 'ignore'],
      env: { ...process.env, RUN_VITEST_NODE_CONCURRENCY: '4', ...env },
    });
    child.on('error', reject);
    child.on('close', (code) => resolve(code));
  });
}

function workerCapFrom(argv) {
  for (const arg of argv) {
    const inline = /^--(?:maxWorkers|max-workers)=(\d+)$/.exec(arg);
    if (inline) return Number(inline[1]);
  }
  return undefined;
}

test('functions starts first with the Node-major worker layout', async () => {
  const { root, argvLog, cleanup } = makeFixture();
  try {
    assert.equal(await runRunner(root, { RUN_VITEST_NODE_CPUS: '' }), 0);
    const argvs = readArgvs(argvLog);
    if (nodeMajor < 24) {
      assert.equal(argvs.length, 6, 'core + 4 shards + root');
      const hostShards = argvs.filter(shardOf);
      assert.deepEqual(hostShards.map(shardOf).sort(), [
        '--shard=1/4',
        '--shard=2/4',
        '--shard=3/4',
        '--shard=4/4',
      ]);
      const workers = Math.max(1, Math.floor(availableParallelism() / 4));
      for (const argv of hostShards) assert.equal(workerCapFrom(argv), workers);

      // Four concurrent items get one worker each on a four-CPU budget, even on larger hosts.
      writeFileSync(argvLog, '');
      assert.equal(await runRunner(root, { RUN_VITEST_NODE_CPUS: '4' }), 0);
      const shardArgvs = readArgvs(argvLog).filter(shardOf);
      assert.equal(shardArgvs.length, 4, 'Node 22 must spawn four functions shards');
      assert.ok(
        shardArgvs.every((argv) => workerCapFrom(argv) === 1),
        'Node 22 shards use the per-item worker cap'
      );
    } else {
      assert.equal(argvs.length, 3, 'functions + core + root');
      const first = argvs[0];
      assert.equal(
        first.some((a) => String(a).startsWith('--shard=')),
        false,
        `Node 24+ must not shard functions; got ${JSON.stringify(first)}`
      );
      assert.equal(workerCapFrom(first), availableParallelism());
    }
  } finally {
    cleanup();
  }
});

/**
 * `compat` is the longest item of the suite. One process with the per-item worker cap runs
 * its files on one worker while the other slots of the pool are empty. The runner cuts it
 * into shards on every Node, so the pool keeps every slot in use.
 */
function readArgvs(argvLog) {
  return readFileSync(argvLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

const shardOf = (argv) => argv.find((a) => String(a).startsWith('--shard='));

test('compat runs as four shards in the pool on every Node', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat']);
  try {
    assert.equal(await runRunner(root), 0);
    const argvs = readArgvs(argvLog);
    assert.equal(argvs.length, 6, `expected core + 4 compat shards + root, got ${argvs.length}`);
    const shards = argvs.map(shardOf).filter(Boolean).sort();
    assert.deepEqual(shards, ['--shard=1/4', '--shard=2/4', '--shard=3/4', '--shard=4/4']);
    assert.ok(
      argvs.filter(shardOf).every((argv) => workerCapFrom(argv) !== undefined),
      'each compat shard carries a worker cap'
    );
  } finally {
    cleanup();
  }
});

test('RUN_VITEST_NODE_POOL_SHARDS overrides the shard count of a package', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat']);
  try {
    assert.equal(await runRunner(root, { RUN_VITEST_NODE_POOL_SHARDS: 'compat=1,core=2' }), 0);
    const shards = readArgvs(argvLog).map(shardOf).filter(Boolean).sort();
    assert.deepEqual(shards, ['--shard=1/2', '--shard=2/2'], 'compat unsharded, core in two');
  } finally {
    cleanup();
  }
});

test('the shared runner limits workers without losing either compat shard', async () => {
  const { root, argvLog, cleanup } = makeFixture(['compat']);
  try {
    const status = await runRunner(root, {
      RUN_VITEST_NODE_CPUS: '2',
      RUN_VITEST_NODE_LANE: 'compat-last',
      RUN_VITEST_NODE_CONCURRENCY: '2',
    });
    assert.equal(status, 0);
    const argvs = readArgvs(argvLog);
    assert.deepEqual(argvs.map(shardOf).sort(), ['--shard=3/4', '--shard=4/4']);
    for (const args of argvs) assert.equal(workerCapFrom(args), 1);
  } finally {
    cleanup();
  }
});

test('each full compat job gives its single shard the job budget', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat', 'functions']);
  try {
    for (const index of [1, 2, 3, 4]) {
      writeFileSync(argvLog, '');
      assert.equal(
        await runRunner(root, {
          RUN_VITEST_NODE_LANE: `compat-${index}`,
          RUN_VITEST_NODE_CPUS: '2',
        }),
        0
      );
      const argvs = readArgvs(argvLog);
      assert.deepEqual(argvs.map(shardOf), [`--shard=${index}/4`]);
      assert.equal(workerCapFrom(argvs[0]), Math.min(2, availableParallelism()));
    }
    assert.equal(
      await runRunner(root, {
        RUN_VITEST_NODE_LANE: 'compat-1',
        RUN_VITEST_NODE_POOL_SHARDS: 'compat=3',
      }),
      1
    );
  } finally {
    cleanup();
  }
});

test('the CPU budget also limits every functions worker on both Node versions', async () => {
  const { root, argvLog, cleanup } = makeFixture(['functions']);
  try {
    const status = await runRunner(root, {
      RUN_VITEST_NODE_CPUS: '2',
      RUN_VITEST_NODE_LANE: 'functions',
    });
    assert.equal(status, 0);
    const argvs = readArgvs(argvLog);
    assert.equal(argvs.length, nodeMajor < 24 ? 4 : 1);
    const workers = nodeMajor < 24 ? 1 : Math.min(2, availableParallelism());
    for (const args of argvs) assert.equal(workerCapFrom(args), workers);
  } finally {
    cleanup();
  }
});

test('each full functions job gives its single shard the job budget', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat', 'functions']);
  try {
    for (const index of [1, 2, 3, 4]) {
      writeFileSync(argvLog, '');
      assert.equal(
        await runRunner(root, {
          RUN_VITEST_NODE_LANE: `functions-${index}`,
          RUN_VITEST_NODE_CPUS: '2',
        }),
        0
      );
      const argvs = readArgvs(argvLog);
      assert.deepEqual(argvs.map(shardOf), [`--shard=${index}/4`]);
      assert.equal(workerCapFrom(argvs[0]), Math.min(2, availableParallelism()));
    }
  } finally {
    cleanup();
  }
});

test('the two full functions lanes partition all four shards under the shared CPU budget', async () => {
  for (const [lane, expected] of [
    ['functions-first', ['--shard=1/4', '--shard=2/4']],
    ['functions-last', ['--shard=3/4', '--shard=4/4']],
  ]) {
    const { root, argvLog, cleanup } = makeFixture(['functions', 'compat', 'core']);
    try {
      assert.equal(
        await runRunner(root, {
          RUN_VITEST_NODE_CPUS: '2',
          RUN_VITEST_NODE_LANE: lane,
        }),
        0
      );
      const argvs = readArgvs(argvLog);
      assert.deepEqual(argvs.map(shardOf).sort(), expected);
      for (const args of argvs) assert.equal(workerCapFrom(args), 1);
    } finally {
      cleanup();
    }
  }
});

test('a malformed RUN_VITEST_NODE_POOL_SHARDS fails the run', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat']);
  try {
    assert.equal(await runRunner(root, { RUN_VITEST_NODE_POOL_SHARDS: 'compat=many' }), 1);
    assert.deepEqual(readArgvs(argvLog), [], 'no test process starts');
  } finally {
    cleanup();
  }
});

/** Runs the fixture runner with arguments and returns its exit code. */
function runRunnerWith(root, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [join(root, 'tools', 'test', 'run-vitest-node.mjs'), ...args],
      {
        cwd: root,
        stdio: ['ignore', 'ignore', 'ignore'],
        env: { ...process.env, RUN_VITEST_NODE_CONCURRENCY: '4', ...env },
      }
    );
    child.on('error', reject);
    child.on('close', (code) => resolve(code));
  });
}

test('--changed limits every vitest item to the tests of the changed files', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'functions', 'compat']);
  try {
    assert.equal(await runRunnerWith(root, ['--changed', 'abc1234']), 0);
    const argvs = readArgvs(argvLog);
    assert.ok(argvs.length >= 4, `expected every item to run, got ${argvs.length}`);
    for (const argv of argvs) {
      assert.ok(argv.includes('--changed=abc1234'), JSON.stringify(argv));
      assert.ok(argv.includes('--passWithNoTests'), JSON.stringify(argv));
    }
  } finally {
    cleanup();
  }
});

test('a run without --changed passes no changed-files flag', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat']);
  try {
    assert.equal(await runRunnerWith(root, []), 0);
    for (const argv of readArgvs(argvLog)) {
      assert.ok(!argv.some((a) => String(a).startsWith('--changed')), JSON.stringify(argv));
      assert.ok(!argv.includes('--passWithNoTests'), JSON.stringify(argv));
    }
  } finally {
    cleanup();
  }
});

test('--changed without a base, or an unknown argument, fails the run', async () => {
  for (const args of [['--changed'], ['--changed', '--other'], ['--chnaged=abc']]) {
    const { root, argvLog, cleanup } = makeFixture(['core', 'compat']);
    try {
      assert.equal(await runRunnerWith(root, args), 1, JSON.stringify(args));
      assert.deepEqual(readArgvs(argvLog), [], 'no test process starts');
    } finally {
      cleanup();
    }
  }
});

test('split runs execute the same commands in the same workspaces exactly once', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat', 'functions', 'assembly']);
  try {
    rmSync(join(root, 'assembly', 'vitest.config.ts'));
    writeFileSync(
      join(root, 'assembly', 'package.json'),
      JSON.stringify({ scripts: { test: 'node assembly-test.mjs' } })
    );
    writeFileSync(
      join(root, 'assembly', 'assembly-test.mjs'),
      `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(argvLog)}, JSON.stringify([process.cwd(), 'assembly-test.mjs']) + '\\n');`
    );
    const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs');
    writeFileSync(
      vitest,
      `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(argvLog)}, JSON.stringify([process.cwd(), ...process.argv.slice(2)]) + '\\n');`
    );
    async function commands(lane, args = ['--changed', 'same-base']) {
      writeFileSync(argvLog, '');
      assert.equal(
        await runRunnerWith(root, args, {
          RUN_VITEST_NODE_LANE: lane,
        }),
        0
      );
      return readArgvs(argvLog)
        .map((argv) => JSON.stringify(argv))
        .sort();
    }
    const expected = await commands('all');
    const functions = await commands('functions');
    const rest = await commands('rest');
    assert.ok(functions.length && rest.length);
    assert.ok(functions.every((cmd) => JSON.parse(cmd)[0] === join(root, 'functions')));
    assert.ok(rest.every((cmd) => JSON.parse(cmd)[0] !== join(root, 'functions')));
    assert.deepEqual([...functions, ...rest].sort(), expected);
    const remaining = await commands('without-compat');
    const first = await commands('compat-first');
    const last = await commands('compat-last');
    assert.equal(first.length, 2);
    assert.equal(last.length, 2);
    assert.ok([...first, ...last].every((cmd) => JSON.parse(cmd)[0] === join(root, 'compat')));
    assert.deepEqual([...remaining, ...first, ...last].sort(), expected);
    // The original single functions lane remains available outside the full matrix.
    const wholeSuite = await commands('all', []);
    const lanes = [];
    for (const lane of ['others', 'large-packages', 'functions', 'compat-first', 'compat-last']) {
      const own = await commands(lane, []);
      assert.ok(own.length > 0, lane);
      lanes.push(...own);
    }
    assert.deepEqual(lanes.sort(), wholeSuite);
    assert.equal(
      await runRunnerWith(root, ['--changed', 'same-base'], {
        RUN_VITEST_NODE_LANE: 'misspelled',
      }),
      1
    );
  } finally {
    cleanup();
  }
});

test('the plan splits the full tier on both Node versions and changed PRs by package', () => {
  const root = mkdtempSync(join(tmpdir(), 'node-test-lanes-'));
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  const plans = (env) =>
    Object.fromEntries(
      execFileSync(process.execPath, [join(HERE, 'plan-node-test-lanes.mjs')], {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, FULL_SUITE: 'false', CHANGED_PR: 'false', ...env },
      })
        .trim()
        .split('\n')
        .map((line) => {
          const at = line.indexOf('=');
          return [line.slice(0, at), JSON.parse(line.slice(at + 1)).include];
        })
    );
  const plan = (changed, base, head) =>
    plans({ CHANGED_PR: String(changed), BASE_SHA: base, HEAD_SHA: head }).matrix;
  try {
    git('init', '-q');
    git('commit', '--allow-empty', '-qm', 'base');
    const base = git('rev-parse', 'HEAD');
    function addFile(path) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), 'export {};');
      git('add', path);
      git('commit', '-qm', path);
      return git('rev-parse', 'HEAD');
    }
    const other = addFile('compat/tests/example.test.ts');
    const compat = addFile('compat/src/example.ts');
    const native = addFile('functions/src/example.ts');
    for (const [from, to, expected] of [
      [base, other, ['all']],
      [other, compat, ['without-compat', 'compat-first', 'compat-last']],
      [compat, native, ['rest', 'functions']],
      [other, native, ['rest', 'functions']],
    ]) {
      const matrix = plan(true, from, to);
      assert.deepEqual(
        matrix.map((item) => item.lane),
        expected
      );
      assert.ok(matrix.every((item) => item['node-version'] === '22.x'));
    }
    assert.deepEqual(
      plan(false, '', '').map((item) => item.lane),
      ['all']
    );
    assert.throws(() => plan(true, 'missing-base', 'HEAD'));
    assert.deepEqual(
      plans({ CHANGED_PR: 'true', BASE_SHA: base, HEAD_SHA: native }).matrix24.map((i) => i.lane),
      ['all']
    );
    const full = plans({ FULL_SUITE: 'true' });
    for (const [key, node] of [
      ['matrix', '22.x'],
      ['matrix24', '24.x'],
    ]) {
      assert.deepEqual(
        full[key].map((item) => item.lane),
        [
          'others',
          'large-packages',
          'functions-1',
          'functions-2',
          'functions-3',
          'functions-4',
          'compat-1',
          'compat-2',
          'compat-3',
          'compat-4',
        ]
      );
      assert.ok(full[key].every((item) => item['node-version'] === node));
      assert.equal(new Set(full[key].map((item) => item.check)).size, 10);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
