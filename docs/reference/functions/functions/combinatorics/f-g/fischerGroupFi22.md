# fischerGroupFi22

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fischerGroupFi22(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi23`](fischerGroupFi23.md) · [`fischerGroupFi24Prime`](fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Fischer sporadic simple group Fi22.

## Details

- `fischerGroupFi22()` returns the ATLAS group `Fi22` of order `64,561,751,654,400`.
- It is a third-generation Fischer group announced in 1971, with minimal Brauer degree 77.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
fischerGroupFi22().order; // => 64561751654400n
fischerGroupFi22().atlasName; // => "Fi22"
```

### Scope

```ts
fischerGroupFi22().generation; // => "3rd"
fischerGroupFi22().year; // => 1971
```

## See Also

[`fischerGroupFi23`](fischerGroupFi23.md) and [`fischerGroupFi24Prime`](fischerGroupFi24Prime.md) for the larger Fischer groups.
