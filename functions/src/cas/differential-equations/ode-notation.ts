/**
 * The unknown functions and the independent variable of differential equations that are written
 * without a list of names, and the older MATLAB notation `Dy`, `D2y` (#1623).
 *
 * @packageDocumentation
 */

import { requireVariable } from '../exact-expression/sx-text.js';

/** Equations as text, with the names that {@link readNotation} found. */
export interface OdeNotation {
  /** The texts; `Dy` and `D2y` are written as `y'` and `y''`. */
  readonly texts: string[];
  /** The unknown functions, in the order of the list or of their first derivative. */
  readonly names: string[];
  /** The independent variable. */
  readonly variable: string;
}

const NAME = '[A-Za-z_][A-Za-z0-9_]*';

/** Names in the order in which `patterns` find them in the texts. */
function namesIn(texts: readonly string[], pattern: RegExp): string[] {
  const found = new Set<string>();
  for (const text of texts) for (const m of text.matchAll(pattern)) found.add(m[1]);
  return [...found];
}

/** The variable of `y'(x)`, `diff(y(x), x)` or `y(x)`, or null when the texts show none. */
function shownVariable(texts: readonly string[], names: readonly string[]): string | null {
  const one = names.join('|');
  const call = `(?:${one})\\s*'*\\s*\\(\\s*(${NAME})\\s*\\)`;
  for (const pattern of [
    new RegExp(`\\bdiff\\(\\s*(?:${one})\\s*(?:\\(\\s*${NAME}\\s*\\))?\\s*,\\s*(${NAME})`),
    new RegExp(`(?<![A-Za-z0-9_])${call}`),
  ]) {
    for (const text of texts) {
      const m = pattern.exec(text);
      if (m !== null) return m[1];
    }
  }
  return null;
}

/**
 * Find the unknown functions and the variable of differential equations.
 *
 * The variable is `variable`, else the argument of the functions in the texts, else `t` when the
 * texts hold it, else `x` when they hold it, else `t`.
 */
export function readNotation(
  texts: readonly string[],
  given: { functions?: string | readonly string[]; variable?: string },
  caller: string
): OdeNotation {
  let names: string[] = [];
  let variable = given.variable;
  if (variable !== undefined) requireVariable(variable, caller, 'the variable');
  if (given.functions !== undefined) {
    const list = typeof given.functions === 'string' ? [given.functions] : given.functions;
    if (!Array.isArray(list) || list.length === 0) {
      throw new TypeError(`${caller}: the functions must be a name or a list of names`);
    }
    names = list.map((f: unknown) => {
      const m = typeof f === 'string' ? /^\s*(\w+)\s*(?:\(\s*(\w+)\s*\))?\s*$/.exec(f) : null;
      if (m === null) {
        throw new TypeError(`${caller}: expected a function such as 'y' or 'y(t)'`);
      }
      if (m[2] !== undefined) {
        variable ??= requireVariable(m[2], caller);
        if (variable !== m[2]) {
          throw new RangeError(`${caller}: ${m[1]}(${m[2]}) does not depend on ${variable}`);
        }
      }
      return requireVariable(m[1], caller, 'a function');
    });
    if (new Set(names).size !== names.length) {
      throw new RangeError(`${caller}: a function occurs twice in the list`);
    }
  } else {
    names = namesIn(texts, new RegExp(`(${NAME})\\s*'`, 'g'));
    const calls = namesIn(texts, new RegExp(`\\bdiff\\(\\s*(${NAME})\\s*[(,)]`, 'g'));
    names = [...new Set([...names, ...calls])];
    if (names.length === 0) names = namesIn(texts, /\bD\d*([A-Za-z_][A-Za-z0-9_]*)/g);
    if (names.length === 0) {
      throw new RangeError(
        `${caller}: the equations hold no derivative such as y' or diff(y(t), t)`
      );
    }
    const at = (y: string): number =>
      texts.join('\n').search(new RegExp(`(?<![A-Za-z0-9_])(?:D\\d*)?${y}(?![A-Za-z0-9_])`));
    names.sort((a, b) => at(a) - at(b));
  }
  const own = new Set(names);
  const plain = texts.map((text) =>
    text.replace(/\bD(\d*)([A-Za-z_][A-Za-z0-9_]*)/g, (word: string, n: string, y: string) => {
      if (own.has(word) || !own.has(y)) return word;
      const order = n === '' ? 1 : Number(n);
      if (order < 1 || order > 50) throw new RangeError(`${caller}: ${word} is no derivative`);
      return y + "'".repeat(order);
    })
  );
  variable ??= shownVariable(plain, names) ?? undefined;
  if (variable === undefined) {
    const words = new Set(plain.flatMap((text) => text.match(new RegExp(NAME, 'g')) ?? []));
    variable = !words.has('t') && words.has('x') && !own.has('x') ? 'x' : 't';
  }
  if (own.has(variable)) {
    throw new RangeError(
      `${caller}: ${variable} is a function and the variable; name the variable`
    );
  }
  return { texts: plain, names, variable };
}
