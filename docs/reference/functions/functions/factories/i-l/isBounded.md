# isBounded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isBounded(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
isBounded(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Whether a value is finite and within the representable range.

## Details

- `true` for every finite number and `false` for `Infinity`, `-Infinity` and `NaN`; the boxed numeric types narrow through their own checks.- This is the guard the numeric kernels run before a result can be trusted downstream.

## Examples

### Basic Examples

```ts
isBounded(1); // => true
isBounded(Infinity); // => false
```

## See Also

[`isFinite`](isFinite.md) is the near twin for plain numbers, and [`isNaN`](isNaN.md) singles the not-a-number case out.
