# fischerGroupFi23

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/sporadic-groups.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/sporadic-groups.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fischerGroupFi23(): SporadicGroupObject
```

**See Also:** [`babyMonsterGroupB`](../a-b/babyMonsterGroupB.md) · [`conwayGroupCo1`](../c-e/conwayGroupCo1.md) · [`conwayGroupCo2`](../c-e/conwayGroupCo2.md) · [`conwayGroupCo3`](../c-e/conwayGroupCo3.md) · [`fischerGroupFi22`](fischerGroupFi22.md) · [`fischerGroupFi24Prime`](fischerGroupFi24Prime.md) · [`haradaNortonGroupHN`](../h-m/haradaNortonGroupHN.md) · [`heldGroupHe`](../h-m/heldGroupHe.md)
<!-- END GENERATED -->

Return the Fischer sporadic simple group Fi23.

## Details

- `fischerGroupFi23()` returns the ATLAS group `Fi23` of order `4,089,470,473,293,004,800`.
- It is a third-generation Fischer group announced in 1971, with minimal Brauer degree 253.
- This is a symbolic descriptor without permutation generators.

## Examples

### Basic Examples

```ts
fischerGroupFi23().order; // => 4089470473293004800n
fischerGroupFi23().atlasName; // => "Fi23"
```

### Scope

```ts
fischerGroupFi23().generation; // => "3rd"
fischerGroupFi23().minimalBrauerDegree; // => 253
```

## See Also

[`fischerGroupFi22`](fischerGroupFi22.md) and [`fischerGroupFi24Prime`](fischerGroupFi24Prime.md) for the other Fischer groups.
