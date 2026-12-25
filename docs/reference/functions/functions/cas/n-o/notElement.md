# notElement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/not-element.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/not-element.ts)

**Surfaces:** functions export

**Usage**

```ts
notElement(value: DomainValue, domain: SymbolicDomain | DomainName): boolean | SymExpr
```

<!-- END GENERATED -->

Whether a value is outside a domain.

## Details

- `notElement(value, domain)` is the negation of `inDomain(value, domain)`: true when the value is not a member of the named domain, a symbolic domain, or a real range.

## Examples

### Basic Examples

```ts
notElement(0.5, 'Integers'); // => true
notElement(1, 'Integers'); // => false
```

## See Also

[`inDomain`](../i-1/inDomain.md), [`symIn`](../s-2/symIn.md), [`Exists`](../e/Exists.md).
