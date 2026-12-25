# rotationMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-16.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-16.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rotationMatrix(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
rotationMatrix(...args: unknown[]): unknown
```

**See Also:** [`schur`](../s-t/schur.md)
<!-- END GENERATED -->

2×2 (or 3×3 with an axis) rotation matrix of an angle.

## Details

- `rotationMatrix(theta)` builds the 2×2 rotation matrix `[[cos, -sin], [sin, cos]]`; an optional second array argument names a rotation **axis** for a 3×3 matrix.
- With `theta = 0` the result is the identity, and an optional `format` argument selects the storage of the result.

## Examples

### Basic Examples

```ts
rotationMatrix(Math.PI / 2).toArray(); // => [[6.123233995736766e-17,-1],[1,6.123233995736766e-17]]
```

## See Also

[`rotate`](rotate.md) applies the same transform to one vector, and [`identity`](../i-l/identity.md) is the angle-zero special case.
