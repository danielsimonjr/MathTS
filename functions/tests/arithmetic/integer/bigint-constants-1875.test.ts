import { expect, it } from 'vitest';
import { compile, evaluate, runWithConfig } from '../../../dist/index.js';

it('uses the live precision for irrational constants combined with bigint operands', () => {
  runWithConfig({ number: 'bigint', precision: 40 }, () => {
    expect(String(evaluate('pi'))).toBe('3.141592653589793238462643383279502884197');
    expect(String(evaluate('atan2(2, 2) / pi'))).toBe('0.25');
    expect(String(evaluate('log(e, 10)'))).toBe('0.4342944819032518276511289189166050822944');
    expect(String(evaluate('sin(pi / 2)'))).toBe('1');
    expect(evaluate('pi', { pi: 7n })).toBe(7n);
    expect(String(compile('π').evaluate())).toBe(String(evaluate('pi')));
  });
  expect(evaluate('pi')).toBe(Math.PI);
});
