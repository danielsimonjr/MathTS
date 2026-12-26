# extendOperators

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-extensions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-extensions.ts)

**Surfaces:** functions export

**Usage**

```ts
extendOperators(base?: OperatorExtensionBase, additions: readonly OperatorDescriptor[] = []): OperatorExtensionResult
```

**See Also:** [`createBreakConnectionMutation`](createBreakConnectionMutation.md) · [`createFormConnectionMutation`](createFormConnectionMutation.md) · [`extractExtraMappings`](extractExtraMappings.md)
<!-- END GENERATED -->

Extends the default operator surfaces with custom operator descriptors.

## Details

- Copies a base (default `DEFAULT_BINARY_OPERATORS = ['+', '-', '*', '/']` and `DEFAULT_UNARY_OPERATORS = ['sin', 'cos', 'exp', 'ln']`) and appends `additions`, an array of `OperatorDescriptor` objects `{ name, arity, complexity, ... }`.
- Per-name mapping fields are accepted on each descriptor: `sympyMapping`, `jaxMapping`, `torchMapping`, `jsMapping` — the strings the code emitters print for the operator.
- Validations: a bad descriptor, a duplicate `(name, arity)` inside `additions`, or invalid arity/complexity throws.
- Returns an `OperatorExtensionResult` with `binary`, `unary`, `nary` and the collected `descriptors`; [`extractExtraMappings`](extractExtraMappings.md) reads the mappings out of it.

## Examples

### Basic Examples

```ts
const r = extendOperators(undefined, [{ name: 'inv2', arity: 1, complexity: 1 }]);
r.unary.join(','); // => 'sin,cos,exp,ln'
r.descriptors.length; // => 1
```

### Properties and Relations

```ts
const r = extendOperators({ binary: ['+'], unary: ['sin'] }, []);
r.binary.join(','); // => '+'
r.descriptors.length; // => 0
```

## See Also

[`extractExtraMappings`](extractExtraMappings.md) extracts the per-backend mappings, and [`scalarOperatorSet`](../p-s/scalarOperatorSet.md) turns the same descriptors into grammar fields.
