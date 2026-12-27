/**
 * The tree of a boolean formula over relations, and its reader.
 *
 * @packageDocumentation
 */

/** A relation sign. */
export type RelOp = '==' | '!=' | '<' | '<=' | '>' | '>=';

/** The tree of a boolean formula. */
export type BoolNode =
  | { kind: 'const'; value: boolean }
  | { kind: 'atom'; text: string }
  | { kind: 'rel'; lhs: string; op: RelOp; rhs: string }
  | { kind: 'not'; child: BoolNode }
  | { kind: 'and'; left: BoolNode; right: BoolNode }
  | { kind: 'or'; left: BoolNode; right: BoolNode }
  | { kind: 'xor'; left: BoolNode; right: BoolNode }
  | { kind: 'implies'; left: BoolNode; right: BoolNode }
  | { kind: 'iff'; left: BoolNode; right: BoolNode };

interface BoolToken {
  kind: 'lparen' | 'rparen' | 'not' | 'and' | 'or' | 'xor' | 'implies' | 'iff' | 'atom';
  value: string;
}

/**
 * Find the matching closing parenthesis index starting from an opening `(` at `start`.
 */
function findMatchingParen(s: string, start: number): number {
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Determine whether a parenthesized group `( ... )` contains top-level boolean
 * connectives or relations (so it should be parsed as a boolean sub-formula)
 * vs. pure arithmetic (so it belongs to an atomic expression like `(x + 1)^2 > 0`).
 */
function parenIsBooleanGroup(inner: string): boolean {
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0) {
      const rest = inner.slice(i);
      if (
        rest.startsWith('&&') ||
        rest.startsWith('||') ||
        rest.startsWith('<=>') ||
        rest.startsWith('=>') ||
        rest.startsWith('->') ||
        rest.startsWith('==') ||
        rest.startsWith('!=') ||
        rest.startsWith('~=') ||
        rest.startsWith('<=') ||
        rest.startsWith('>=') ||
        ch === '<' ||
        ch === '>' ||
        ch === '=' ||
        ch === '!' ||
        ch === '~' ||
        ch === '&' ||
        ch === '|' ||
        ch === '∧' ||
        ch === '∨' ||
        ch === '¬'
      ) {
        return true;
      }
      if (/^(and|or|not|xor|iff|implies)\b/i.test(rest)) {
        const prev = i > 0 ? inner[i - 1] : ' ';
        if (!/[A-Za-z0-9_]/.test(prev)) return true;
      }
    }
  }
  // Single boolean variable inside parens, e.g. !(p)
  const trimmed = inner.trim();
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed)) return true;
  return false;
}

