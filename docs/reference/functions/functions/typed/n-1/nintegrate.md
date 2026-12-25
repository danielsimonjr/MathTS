# nintegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nintegrate(f: (x: f64) => f64, a: f64, b: f64, opts?: QuadOptions): f64
nintegrate(f: (x: UnitInstance) => UnitInstance, a: UnitInstance, b: UnitInstance, opts?: QuadOptions): f64 | UnitInstance
nintegrate(f: (x: UnitInstance) => f64, a: UnitInstance, b: UnitInstance, opts?: QuadOptions): f64 | UnitInstance
nintegrate(f: (x: f64) => UnitInstance, a: f64, b: f64, opts?: QuadOptions): f64 | UnitInstance
nintegrate(f: (x: QuadScalar) => QuadScalar, a: QuadScalar, b: QuadScalar, opts?: QuadOptions): f64 | UnitInstance
nintegrate(f: (x: never) => unknown, a: QuadScalar, b: QuadScalar, opts?: QuadOptions): f64 | UnitInstance
```

<!-- END GENERATED -->

Numerically integrate a callable over an interval.

## Details

- `f` — Integrand callable.
- `a`, `b` — Integration bounds.

## Examples

### Basic Examples

```ts
nintegrate((x) => x * x, 0, 1); // => 0.3333333333333323
```

## See Also

[[`simpson`](../s-2/simpson.md)](../s-2/simpson.md) and [`gaussQuad`](../g/gaussQuad.md) pick the rule explicitly.
