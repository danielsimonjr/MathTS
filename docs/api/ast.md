# @danielsimonjr/mathts-ast API Reference

Standalone AST node constructors for MathTS expressions, re-exported as a focused package from @danielsimonjr/mathts-expression.

ast depends on core and expression. It re-exports the expression node constructors and their types, without the parser or the operator metadata. Use parser when you also need to parse text.

- **Package:** `@danielsimonjr/mathts-ast` 0.2.2
- **Directory:** `ast/`
- **Dependencies:** `mathts-core`, `mathts-expression`
- **Entry points:** `.`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-ast
```

## Exports

16 exported names, read from the built entry of this package.

### function (16)

`createAccessorNode`, `createArrayNode`, `createAssignmentNode`, `createBlockNode`, `createConditionalNode`, `createConstantNode`, `createFunctionAssignmentNode`, `createFunctionNode`, `createIndexNode`, `createNode`, `createObjectNode`, `createOperatorNode`, `createParenthesisNode`, `createRangeNode`, `createRelationalNode`, `createSymbolNode`

## See also

- [ast/README.md](../../ast/README.md) — package README
- [API index](./README.md)
