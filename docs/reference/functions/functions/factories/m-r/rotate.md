# rotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-17.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-17.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rotate(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
rotate(...args: unknown[]): unknown
```

**See Also:** [`sylvester`](../s-t/sylvester.md)
<!-- END GENERATED -->

Rotate a two-dimensional point (or vector) by an angle.

## Details

- `rotate(v, theta)` applies the 2×2 rotation matrix of `theta` to the two entries of `v`; a third entry (a `z` coordinate) is passed through untouched.
- The angle is in radians.
- An array in gives an array out, a matrix in a matrix.

## Examples

### Basic Examples

```ts
rotate([5, 6], Math.PI / 2); // => [-6,5]
```

## See Also

[`rotationMatrix`](rotationMatrix.md) builds the matrix this function applies, and [`dotMultiply`](../d-h/dotMultiply.md) is the entry-wise product the rotation does not use.
