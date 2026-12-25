# log

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/typed-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/typed-operations.ts)

**Surfaces:** package root

**Usage**

```ts
log(...args: unknown[]): unknown
```

**See Also:** [`diagonal`](diagonal.md)
<!-- END GENERATED -->

Natural logarithm, element-wise for a matrix and scalar otherwise.

## Details

- The typed dispatch of the `matrix` root: a `DenseMatrix` maps element-wise to `Math.log`, and a number falls back to `Math.log`.
- The other arithmetic names of this file (`add`, `multiply`, ...) live in the `matrix` namespace too; `log` is the element-wise member of that family.
- This host runs the example through the `functions` export of `log`, which for numbers is the same `Math.log`.

## Examples

### Basic Examples

```ts
log(2.718281828459045); // => 1
log(1); // => 0
```

## See Also

[`parallelMatrixLog`](../p-1/parallelMatrixLog.md), [`exp`](../../../arithmetic/arith-dispatch/a-l/exp.md), [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md).
