import { execFileSync } from 'node:child_process';

const ordinary = { check: 'Node 22 test execution', 'node-version': '22.x', lane: 'all' };
const include = [ordinary];
if (process.env.CHANGED_PR === 'true') {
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
    ordinary.lane = 'rest';
    include.push({ check: 'Node 22 functions tests', 'node-version': '22.x', lane: 'functions' });
  } else if (paths.some((path) => path.startsWith('compat/src/'))) {
    ordinary.lane = 'without-compat';
    for (const lane of ['compat-first', 'compat-last']) {
      include.push({ check: 'Node 22 ' + lane + ' tests', 'node-version': '22.x', lane });
    }
  }
}
console.log('matrix=' + JSON.stringify({ include }));
