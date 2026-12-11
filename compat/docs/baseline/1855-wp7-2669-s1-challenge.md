# #2669 slice 1 (gamma) challenge

Probe: compat (`src`) vs pinned mathjs 15.3.0, rendered value + constructor name.

No difference: BigNumber gamma at precision 20 under rounding modes 0-8 (n = 8, 9, 25, 100, 171,
1000); n = 10001, 10002, 10003 (the native/port boundary); `1.0001e3` at precision 5; Array,
DenseMatrix, SparseMatrix; lgamma (-0.5, -3.3, -1e-300, 0.4); Fraction, boolean, string, bigint,
Unit error; `evaluate('gamma(-3.3)')`.

| ID  | Severity                    | Where                                        | Evidence                                                                                                                                                                                                     |
| --- | --------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | medium                      | `compat/src/gamma.ts:47` (Complex signature) | `gamma(complex(-3.3, 0))`: mathjs `0.43851739219876334`, compat `0.4385173921987634`. The real reflection kept for `number` is not used for a Complex with im = 0; the state file said only im != 0 differs. |
| F2  | low (known, in `remaining`) | `compat/src/gamma.ts:47`                     | `complex(0.3,0.2)`, `(-2,1)`, `(0.4,-0.7)` differ in the last digit of re or im.                                                                                                                             |

Not measured: BigNumber n > 10003 (mathjs product too slow to probe within 10 min at 1e30/20000).

Failing pins: `compat/tests/gamma-challenge-2669.test.ts`.
