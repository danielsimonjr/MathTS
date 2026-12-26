# config

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/config-api.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/config-api.ts)

**Surfaces:** functions export

**Usage**

```ts
config(options?: PublicConfigOptions): ConfigOptions & { deterministic: boolean }
```

**See Also:** [`runWithConfig`](runWithConfig.md)
<!-- END GENERATED -->

Read or update the global MathTS runtime config.

## Details

- With no argument, returns a copy of the current config; pass a partial to merge it in place on `DEFAULT_CONFIG`.
- The `deterministic` key is forwarded to `setDeterministic`, not stored; `randomSeed` restarts the RNG.

## Examples

### Basic Examples

```ts
config().number; // => 'number'
```

## See Also

[`runWithConfig`](runWithConfig.md), [`evaluate`](evaluate.md), and [`parser`](parser.md).
