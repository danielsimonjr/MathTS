import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';

const samples = [1, 2, 4, 3];
for (const [name, args] of [
  ['acf', [2]],
  ['movingAverage', [2]],
  ['ewma', [0.5]],
  ['detrend', []],
  ['detrend', ['constant']],
] as const) {
  it(name + ' preserves sparse column and dense row samples for ' + args.join(), () => {
    const expected = Reflect.apply(m[name], undefined, [new Float64Array(samples), ...args]);
    const column = m.sparse(samples.map((x) => [x]));
    const result = Reflect.apply(m[name], undefined, [column, ...args]);
    expect(result.storage()).toBe('sparse');
    expect(result.toArray()).toEqual(expected.map((x: number) => [x]));
    const expr = name + '(v' + (args.length ? ',opt' : '') + ')';
    const evaluated: unknown = m.evaluate(expr, { v: m.matrix([samples]), opt: args[0] });
    expect(evaluated).toEqual(m.matrix([expected]));
  });
}
