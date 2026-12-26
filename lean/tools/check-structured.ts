import { execFileSync } from 'node:child_process';
import { parse } from '@danielsimonjr/mathts-functions';
import { toLeanExpression } from '../src/write/structured.js';

const checks: string[] = [];
for (const [input, expected] of [
  ['sum([1,2,3])', '6'],
  ['[1,2;3,4]', '#[#[1,2],#[3,4]]'],
  ['0 < 2 <= 2', 'True'],
  ['1 != 1', 'False'],
  ['1 < 0 ? 4 : 5', '5'],
]) {
  const result = toLeanExpression(parse(input), { type: 'Rat', decimals: 'exact' });
  checks.push(
    result.sort === 'proposition'
      ? '#guard decide ' + result.term + ' == decide ' + expected
      : '#guard ' + result.term + ' == ' + expected
  );
}
const e = toLeanExpression(parse('x == 0 ? 0 : 1/x'), { type: 'Rat', decimals: 'exact' });
for (const x of [0, 1, 2]) {
  checks.push('#guard (let x0 : Rat := ' + x + '; ' + e.nonzero[0] + ') != 0');
  checks.push(
    '#guard (let x0 : Rat := ' +
      x +
      '; ' +
      e.term +
      ') == (' +
      (x === 0 ? '0' : '1/' + x) +
      ' : Rat)'
  );
}
execFileSync('lean', ['--stdin'], {
  input: checks.join('\n') + '\n',
  encoding: 'utf8',
  timeout: 60000,
  stdio: ['pipe', 'inherit', 'inherit'],
});
console.log('Lean checked ' + checks.length + ' structured expressions and domain conditions.');
