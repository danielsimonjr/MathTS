# isAssociativeWith

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
isAssociativeWith(nodeA: unknown, nodeB: unknown, parenthesis: string | undefined): boolean | null
```

**See Also:** [`getAssociativity`](getAssociativity.md) · [`getOperator`](getOperator.md) · [`getPrecedence`](getPrecedence.md)
<!-- END GENERATED -->

Check whether an operator combines with another operator without a required parenthesis.

## Details

- Reads the `associativeWith` list of the `OperatorNode:<fn>` group in the same table `getPrecedence` uses: addition lists addition and subtraction, multiplication lists multiplication, division and the dotted variants; `true` when the second operator is on that list, `false` when the entry carries a list and the second is not on it, and `null` when the entry carries none (the relational and bitshift operators, for example).
- Under the default parenthesis mode both identifiers come from the FIRST node's content (this reproduces the upstream behavior): the second argument is honored only when `parenthesis` is `'keep'`. With `'keep'`, addition against multiplication is `false` and against subtraction is `true`.
- `null` also returns for a node type the table does not hold.

## Examples

### Basic Examples

```ts
isAssociativeWith(parse('1 + 2'), parse('1 - 2')); // => true
isAssociativeWith(parse('1 + 2'), parse('1 * 2')); // => true
isAssociativeWith(parse('1 < 2'), parse('3 > 4')); // => false
isAssociativeWith(parse('1 + 2'), parse('1 * 2'), 'keep'); // => false
isAssociativeWith(parse('1 + 2'), parse('1 - 2'), 'keep'); // => true
```

## See Also

[`getAssociativity`](getAssociativity.md) reads one operator's side and [`getPrecedence`](getPrecedence.md) reads the same table's group order.
