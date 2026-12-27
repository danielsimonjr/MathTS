# extractExtraMappings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-extensions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-extensions.ts)

**Surfaces:** functions export

**Usage**

```ts
extractExtraMappings(source: OperatorExtensionResult | readonly OperatorDescriptor[]): OperatorExtraMappings
```

**See Also:** [`createBreakConnectionMutation`](createBreakConnectionMutation.md) · [`createFormConnectionMutation`](createFormConnectionMutation.md) · [`extendOperators`](extendOperators.md)
<!-- END GENERATED -->

Reads the per-backend mapping records out of descriptors or an extension result.

## Details

- Accepts an `OperatorExtensionResult` or a plain `OperatorDescriptor[]` and returns a frozen `OperatorExtraMappings` with the four frozen records `extraSympyMappings`, `extraJaxMappings`, `extraTorchMappings`, `extraJsMappings`.
- A descriptor field left `undefined` contributes nothing, so the records hold only the mappings the caller wrote.
- A unary descriptor whose name is a built-in lowered function is keyed by its lowered name (`ln` → `log`); other descriptors are keyed by their own name.
- The records feed the `extra_*_mappings` options of the regressor and the `to*Source` emitters.

## Examples

### Basic Examples

```ts
const m = extractExtraMappings([{ name: 'inv2', arity: 1, complexity: 1, torchMapping: '1/x**2' }]);
m.extraTorchMappings.inv2; // => '1/x**2'
```

### Scope

```ts
const r = extendOperators(undefined, [
  { name: 'inv2', arity: 1, complexity: 1, sympyMapping: '1/x**2' },
]);
extractExtraMappings(r).extraSympyMappings.inv2; // => '1/x**2'
```

## See Also

[`extendOperators`](extendOperators.md) collects the descriptors, and [`toSympySource`](../t-z/toSympySource.md) prints them.
