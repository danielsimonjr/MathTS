# codataUncertainty

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/unit-support/physical-constants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/unit-support/physical-constants.ts)

**Surfaces:** functions export

**Usage**

```ts
codataUncertainty(name: string): number | undefined
```

<!-- END GENERATED -->

Standard absolute uncertainty of a CODATA 2022 physical constant by its constant name.

## Details

- Reads the committed CODATA 2022 uncertainty table that the unit-valued constants use, so a caller can pair `codataUncertainty(name)` with the constant value itself.
- The name is the constant's identifier, for example `'gravitationConstant'`.
- Exact constants (the four fixed by the 2019 SI redefinition and their descendants) have an uncertainty of `0`.
- An unknown name returns `undefined` instead of throwing.

## Examples

### Basic Examples

```ts
codataUncertainty('gravitationConstant'); // => 1.5e-15
codataUncertainty('speedOfLight'); // => 0
```

### Scope

```ts
codataUncertainty('notAConstant'); // => undefined
```

## See Also

[`unitInfo`](../../types/s-v/unitInfo.md) for unit metadata, and the CODATA constant factories for the values themselves.
