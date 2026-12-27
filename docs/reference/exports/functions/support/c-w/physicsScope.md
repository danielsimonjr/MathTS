# physicsScope

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
physicsScope(scope?: Record<string, unknown> | Scope, options?: PhysicsScopeOptions): Record<string, unknown> | Scope
```

**See Also:** [`compileExpr`](compileExpr.md) · [`createInstanceEvaluator`](createInstanceEvaluator.md) · [`evaluate`](evaluate.md) · [`parse`](parse.md) · [`parser`](parser.md) · [`reviver`](reviver.md)
<!-- END GENERATED -->

A scope with CODATA physics constants (`e0`, `G`, `c`, `hbar`, …).

## Details

- The default scope reads `G`, `c`, and `hbar` as units (gauss, speed of light, hectobar); `physicsScope` binds them to the constants.
- Bare `e` is not rebound (it stays Euler's number); `charge: 'scalar'` binds `e0` as the plain SI magnitude.

## Examples

### Basic Examples

```ts
evaluate('e0', physicsScope(undefined, { charge: 'scalar' })); // => 1.602176634e-19
```

## See Also

[`evaluate`](evaluate.md), [`config`](config.md), and [`unitTable`](unitTable.md).
