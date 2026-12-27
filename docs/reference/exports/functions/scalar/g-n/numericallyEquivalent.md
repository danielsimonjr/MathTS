# numericallyEquivalent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/numeric-equivalence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/numeric-equivalence.ts)

**Surfaces:** functions export

**Usage**

```ts
numericallyEquivalent(a: ScalarNode, b: ScalarNode, options: NumericEquivalenceOptions): NumericEquivalence
```

<!-- END GENERATED -->

Samples two scalar trees on a domain and compares the values.

## Details

- Samples random points from `options.domain` (one half-open box `[lo, hi)` per free symbol), evaluates both trees with [`compileScalar`](../a-f/compileScalar.md), and compares with the core `nearlyEqual` tolerances `relTol = 1e-9`, `absTol = 1e-12` by default.
- Returns `{ verdict: 'consistent', samplesUsed }`, `{ verdict: 'counterexample', at, a, b }` with the failing point and both values, or `{ verdict: 'inconclusive', reason: 'too-few-valid-samples' }`.
- `options.rng` is required (call `next()` only); `samples` (default `64`) sets the point count; `upToConstant: true` tolerates one scale factor; `logUniform` samples the named symbols log-uniformly on a positive box.
- Numerical agreement on samples is evidence, not proof: a `consistent` verdict never proves symbolic equivalence.

## Examples

### Basic Examples

```ts
const opts = { domain: { x: [0, 10] }, rng: createSeededRng(0) };
numericallyEquivalent(
  scalar.op('*', [scalar.symbol('x'), scalar.number(2)]),
  scalar.op('+', [scalar.symbol('x'), scalar.symbol('x')]),
  opts
).verdict; // => 'consistent'
numericallyEquivalent(
  scalar.op('+', [scalar.symbol('x'), scalar.number(1)]),
  scalar.op('*', [scalar.symbol('x'), scalar.number(2)]),
  { domain: { x: [0, 10] }, rng: createSeededRng(1) }
).verdict; // => 'counterexample'
```

### Properties and Relations

```ts
const r0 = numericallyEquivalent(scalar.number(1), scalar.number(1), {
  domain: {},
  rng: createSeededRng(0),
});
r0.samplesUsed; // => 1
```

## See Also

[`scalarDerivative`](../p-s/scalarDerivative.md) gives an exact symbolic check, and [`simplifyConstants`](../p-s/simplifyConstants.md) folds what is provably equal.
