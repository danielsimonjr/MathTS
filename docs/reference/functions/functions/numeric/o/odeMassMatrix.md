# odeMassMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/specs.ts)

**Surfaces:** functions export

**Usage**

```ts
odeMassMatrix(specOrMatrix: OdeMassMatrixOptions | number[][] | ((t: number, y: number[]) => number[][]), opts?: Omit<OdeMassMatrixOptions, 'MassMatrix' | 'massMatrix'>): OdeMassMatrixSpec
```

**See Also:** [`evaluationMonitor`](../e/evaluationMonitor.md) · [`odeDelay`](odeDelay.md) · [`odeEvent`](odeEvent.md) · [`odeJacobian`](odeJacobian.md)
<!-- END GENERATED -->

Normalize an ODE mass-matrix spec (MATLAB `odeMassMatrix`).

## Details

- `odeMassMatrix(specOrMatrix, opts?)` normalizes the mass matrix of `M(t, y) y' = f(t, y)`: a constant matrix, a callable `M(t, y)`, or the MATLAB options object; the flags mark state dependence and the singular (DAE) case.
- Pass the result to an implicit solver as `options.massMatrix`.

## Examples

### Basic Examples

Use the identity matrix when each derivative has coefficient one.

```ts
odeMassMatrix([
  [1, 0],
  [0, 1],
]); // => { massMatrix: [[1, 0], [0, 1]], stateDependence: 'none', singular: 'maybe', constant: true }
```

## See Also

[`odeJacobian`](odeJacobian.md) is the Jacobian twin, and [`ode23t`](ode23t.md)/[`ode23tb`](ode23tb.md) consume the result.
