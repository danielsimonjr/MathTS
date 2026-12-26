import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { runComparator } from './replay.mjs';

const items = [{ name: 'cert0', statement: '(x : Nat) : x = x' }];
const recorded = readFileSync(new URL('./accepted.json', import.meta.url), 'utf8');

test('preflight rejects absent and wrong toolchains before creating a sandbox', () => {
  const root = mkdtempSync(join(tmpdir(), 'mathts-preflight-'));
  try {
    const attempt = (env) =>
      runComparator(
        items,
        () => 'rfl',
        '',
        (bin) => {
          assert.equal(bin, join(root, 'bin/lake'));
          return { status: 0, stdout: 'Lake (Lean version 4.0.0)' };
        },
        env
      );
    assert.throws(() => attempt({}), /Install leanprover/);
    assert.throws(() => attempt({ LEAN_SYSROOT: root }), /Install leanprover/);
    mkdirSync(join(root, 'lib/lean'), { recursive: true });
    writeFileSync(join(root, 'lib/lean/Init.olean'), '');
    assert.throws(() => attempt({ LEAN_SYSROOT: root }), /Install leanprover/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('replay separates challenge from solution, limits process access and cleans up on every exit', () => {
  const root = mkdtempSync(join(tmpdir(), 'mathts-probe-'));
  try {
    mkdirSync(join(root, 'lib/lean'), { recursive: true });
    writeFileSync(join(root, 'lib/lean/Init.olean'), '');
    function check(result, weekly = false) {
      let project;
      function launch(bin, args, opts) {
        if (bin === join(root, 'bin/lake')) {
          assert.deepEqual(args, ['--version']);
          assert.deepEqual(opts.env, {});
          return { status: 0, stdout: 'Lake (Lean version 4.37.1)' };
        }
        assert.equal(bin, 'bwrap');
        assert.ok(args.includes('--unshare-all') && args.includes('--clearenv'));
        assert.ok(args.includes('--cpu=120') && args.includes('--as=34359738368'));
        assert.equal(args.includes('--paranoid'), weekly);
        assert.deepEqual(opts.env, { PATH: '/usr/bin:/bin' });
        assert.ok(opts.timeout > 0 && opts.maxBuffer > 0);
        function mounted(name) {
          const index = args.indexOf('/project/' + name);
          assert.equal(args[index - 2], '--ro-bind');
          const path = args[index - 1];
          project = dirname(path);
          return readFileSync(path, 'utf8');
        }
        const challenge = mounted('Challenge.lean'),
          solution = mounted('Solution.lean');
        assert.match(challenge, /maxHeartbeats 400000/);
        assert.match(challenge, /theorem cert0 \(x : Nat\) : x = x := sorry/);
        assert.equal(solution, challenge.replace('sorry', 'rfl'));
        assert.deepEqual(JSON.parse(mounted('comparator.json')).theorem_names, ['cert0']);
        return result;
      }
      try {
        return runComparator(items, () => 'rfl', '', launch, {
          LEAN_SYSROOT: root,
          GITHUB_EVENT_NAME: weekly ? 'schedule' : 'pull_request',
          SECRET: 'hidden',
        });
      } finally {
        assert.ok(project);
        assert.equal(existsSync(project), false);
      }
    }
    assert.equal(check({ status: 0, stdout: recorded }, true), 'proved');
    assert.equal(check({ status: 1, stdout: recorded }), 'not proved');
    assert.equal(check({ status: 0, stdout: 'forged' }), 'not proved');
    assert.equal(check({ error: { code: 'ETIMEDOUT' } }), 'timed out');
    assert.throws(() => check({ error: new Error('launcher') }), /launcher/);
    assert.throws(() => check({ stdout: '', stderr: 'missing' }), /Comparator unavailable/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
