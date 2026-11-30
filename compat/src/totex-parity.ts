/**
 * Compat-only `toTex` adapter for #1577 (unit names). The operator spacing of #1578 and
 * the relational parenthesis are the mathjs policy of the expression package's nodes.
 */

import { MATHJS_PARITY_NAMES } from './parity-names.generated.js';

const MATHJS_PARITY_NAME_SET = new Set<string>(MATHJS_PARITY_NAMES);

type ToTexOptions = Record<string, unknown>;

type MathNodeLike = {
  type?: string;
  name?: string;
  forEach: (callback: (node: MathNodeLike) => void) => void;
  _toTex: (options?: ToTexOptions) => string;
  toTex: (options?: ToTexOptions) => string;
};

type UnitLike = { isValuelessUnit: (name: string) => boolean };

/** mathjs suppresses unit TeX only when the name is also on the mathjs instance. */
function instanceNameBlocksUnitSymbol(name: string, math: Record<string, unknown>): boolean {
  if (typeof math[name] === 'undefined') return false;
  return MATHJS_PARITY_NAME_SET.has(name);
}

function symbolUnitToTex(name: string): string {
  if (name === 'deg') return ' ^\\circ';
  const symbol = `\\mathrm{${name}}`;
  return symbol[0] === '\\' ? symbol : ` ${symbol}`;
}

/**
 * Make `SymbolNode._toTex` of one compat instance print a unit name as mathjs 15.3.0 does.
 * mathjs prints a symbol as a unit when the name is a valueless unit and its own
 * namespace does not define it; compat defines more names than mathjs, so the test
 * reads the mathjs name list.
 *
 * The override sits on the class prototype. Nothing is defined on a node: an own
 * method over an inherited one is a ghosted method, which the member-access rules
 * refuse (`parse("x").toTex()` inside an expression), and a node made by `map`,
 * `transform`, `clone` or a constructor call is covered too.
 */
export function installCompatSymbolToTex(
  SymbolNodeClass: { prototype: object },
  math: Record<string, unknown>,
  Unit: UnitLike
): void {
  const proto = SymbolNodeClass.prototype as {
    _toTex: (this: MathNodeLike, options?: ToTexOptions) => string;
  };
  const original = proto._toTex;
  Object.defineProperty(proto, '_toTex', {
    value: function _toTex(this: MathNodeLike, options?: ToTexOptions): string {
      const symbolName = this.name;
      if (
        typeof symbolName === 'string' &&
        Unit.isValuelessUnit(symbolName) &&
        !instanceNameBlocksUnitSymbol(symbolName, math)
      ) {
        return symbolUnitToTex(symbolName);
      }
      return original.call(this, options);
    },
    writable: true,
    configurable: true,
    enumerable: false,
  });
}
