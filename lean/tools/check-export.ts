/** Differential checks only. These examples are not independent proof certificates. */
import { spawnSync } from 'node:child_process';
import { parse, fraction } from '@danielsimonjr/mathts-functions';
import { toLeanTerm, toLeanDefinition } from '../src/index.js';

const rat = { type: 'Rat', decimals: 'exact' } as const;
const examples: string[] = [];
for (const s of ['1/2', '3-5', '0'])
  examples.push(`#check (${toLeanTerm(parse(s), rat).term} : Rat)`);
examples.push(toLeanDefinition(parse('g(x)=x^2+1'), { ...rat, type: 'CommRing' }).term);
let seed = 3028;
function draw() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed % 19) + 1;
}
for (let i = 0; i < 64; i++) {
  const [a, b, c, d, e] = [draw(), draw(), draw(), draw(), draw()];
  const x = fraction(d, e);
  const expected = x.pow(2).mul(a).sub(b).div(c).add(x.inverse());
  const { term } = toLeanTerm(parse(`${a}*x^2-${b}`), rat);
  const inverse = toLeanTerm(parse('x^(-1)'), rat).term;
  examples.push(
    `#guard (let x0 : Rat := ${d}/${e}; ${term} / (${c} : Rat) + ${inverse}) == (${expected.numerator} : Rat) / ${expected.denominator}`
  );
}
const result = spawnSync('lean', ['--stdin'], {
  input: examples.join('\n'),
  encoding: 'utf8',
  timeout: 60000,
});
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(result.stdout + result.stderr);
console.log(
  'Lean accepted typed constants, a generic definition and 64 seeded Fraction comparisons.'
);
