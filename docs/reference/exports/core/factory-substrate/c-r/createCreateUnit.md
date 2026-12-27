# createCreateUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/unit-support/create-unit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/unit-support/create-unit.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCreateUnit(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that builds the `createUnit` typed function for a given function scope.

## Details

- The returned function registers user-defined units on the `Unit` class of its scope, accepting a definition object, a definition string, a `Unit` value, or a bare unit name.
- Definition strings accept any parseable unit expression (`'0.514444444 m/s'`); an empty definition creates a base unit.
- Options carry `prefixes`, `aliases`, `offset`, and `override`; `override: true` replaces an existing unit, which includes built-ins such as `furlong`.
- The factory requires the `typed` function and the `Unit` type of its instance, both of which must be registered in the caller's typed instance.

## Examples

### Basic Examples

Use `mathTyped` from the core package as `typed` alongside its `Unit` class. Remove the temporary unit after checking the scale.

```ts
const register = createCreateUnit({ typed: mathTyped, Unit });
register('doctestspan', '2 m');
unitInfo('doctestspan').scale; // => 2
removeUnit('doctestspan');
```

## Possible Issues

- Calling the factory without the `typed` and `Unit` dependencies of its instance throws: `Cannot create function "createUnit", some dependencies are missing: "typed", "Unit"`. `createCreateUnit` is normally consumed through the factory wiring of a full mathjs-compatible instance, which supplies both.

## See Also

[`isUnit`](isUnit.md), [`unitInfo`](../../types/s-v/unitInfo.md), and [`createCreateUnit`](createCreateUnit.md)'s consumers in the compat factory wiring.
