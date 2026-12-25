# withAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/assumptions-store.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/assumptions-store.ts)

**Surfaces:** functions export

**Usage**

```ts
withAssumptions<T>(local: AssumptionInput, fn: () => T): T
```

**See Also:** [`assumptionsOf`](../a-2/assumptionsOf.md)
<!-- END GENERATED -->

Run a callback with temporary local assumptions active, restoring the previous assumption state afterwards.

## Details

- `local` — Temporary assumptions, as a string, an array of strings, or a record of target to property or domain.
- `fn` — Callback to execute under those assumptions.
- The assumptions are added on top of the current store; when `fn` returns (or throws), the previous state is restored, so nothing leaks after the call.
- Returns the value `fn` returned.

## Examples

### Basic Examples

```ts
const props = withAssumptions({ u: 'positive' }, () => assumptionsOf('u'));
props.has('real'); // => true
assumptionsOf('u').has('real'); // => false
```

## See Also

[`assumptionsOf`](../a-2/assumptionsOf.md) gives the effective set under the same input form.
