# @danielsimonjr/mathts-parser API Reference

Standalone expression parser for MathTS: the parse function and the Parser class, re-exported as a focused package from @danielsimonjr/mathts-expression.

parser depends on core and expression. It re-exports the parser factories, the AST node constructors, and the operator and keyword metadata.

- **Package:** `@danielsimonjr/mathts-parser` 0.2.2
- **Directory:** `parser/`
- **Dependencies:** `mathts-core`, `mathts-expression`
- **Entry points:** `.`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-parser
```

## Exports

26 exported names, read from the built entry of this package.

### function (24)

`createAccessorNode`, `createArrayNode`, `createAssignmentNode`, `createBlockNode`, `createConditionalNode`, `createConstantNode`, `createFunctionAssignmentNode`, `createFunctionNode`, `createIndexNode`, `createNode`, `createObjectNode`, `createOperatorNode`, `createParenthesisNode`, `createParse`, `createParser`, `createParserClass`, `createRangeNode`, `createRelationalNode`, `createSymbolNode`, `getAssociativity`, `getOperator`, `getPrecedence`, `isAssociativeWith`, `parse`

### object (2)

`keywords`, `properties`

## See also

- [parser/README.md](../../parser/README.md) — package README
- [API index](./README.md)
