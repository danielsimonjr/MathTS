# builtInMutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/evolution/scalar-mutations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/evolution/scalar-mutations.ts)

**Surfaces:** functions export

**Usage**

```ts
builtInMutation(name: MutationWeightKey, weight: number = DEFAULT_MUTATION_WEIGHTS[name]): AbstractMutation
```

<!-- END GENERATED -->

One built-in mutation as an `AbstractMutation` object, with its default weight or a weight override.

## Details

- `builtInMutation(name, weight?)` returns an `OperatorMutation` whose `apply` delegates to the tree-edit operator of `name`; `weight` defaults to `DEFAULT_MUTATION_WEIGHTS[name]`.
- `name` accepts the eleven `MutationWeightKey` strings (`'rotateTree'`, `'addNode'`, `'deleteNode'`, `'mutateOperator'`, `'identity'`, `'swapOperands'`, `'mutateFeature'`, `'mutateConstant'`, `'insertNode'`, `'simplifyConstants'`, `'randomizeTree'`); an unknown name throws `RangeError`.
- `simplifyConstants` and `identity` mutations are marked `alwaysAccepted: true`, so an evolution that can reject a mutation keeps them.
- The returned object is for `searchScalars` / `SymbolicRegressor` mutation lists — call `.apply(node, rng, ctx)` for the operator behaviour of the same name.

## Examples

### Basic Examples

```ts
builtInMutation('addNode').name; // => 'addNode'
builtInMutation('addNode').weight; // => 2.47
builtInMutation('addNode').alwaysAccepted; // => false
builtInMutation('identity').alwaysAccepted; // => true
```

### Possible Issues

```ts
builtInMutation('simplifyConstants').weight === DEFAULT_MUTATION_WEIGHTS.simplifyConstants; // => true
```

## See Also

[`weightedMutation`](../t-z/weightedMutation.md) for the weighted draw over all operators, and [`identityMutation`](../g-n/identityMutation.md).
