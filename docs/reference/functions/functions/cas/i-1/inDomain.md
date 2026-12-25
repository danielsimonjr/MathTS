# inDomain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/domains.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/domains.ts)

**Surfaces:** functions export

**Usage**

```ts
inDomain(value: DomainValue, domain: SymbolicDomain | DomainName): boolean | SymExpr
```

**See Also:** [`symIn`](../s-2/symIn.md)
<!-- END GENERATED -->

Whether a value is in a domain.

## Details

- `inDomain(value, domain)` decides membership in a domain name (`'Reals'`, `'Integers'`, ...), a symbolic domain object, or a real range.

## Examples

### Basic Examples

```ts
inDomain(1, 'Integers'); // => true
inDomain(0.5, 'Integers'); // => false
```

### See Also

`[notElement](../n-o/notElement.md)`, `[symIn](../s-2/symIn.md)`, `[Exists](../e/Exists.md)`
