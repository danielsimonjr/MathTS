# find

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/scipy-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/scipy-constants.ts)

**Surfaces:** package root

**Usage**

```ts
find(sub?: string | null): string[]
```

**See Also:** [`constantPrecision`](constantPrecision.md) · [`constantUnit`](constantUnit.md) · [`convert_temperature`](convert_temperature.md) · [`findConstant`](findConstant.md) · [`lambda2nu`](../g-l/lambda2nu.md) · [`nu2lambda`](../m-q/nu2lambda.md) · [`value`](../v/value.md)
<!-- END GENERATED -->

Search the CODATA 2022 physical constant keys for a substring.

## Details

- `find(sub)` returns every key of `physical_constants` whose lower-cased spelling contains the lower-cased `sub`, in table order. Matching is a case-insensitive substring search.
- Called with no argument or `null` it returns a copy of the whole key list.
- A `sub` that is neither string nor null/undefined throws `TypeError`.

## Examples

### Basic Examples

```ts
find('speed of light in vacuum'); // => ["speed of light in vacuum"]
find('vacuum').length; // => 4
```

## See Also

[`findConstant`](findConstant.md) is the same function under an unambiguous name., [`value`](../v/value.md) reads a constant by its key and unit..
