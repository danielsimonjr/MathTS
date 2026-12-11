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

Pins: `compat/tests/gamma-challenge-2669.test.ts` (now passing).

## Resolution (pass 3)

- F1 Fixed: a Complex with im = 0 returns `real(re)` (the mathjs `gammaNumber` path with its reflection), a number, as mathjs does.
- F2 Fixed: a Complex with im != 0 runs the mathjs Lanczos (`gammaComplex`, coefficients `gammaG`/`gammaP`) on `CompatComplexBase`. Probe over re in [-6, 6] step 0.37 x im in [-5, 5] step 0.43: 0 / 792 string differences against mathjs 15.3.0.
- Fixing F2 put `compat/dist/index.js` 935 bytes over its 933,888 ceiling. Root cause of the missing headroom: `mathjs-dispatch-order.ts` and `mathjs-typed-errors.ts` each carried a copy of the typed-function 4.2.1 `compareSignatures`/`compareParams`. One generic `signatureComparator` in `mathjs-typed-errors.ts` now serves both; the bundle is 932,863 bytes, the budget file is unchanged.
- `tests/named-complex-results-1869.test.ts` pinned compat `gamma(1+2i)` to the native components with a 14-digit closeness to mathjs; it now asserts exact equality with mathjs 15.3.0 (`0.1519040026700361, 0.01980488016185499`), a tighter check.
