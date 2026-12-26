# ridders

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/finite-differences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/finite-differences.ts)

**Surfaces:** functions export

**Usage**

```ts
ridders(f: (x: number) => number, a: number, b: number, opts: ScalarSolveOptions = {}): number
```

**See Also:** [`finiteDifferenceCoefficients`](../f-1/finiteDifferenceCoefficients.md) · [`fixedPoint`](../f-1/fixedPoint.md)
<!-- END GENERATED -->

Ridders' exponential-sweep root refinement.

## Details

- `ridders(f, a, b, opts?)` refines a sign-change bracket by fitting exponentials to three iterates and halving toward the interpolated zero, keeping the bracket valid each round; the result doubles the bracketing rate over bisection.
- The tolerances and iteration budget follow the scalar-root convention; a non-converged run throws unless `fullOutput` is set.

## Examples

### Basic Examples

```ts
ridders((x) => x * x - 4, 0, 10); // => 2
```

## See Also

[`riddersDerivative`](riddersDerivative.md) uses the same sweep idea on derivatives, and [`bisect`](../b-1/bisect.md) is the plain bracketing baseline.
