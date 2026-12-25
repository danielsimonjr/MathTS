# create

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/index.ts)

**Surfaces:** compat `create(all)`

**Usage**

```ts
create(factories?: CompatFactoryInput, config?: Partial<CompatConfig> & { number?: 'number'; matrix?: 'Matrix' }): DefaultInstance
create(factories?: CompatFactoryInput, config?: Partial<CompatConfig>): MathInstance
create(factories?: CompatFactoryInput, config?: Partial<CompatConfig>): MathInstance
```

<!-- END GENERATED -->

Create a mathjs-compatible instance from factories and a configuration.

## Details

- `create(all)` builds the full mathjs-compatible surface; `create()` builds the same surface with the default configuration.
- The first argument selects factories: `all` (every factory), an object or an array of factories. A subset instance holds only the functions its factories build.
- The second argument sets the configuration: `number: 'number' | 'BigNumber' | 'bigint' | 'Fraction'`, `matrix: 'Matrix' | 'Array'`, and `precision`.
- An object of plain functions raises `Factory, Object, or Array expected`: wrap each function in [`factory`](../../factories/c-p/factory.md) first.
- Each call builds a fresh instance with its own configuration. Members resolve lazily, so a factory with a missing dependency reports the missing name on first use.

## Examples

```ts
const { create, all } = compat;
const math = create(all);
math.evaluate('2 + 3'); // => 5
math.sin(1); // => 0.8414709848078965
```

```ts
const { create, all } = compat;
const bignum = create(all, { number: 'BigNumber', precision: 21 });
bignum.config().number; // => 'BigNumber'
bignum.evaluate('0.1 + 0.2').toString(); // => '0.3'
```

```ts
const { create, factory } = compat;
const only = create([factory('answer', [], () => 42)]);
only.answer; // => 42
```

## See Also

[`factory`](../../factories/c-p/factory.md) creates a factory for a selected-factories instance, and [`evaluate`](../../../functions/support/c-w/evaluate.md) evaluates in the default instance.
