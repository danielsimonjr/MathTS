# fischerGroupFi24Prime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fischerGroupFi24Prime(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](fischerGroupFi22.md) · [`fischerGroupFi23`](fischerGroupFi23.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Fischer sporadic simple group Fi24 prime.

## Details

- `fischerGroupFi24Prime()` returns the ATLAS group `Fi24'`, the derived Fischer group of order `1,255,205,709,190,661,721,292,800`.
- It is a third-generation Fischer group announced in 1971, with minimal Brauer degree 781.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
fischerGroupFi24Prime().order; // => 1255205709190661721292800n
fischerGroupFi24Prime().atlasName; // => "Fi24'"
```

### Scope

```ts
fischerGroupFi24Prime().generation; // => "3rd"
fischerGroupFi24Prime().minimalBrauerDegree; // => 781
```

## See Also

[`fischerGroupFi22`](fischerGroupFi22.md) and [`fischerGroupFi23`](fischerGroupFi23.md) for the other Fischer groups.
