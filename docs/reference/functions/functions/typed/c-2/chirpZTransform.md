# chirpZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/power-spectrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/power-spectrum.ts)

**Surfaces:** functions export

**Usage**

```ts
chirpZTransform(samples: number[] | Float64Array<ArrayBufferLike>, m: number, phiStart?: number | undefined, phiStep?: number | undefined): { re: Float64Array; im: Float64Array; }
chirpZTransform(samples: VectorMatrix, m: number, phiStart?: number | undefined, phiStep?: number | undefined): { re: Float64Array; im: Float64Array; }
```

**See Also:** [`bartlettPSD`](../b-1/bartlettPSD.md) · [`goertzel`](../g/goertzel.md) · [`multiTaperPSD`](../m-2/multiTaperPSD.md) · [`welchPSD`](../w-z/welchPSD.md)
<!-- END GENERATED -->

Chirp-Z (Bluestein) transform: M points of the z-transform along a chirp contour.

## Details

- `samples` — Signal.
- `m` — Output point count.
- `phiStart`, `phiStep` — Contour start angle and step (radians).
- Returns `{ re, im }` as `Float64Array`s.

## Examples

### Basic Examples

```ts
chirpZTransform([1, 2, 3], 4).re.length; // => 4
```

## See Also

[`goertzel`](../g/goertzel.md) is the single-bin form.