function tokenizeBooleanFormula(input: string): BoolToken[] {
  const s = input.trim();
  const tokens: BoolToken[] = [];
  let i = 0;
  const n = s.length;

  const isBoundaryBefore = (idx: number): boolean => idx === 0 || !/[A-Za-z0-9_]/.test(s[idx - 1]);

  while (i < n) {
    if (/\s/.test(s[i])) {
      i++;
      continue;
    }
    const rest = s.slice(i);
    if (rest.startsWith('<=>')) {
      tokens.push({ kind: 'iff', value: '<=>' });
      i += 3;
      continue;
    }
    if (rest.startsWith('=>') || rest.startsWith('->')) {
      tokens.push({ kind: 'implies', value: '=>' });
      i += 2;
      continue;
    }
    if (rest.startsWith('&&')) {
      tokens.push({ kind: 'and', value: '&&' });
      i += 2;
      continue;
    }
    if (rest.startsWith('||')) {
      tokens.push({ kind: 'or', value: '||' });
      i += 2;
      continue;
    }
    if (s[i] === '&' || s[i] === '∧') {
      tokens.push({ kind: 'and', value: '&&' });
      i++;
      continue;
    }
    if (s[i] === '|' || s[i] === '∨') {
      tokens.push({ kind: 'or', value: '||' });
      i++;
      continue;
    }
    if (s[i] === '⊻') {
      tokens.push({ kind: 'xor', value: 'xor' });
      i++;
      continue;
    }
    if (s[i] === '¬' || ((s[i] === '!' || s[i] === '~') && s[i + 1] !== '=')) {
      tokens.push({ kind: 'not', value: '!' });
      i++;
      continue;
    }
    if (isBoundaryBefore(i)) {
      const kw = rest.match(/^(and|or|not|xor|iff|implies)\b/i);
      if (kw) {
        const lower = kw[1].toLowerCase();
        if (lower === 'and') tokens.push({ kind: 'and', value: '&&' });
        else if (lower === 'or') tokens.push({ kind: 'or', value: '||' });
        else if (lower === 'not') tokens.push({ kind: 'not', value: '!' });
        else if (lower === 'xor') tokens.push({ kind: 'xor', value: 'xor' });
        else if (lower === 'iff') tokens.push({ kind: 'iff', value: '<=>' });
        else tokens.push({ kind: 'implies', value: '=>' });
        i += kw[1].length;
        continue;
      }
    }
    if (s[i] === '(') {
      const close = findMatchingParen(s, i);
      if (close < 0) throw new SyntaxError('Unmatched opening parenthesis in logical formula');
      const inner = s.slice(i + 1, close);
      // Only treat as a boolean grouping paren if it isn't followed by an arithmetic operator or relation
      const after = s.slice(close + 1).trimStart();
      const continuesArithmetic =
        /^[+\-*/^]/.test(after) || /^(==|!=|~=|<=|>=|<|>|=)(?![=>])/.test(after);
      if (!continuesArithmetic && parenIsBooleanGroup(inner)) {
        tokens.push({ kind: 'lparen', value: '(' });
        i++;
        continue;
      }
    }
    if (s[i] === ')') {
      tokens.push({ kind: 'rparen', value: ')' });
      i++;
      continue;
    }

    // Consume an atomic expression (possibly a chained inequality like `0 < x <= 5` or `x^2 + y^2 <= 1`)
    const start = i;
    let depth = 0;
    while (i < n) {
      const ch = s[i];
      if (ch === '(') {
        depth++;
        i++;
        continue;
      }
      if (ch === ')') {
        if (depth === 0) break;
        depth--;
        i++;
        continue;
      }
      if (depth === 0) {
        const r = s.slice(i);
        if (
          r.startsWith('<=>') ||
          r.startsWith('=>') ||
          r.startsWith('->') ||
          r.startsWith('&&') ||
          r.startsWith('||') ||
          ch === '&' ||
          ch === '|' ||
          ch === '∧' ||
          ch === '∨' ||
          ch === '⊻' ||
          ch === '¬'
        ) {
          break;
        }
        if ((ch === '!' || ch === '~') && s[i + 1] !== '=') {
          break;
        }
        if (isBoundaryBefore(i) && /^(and|or|not|xor|iff|implies)\b/i.test(r)) {
          break;
        }
      }
      i++;
    }
    const atomText = s.slice(start, i).trim();
    if (atomText === '') {
      throw new SyntaxError(`Unexpected token near '${s.slice(start, start + 10)}'`);
    }
    tokens.push({ kind: 'atom', value: atomText });
  }
  return tokens;
}

/**
 * Parse an atomic string into a boolean constant, single relation, chained
 * relation conjunction (e.g. `-1 < x < 1` -> `(-1 < x) && (x < 1)`), or plain atom.
 */
