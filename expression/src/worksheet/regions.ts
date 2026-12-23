/**
 * Split the text of a worksheet into its regions: one statement each.
 *
 * @packageDocumentation
 */

import type { MathNode } from '../node/Node.js';

/** One statement of a worksheet, or the syntax error that is in its place. */
export type Region =
  | { readonly source: string; readonly node: MathNode; readonly visible: boolean }
  | { readonly source: string; readonly error: unknown };

type Parse = (text: string) => MathNode;

const OPEN = '([{';
const CLOSE = ')]}';

/** Lines, joined while a bracket is open or the next line goes on with `else` or `on error`. */
function* statements(text: string): Generator<string> {
  let depth = 0;
  let current = '';
  const lines = text.split('\n');
  for (const [i, line] of lines.entries()) {
    const code = line.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/(#|\/\/).*$/, '');
    for (const c of code) {
      if (OPEN.includes(c)) depth++;
      else if (CLOSE.includes(c)) depth = Math.max(0, depth - 1);
    }
    current += (current === '' ? '' : '\n') + line;
    if (depth > 0 || /^\s*(else|on[ \t]+error)\b/.test(lines[i + 1] ?? '')) continue;
    yield current;
    current = '';
  }
  if (current !== '') yield current;
}

/** The regions of text that parses as a whole. */
function parsedRegions(node: MathNode): Region[] {
  const { blocks } = node as { blocks?: ReadonlyArray<{ node: MathNode; visible: boolean }> };
  const { isBlockNode } = node as { isBlockNode?: boolean };
  const entries = isBlockNode === true && blocks !== undefined ? blocks : [{ node, visible: true }];
  return entries.map((entry) => ({ ...entry, source: entry.node.toString() }));
}

/** True for a node that stands for no text, such as that of a comment. */
function isBlank(node: MathNode): boolean {
  const { isConstantNode, value } = node as { isConstantNode?: boolean; value?: unknown };
  return isConstantNode === true && value === undefined && node.toString() === 'undefined';
}

/**
 * Read the regions of a worksheet. When the text has a syntax error, each statement is read on its
 * own, so the error stays in its region and the others still count.
 */
export function readRegions(text: string, parse: Parse): Region[] {
  const source = text.replace(/\r\n?/g, '\n');
  const read = (part: string): Region[] =>
    parsedRegions(parse(part)).filter((region) => 'error' in region || !isBlank(region.node));
  try {
    return read(source);
  } catch {
    const regions: Region[] = [];
    for (const part of statements(source)) {
      try {
        regions.push(...read(part));
      } catch (error) {
        regions.push({ source: part.trim(), error });
      }
    }
    return regions;
  }
}
