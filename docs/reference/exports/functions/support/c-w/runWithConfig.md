# runWithConfig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/config-api.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/config-api.ts)

**Surfaces:** functions export

**Usage**

```ts
runWithConfig<T>(overlay: Partial<ConfigOptions>, fn: () => T): T
```

**See Also:** [`config`](config.md)
<!-- END GENERATED -->

Run a function while factories see an overlay merged on the config stack.

## Details

- Missing overlay keys fall back to `DEFAULT_CONFIG`; nested calls replace (not merge) the overlay.
- Overlays are synchronous only; the stack is restored in `finally`, including when `fn` throws.

## Examples

### Basic Examples

```ts
runWithConfig({ number: 'Fraction' }, () => evaluate('1/2').type); // => 'Fraction'
```

## See Also

[`config`](config.md), [`evaluate`](evaluate.md), and [`compileExpr`](compileExpr.md).
