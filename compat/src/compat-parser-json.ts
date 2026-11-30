/** Expression functions compiled in-parser carry `syntax` and `expr` for JSON (#1782). */
type ExpressionFunction = ((...args: unknown[]) => unknown) & {
  syntax?: string;
  expr?: string;
};

/** True when `value` is a parser-defined function with mathjs `syntax` / `expr` metadata. */
export function isExpressionFunction(value: unknown): value is ExpressionFunction {
  const fn = value as Partial<ExpressionFunction>;
  return (
    typeof value === 'function' && typeof fn.syntax === 'string' && typeof fn.expr === 'string'
  );
}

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