function parseAtomText(text: string): BoolNode {
  const s = text.trim();
  if (s === 'true' || s === 'True') return { kind: 'const', value: true };
  if (s === 'false' || s === 'False') return { kind: 'const', value: false };

  // Scan top-level relational operators (handling chained comparisons like a < x <= b)
  const parts: string[] = [];
  const ops: RelOp[] = [];
  let depth = 0;
  let segStart = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0) {
      let op: RelOp | null = null;
      let len = 0;
      if (s.startsWith('==', i)) {
        op = '==';
        len = 2;
      } else if (s.startsWith('!=', i) || s.startsWith('~=', i)) {
        op = '!=';
        len = 2;
      } else if (s.startsWith('<=', i)) {
        op = '<=';
        len = 2;
      } else if (s.startsWith('>=', i)) {
        op = '>=';
        len = 2;
      } else if (ch === '<') {
        op = '<';
        len = 1;
      } else if (ch === '>') {
        op = '>';
        len = 1;
      } else if (ch === '=') {
        op = '==';
        len = 1;
      }
      if (op) {
        parts.push(s.slice(segStart, i).trim());
        ops.push(op);
        i += len - 1;
        segStart = i + 1;
      }
    }
  }
  if (ops.length === 0) {
    return { kind: 'atom', text: s };
  }
  parts.push(s.slice(segStart).trim());
  if (parts.some((p) => p === '')) {
    throw new SyntaxError(`Invalid relational expression '${s}'`);
  }
  let node: BoolNode = { kind: 'rel', lhs: parts[0], op: ops[0], rhs: parts[1] };
  for (let k = 1; k < ops.length; k++) {
    const next: BoolNode = { kind: 'rel', lhs: parts[k], op: ops[k], rhs: parts[k + 1] };
    node = { kind: 'and', left: node, right: next };
  }
  return node;
}

/**
 * Read a boolean formula: relations, names, `&&`, `||`, `!`, `xor`, `=>`, `<=>` and their words.
 *
 * @throws SyntaxError when the text is not a formula
 */
export function parseBooleanFormula(input: string): BoolNode {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new TypeError('Logical formula must be a non-empty string');
  }
  const tokens = tokenizeBooleanFormula(input);
  let pos = 0;

  function parseIff(): BoolNode {
    let left = parseImplies();
    while (pos < tokens.length && tokens[pos].kind === 'iff') {
      pos++;
      left = { kind: 'iff', left, right: parseImplies() };
    }
    return left;
  }

  function parseImplies(): BoolNode {
    const left = parseOr();
    if (pos < tokens.length && tokens[pos].kind === 'implies') {
      pos++;
      // Right-associative: a => b => c === a => (b => c)
      return { kind: 'implies', left, right: parseImplies() };
    }
    return left;
  }

  function parseOr(): BoolNode {
    let left = parseXor();
    while (pos < tokens.length && tokens[pos].kind === 'or') {
      pos++;
      left = { kind: 'or', left, right: parseXor() };
    }
    return left;
  }

  function parseXor(): BoolNode {
    let left = parseAnd();
    while (pos < tokens.length && tokens[pos].kind === 'xor') {
      pos++;
      left = { kind: 'xor', left, right: parseAnd() };
    }
    return left;
  }

  function parseAnd(): BoolNode {
    let left = parseUnary();
    while (pos < tokens.length && tokens[pos].kind === 'and') {
      pos++;
      left = { kind: 'and', left, right: parseUnary() };
    }
    return left;
  }

  function parseUnary(): BoolNode {
    if (pos < tokens.length && tokens[pos].kind === 'not') {
      pos++;
      return { kind: 'not', child: parseUnary() };
    }
    if (pos < tokens.length && tokens[pos].kind === 'lparen') {
      pos++;
      const inner = parseIff();
      if (pos >= tokens.length || tokens[pos].kind !== 'rparen') {
        throw new SyntaxError('Expected closing parenthesis in logical formula');
      }
      pos++;
      return inner;
    }
    if (pos < tokens.length && tokens[pos].kind === 'atom') {
      const tok = tokens[pos++];
      return parseAtomText(tok.value);
    }
    throw new SyntaxError('Unexpected end of logical formula');
  }

  const root = parseIff();
  if (pos !== tokens.length) {
    throw new SyntaxError(`Unexpected trailing token '${tokens[pos].value}' in logical formula`);
  }
  return root;
}

/** The relation that holds exactly when `op` does not. */
export function negateRelOp(op: RelOp): RelOp {
  switch (op) {
    case '==':
      return '!=';
    case '!=':
      return '==';
    case '<':
      return '>=';
    case '<=':
      return '>';
    case '>':
      return '<=';
    case '>=':
      return '<';
  }
}
