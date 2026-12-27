# expmFrechet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/matrix-function/expm-frechet.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/matrix-function/expm-frechet.ts)

**Surfaces:** functions export

**Usage**

```ts
expmFrechet(A: LinalgMatrixInput, E: LinalgMatrixInput, options?: ExpmFrechetOptions): ExpmFrechetResult
```

**See Also:** [`expmCond`](expmCond.md)
<!-- END GENERATED -->

Fréchet derivative of the matrix exponential in a given direction.

## Details

- `expmFrechet(A, E, options?)` returns `{ expm, frechet }`: the matrix exponential of `A` and the Fréchet derivative `L_expm(A, E) = d/dt expm(A + t·E) | _t=0`.
- `method: 'SPS'` (default) runs scaling-and-squaring on the 2n × 2n block system, `'blockEnlarge'` the explicit 2n × 2n block exponential.
- `A` and `E` must be square of one shape.

## Options

- `options.method` — `'SPS'` (default) or `'blockEnlarge'`.

## Examples

### Basic Examples

```ts
const r = expmFrechet(
  [
    [0, 0],
    [0, 0],
  ],
  [
    [1, 0],
    [0, 0],
  ]
);
r.expm; // => [[1, 0], [0, 1]]
```

## See Also

`expm` in the bridge category gives the exponential alone; [`expmCond`](expmCond.md) scales the Frechet with the input norm.
