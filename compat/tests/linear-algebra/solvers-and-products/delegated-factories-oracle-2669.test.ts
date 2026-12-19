import { expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as compat from '../../../src/index.js';
import { linalgFactories } from '../../../src/linear-algebra/factories.js';

it('leaves lyap and pinv to the functions factories', () => {
  const names = linalgFactories.map((f) => f.fn);
  expect(names).not.toContain('lyap');
  expect(names).not.toContain('pinv');
});

function call(api: object, name: string, ...args: unknown[]): unknown {
  const fn: unknown = Reflect.get(api, name);
  if (typeof fn !== 'function') throw new TypeError('Missing ' + name);
  return Reflect.apply(fn, api, args);
}

// Vitest compares primitive leaves with Object.is, including NaN and signed zero.
function value(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(value);
  if (x === null || typeof x !== 'object') return x;
  const data = x.valueOf();
  return [x.constructor.name, Array.isArray(data) ? value(data) : String(x)];
}

function observe(api: object, name: string, make: (api: object, reads: number[]) => unknown[]) {
  const reads: number[] = [];
  const args = make(api, reads);
  try {
    return { reads, result: value(call(api, name, ...args)) };
  } catch (e) {
    if (e instanceof Error) return { reads, error: e.constructor.name, message: e.message };
    throw e;
  }
}

function compare(oracle: object, api: object, scalar = 'number') {
  for (const name of ['lyap', 'pinv']) {
    const check = (make: (api: object, reads: number[]) => unknown[]) =>
      expect(observe(api, name, make), name + ' ' + scalar).toStrictEqual(
        observe(oracle, name, make)
      );
    const args = (a: unknown, b: unknown = a) => (name === 'lyap' ? [a, b] : [a]);
    for (const data of [
      [],
      [[]],
      [[], []],
      [
        [1, 2],
        [2, 4],
      ],
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      [
        [-2, 1],
        [0, -3],
      ],
    ]) {
      for (const boxed of [false, true])
        check((m) => {
          const wrap = (x: number[][]) => (boxed ? call(m, 'matrix', x) : x);
          return args(
            wrap(data),
            wrap(
              data.length === 2 && data[0].length === 2
                ? [
                    [1, 0],
                    [0, 1],
                  ]
                : data
            )
          );
        });
    }
    for (const size of [
      [0, 2],
      [2, 0],
      [0, 0],
    ])
      check((m) => args(call(m, 'zeros', size, 'dense')));
    check((m) =>
      args(
        [
          [-2, 1],
          [0, -3],
        ].map((row) => row.map((n) => call(m, scalar, n))),
        [
          [1, 0],
          [0, 1],
        ]
      )
    );
    check(() => args([new Array<number>(2), [0, 1]]));
    check((_, reads) =>
      args(
        [
          [-2, 1],
          [0, -3],
        ].map(
          (row, i) =>
            new Proxy(row, {
              get(target, key) {
                if (key === '0' || key === '1') reads.push(i * 2 + Number(key));
                return Reflect.get(target, key);
              },
            })
        ),
        [
          [1, 0],
          [0, 1],
        ]
      )
    );
    check((_, reads) => {
      const rows = [
        [-2, 1],
        [0, -3],
      ];
      Object.defineProperty(rows, 0, {
        get() {
          reads.push(0);
          return [-2, 1];
        },
      });
      Object.defineProperty(rows, 1, {
        get() {
          reads.push(1);
          throw new RangeError('row 1');
        },
      });
      return args(rows, [
        [1, 0],
        [0, 1],
      ]);
    });
    check(() => []);
    if (name === 'pinv') {
      check(() => [[], []]);
      for (const x of [0, -0, 2, [1, 2, 3]]) check(() => [x]);
      check((m) => [
        [
          [call(m, 'complex', 1, 2), 2],
          [3, 4],
        ],
      ]);
    }
  }
}

it('matches mathjs on instance and named exports, including row reads', () => {
  const oracle = mathjs.create(mathjs.all);
  for (const api of [compat.create(compat.all), compat]) compare(oracle, api);
});

it('matches configured mathjs instances', () => {
  for (const config of [{ number: 'BigNumber', precision: 20 }, { number: 'Fraction' }] as const)
    compare(
      mathjs.create(mathjs.all, config),
      compat.create(compat.all, config),
      config.number.toLowerCase()
    );
});
