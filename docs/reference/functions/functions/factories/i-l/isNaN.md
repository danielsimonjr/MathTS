# isNaN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isNaN(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
isNaN(...args: unknown[]): unknown
```

**Aliases:** `IsNaN`

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Whether a value is `NaN` (not a number).

## Details

- A plain `number` test uses `Number.isNaN`; the boxed numeric types (`Complex`, `BigNumber`) test through their own rules, and a numeric string throws (`Cannot convert "NaN" to a number`).
- An array or matrix input maps entry-wise, so each position of the shape keeps its own boolean.

## Examples

### Basic Examples

```ts
isNaN(NaN); // => true
isNaN(1); // => false
isNaN([NaN, 1]); // => [true,false]
```

## See Also

[`isFinite`](isFinite.md) is `false` at exactly the entries this guard marks, and [`isZero`](isZero.md) is the zero check of the same family.
