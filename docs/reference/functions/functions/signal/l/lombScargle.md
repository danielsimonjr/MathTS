# lombScargle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/lomb-scargle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/lomb-scargle.ts)

**Surfaces:** functions export

**Usage**

```ts
lombScargle(t: Vec, y: Vec, freqs: Vec, opts?: LombScargleOptions): number[]
```

<!-- END GENERATED -->

Lomb-Scargle power at given frequencies.

## Details

- `lombScargle(t, y, freqs, opts?)` evaluates the weighted, normalized Lomb normalized periodogram at each angular frequency in `freqs` (rad per time unit).
- The sample times `t` and values `y` must have the same length; uneven spacing is exactly the case the method handles.

## Examples

### Basic Examples

```ts
lombScargle([0, 1, 2, 3], [1, 2, 1, 2], [0.25, 0.5]); // => [4.592850111155731, 4.503754791785802]
```

## See Also

[`plomb`](../p-1/plomb.md) is the MATLAB wrapper with its own frequency grid.
