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
    await runRunner(root);
    const argvs = readFileSync(argvLog, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    if (nodeMajor < 24) {
      assert.ok(argvs.length >= 5, `expected core + 4 shards + root, got ${argvs.length}`);
      const shardArgvs = argvs.filter((argv) => argv.some((a) => String(a).startsWith('--shard=')));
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

test('split changed runs execute the same commands in the same workspaces exactly once', async () => {
  const { root, argvLog, cleanup } = makeFixture(['core', 'compat', 'functions']);
  try {
    const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs');
    writeFileSync(
      vitest,
      `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(argvLog)}, JSON.stringify([process.cwd(), ...process.argv.slice(2)]) + '\\n');`
    );
    async function commands(lane) {
      writeFileSync(argvLog, '');
      assert.equal(
        await runRunnerWith(root, ['--changed', 'same-base'], {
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
    assert.equal(await runRunnerWith(root, [], { RUN_VITEST_NODE_LANE: 'rest' }), 1);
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

test('only native source changes in the changed PR tier require the functions runner', () => {
  const root = mkdtempSync(join(tmpdir(), 'node-test-lanes-'));
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  const plan = (changed, base, head) =>
    JSON.parse(
      execFileSync(process.execPath, [join(HERE, 'plan-node-test-lanes.mjs')], {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          CHANGED_PR: String(changed),
          BASE_SHA: base,
          HEAD_SHA: head,
        },
      })
        .trim()
        .slice('matrix='.length)
    ).include;
  try {
    git('init', '-q');
    git('commit', '--allow-empty', '-qm', 'base');
    const base = git('rev-parse', 'HEAD');
    for (const dir of ['compat', 'functions']) {
      mkdirSync(join(root, dir, 'src'), { recursive: true });
      writeFileSync(join(root, dir, 'src', 'example.ts'), 'export {};');
      git('add', dir);
      git('commit', '-qm', dir);
      const matrix = plan(true, base, git('rev-parse', 'HEAD'));
      assert.deepEqual(
        matrix.filter((item) => item['node-version'] === '22.x').map((item) => item.lane),
        dir === 'functions' ? ['rest', 'functions'] : ['all']
      );
      assert.deepEqual(
        matrix.filter((item) => item['node-version'] === '24.x'),
        []
      );
    }
    assert.deepEqual(
      plan(false, '', '').map((item) => item.lane),
      ['all']
    );
    assert.throws(() => plan(true, 'missing-base', 'HEAD'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
