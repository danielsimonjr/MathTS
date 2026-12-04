import { execFileSync } from 'node:child_process';

const ordinary = { check: 'Node 22 test execution', 'node-version': '22.x', lane: 'all' };
const include = [ordinary];
if (process.env.CHANGED_PR === 'true') {
  const paths = execFileSync('git', [
    'diff',
    '--no-renames',
    '--name-only',
    '-z',
    process.env.BASE_SHA + '...' + process.env.HEAD_SHA,
    '--',
    'functions/src',
  ]);
  if (paths.length) {
    ordinary.lane = 'rest';
    include.push({ check: 'Node 22 functions tests', 'node-version': '22.x', lane: 'functions' });
  }
}
console.log('matrix=' + JSON.stringify({ include }));
