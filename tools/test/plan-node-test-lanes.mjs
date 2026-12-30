/**
 * Prints the job matrices of the Node test lanes for `$GITHUB_OUTPUT`: `matrix` (Node 22) and
 * `matrix24` (Node 24). The lanes of one matrix run every work item of `run-vitest-node.mjs`
 * exactly once.
 *
 * - Full tier (`FULL_SUITE=true`): eight lanes on each Node version.
 * - Changed files of a pull request (`CHANGED_PR=true`): lanes on Node 22 by changed package.
 * - Otherwise one lane.
 */
import { execFileSync } from 'node:child_process';

/** The name of a job; the lane that also runs the dist smoke test has the plain name. */
const entry = (node, lane, suite) => ({
  check: suite ? `Node ${node} ${suite} tests` : `Node ${node} test execution`,
  'node-version': `${node}.x`,
  lane,
});

const compatLanes = (node) =>
  ['compat-first', 'compat-last'].map((lane) => entry(node, lane, lane));

function changedLanes() {
  const paths = execFileSync(
    'git',
    [
      'diff',
      '--no-renames',
      '--name-only',
      '-z',
      process.env.BASE_SHA + '...' + process.env.HEAD_SHA,
      '--',
      'functions/src',
      'compat/src',
    ],
    { encoding: 'utf8' }
  ).split('\0');
  if (paths.some((path) => path.startsWith('functions/src/'))) {
    return [entry(22, 'rest'), entry(22, 'functions', 'functions')];
  }
  if (paths.some((path) => path.startsWith('compat/src/'))) {
    return [entry(22, 'without-compat'), ...compatLanes(22)];
  }
  return [entry(22, 'all')];
}

const fullLanes = (node) => [
  entry(node, 'others'),
  entry(node, 'large-packages', 'large-packages'),
  entry(node, 'functions-first', 'functions-first'),
  entry(node, 'functions-last', 'functions-last'),
  ...[1, 2, 3, 4].map((index) => entry(node, `compat-${index}`, `compat-${index}`)),
];

const full = process.env.FULL_SUITE === 'true';
const node22 = full
  ? fullLanes(22)
  : process.env.CHANGED_PR === 'true'
    ? changedLanes()
    : [entry(22, 'all')];
const node24 = full ? fullLanes(24) : [entry(24, 'all')];
console.log('matrix=' + JSON.stringify({ include: node22 }));
console.log('matrix24=' + JSON.stringify({ include: node24 }));
