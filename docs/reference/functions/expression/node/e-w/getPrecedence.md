# getPrecedence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
getPrecedence(_node: unknown, parenthesis?: string, implicit?: string, parent?: unknown): number | null
```

**See Also:** [`getAssociativity`](getAssociativity.md) · [`getOperator`](getOperator.md) · [`isAssociativeWith`](isAssociativeWith.md)
<!-- END GENERATED -->

Get the precedence group of a node: a higher number binds tighter.

## Details

- Groups start at `0` (`AssignmentNode` and `FunctionAssignmentNode`) through `18` (factorial) and `19` (transpose); addition sits in group `12` and multiplication in `13`. Returns `null` for a node whose identifier is in no group, for example a function call.
- A `ParenthesisNode` is unwrapped to its content unless `parenthesis` is `'keep'`.
- An implicit multiplication node reads one group higher (`13` instead of `12`) unless `implicit` is `'show'`, except under a "Rule 2" fraction whose numerator is `[unaryOp]constant / constant`; the `parent` argument supplies that context.
- This is the same table every `toTex` parentheses decision walks; the four LaTeX flags an entry may carry live on the group, not on the node.

## Examples

### Basic Examples

```ts
getPrecedence(parse('2 + 3')); // => 12
getPrecedence(parse('2 * 3')); // => 13
getPrecedence(parse('2 ^ 3')); // => 16
getPrecedence(parse('5!')); // => 18
```

## See Also

[`getAssociativity`](getAssociativity.md) reads the associativity of the group, [`isAssociativeWith`](isAssociativeWith.md) compares two operators, and [`getOperator`](getOperator.md) maps a function name to its symbol.
