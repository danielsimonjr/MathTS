# symIn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/domains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/domains.ts)

**Surfaces:** functions export

**Usage**

```ts
symIn(value: DomainValue, domain: SymbolicDomain | DomainName): boolean | SymExpr
```

**See Also:** [`inDomain`](../i-1/inDomain.md)
<!-- END GENERATED -->

A symbolic membership test.

## Details

- `symIn(value, domain)` builds the `SymExpr` relation `in(value, domain)`; numeric inputs still decide through `inDomain`.

## Examples

### Basic Examples

```ts
symIn('x', 'Integers').expr; // => 'in(x, Integers)'
```

### See Also

`[inDomain](../i-1/inDomain.md)`, `[notElement](../n-o/notElement.md)`, `[Exists](../e/Exists.md)`
