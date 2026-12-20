import { isExpressionFunction } from '@danielsimonjr/mathts-expression/internal';

// The expression package owns the check for a parser-defined function with syntax / expr
// metadata (#2844); compat kept an identical copy before.

/** Tagged JSON payload for a mathjs {@link Parser} scope (#1782). */
export type ParserJsonShape = {
  mathjs: 'Parser';
  variables: Record<string, unknown>;
  functions: Record<string, string>;
};

/** Serialize a parser scope to mathjs 15.3.0 JSON (`mathjs: 'Parser'`). */
export function parserToJSON(scope: Map<string, unknown>): ParserJsonShape {
  const json: ParserJsonShape = {
    mathjs: 'Parser',
    variables: {},
    functions: {},
  };

  for (const [name, value] of scope) {
    if (typeof value === 'function') {
      if (!isExpressionFunction(value)) {
        throw new Error(`Cannot serialize external function ${name}`);
      }
      json.functions[name] = `${value.syntax} = ${value.expr}`;
    } else {
      json.variables[name] = value;
    }
  }

  return json;
}
