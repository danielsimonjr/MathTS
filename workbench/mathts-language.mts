import {
  CompletionItemInsertTextRule,
  CompletionItemKind,
  LanguageRegistry,
  Range,
  TokenizationController,
  type CompletionItem,
  type ITextModel,
  type Position,
} from '@danielsimonjr/fourjs-ui/editor';
import { catalog, unitGroups, type Entry } from './catalog.mjs';

/** FourJS language ID for worksheet expressions and assertions. */
export const MATHTS_LANGUAGE = 'mathts';

// Mathematical names can contain Greek letters. Workbook cell IDs use the
// narrower ASCII grammar checked below.
const identifier = /[$_\p{L}][$_\p{L}\d]*/u;
const functions = catalog.Functions.flatMap((section) => section.entries);
const constants = catalog.Constants.flatMap((section) => section.entries);
const library = new Map<string, Entry>();
for (const entry of [...functions, ...constants]) {
  library.set(entry.title.split('(')[0], entry);
}
const units = new Map<string, { dimension: string; label: string }>();
for (const group of unitGroups) {
  for (const [symbol, label] of Object.entries(group.units)) {
    units.set(symbol, { dimension: group.name, label });
  }
}
const unitSymbols = [...units.keys()];

// Restrict an explicit conversion to compatible units when its source unit
// is known. A space separates a numeric literal from a new unit symbol.
function symbolAt(model: ITextModel, position: Position) {
  const { lineNumber, column } = position;
  const line = model.getLineContent(lineNumber);
  // FourJS normally starts a new word after / or ^. Keep a compound symbol
  // together while it is being typed so accepting “km/h” replaces all of “km/”.
  const compound = model.getWordAtPosition(
    position,
    /\b[A-Za-z]+(?:\/[A-Za-z]*(?:\^[23]?)?|\^[23]?)/
  );
  const candidate =
    compound && unitSymbols.some((symbol) => symbol.startsWith(compound.word))
      ? compound
      : undefined;
  const simple = model.getWordAtPosition(position, identifier);
  const prefix = line.slice(0, (candidate?.startColumn ?? simple?.startColumn ?? column) - 1);
  const conversion = /(?:^|\s)(\S+)\s+(?:to|in)\s+$/.exec(prefix);
  const quantity = /(?:^|[^\w.])(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?\s+$/.test(prefix);
  const unit = !!conversion || quantity;
  const word = unit && candidate ? candidate : simple;
  const range = new Range(
    lineNumber,
    word?.startColumn ?? column,
    lineNumber,
    word?.endColumn ?? column
  );
  return {
    range,
    name: word?.word,
    unit,
    unitPrefix: unit && candidate ? candidate.word.slice(0, column - candidate.startColumn) : '',
    converting: !!conversion,
    dimension: conversion ? units.get(conversion[1])?.dimension : undefined,
    argsPresent: /^\s*\(/.test(line.slice(range.endColumn - 1)),
  };
}

function describe(entry: Entry): string {
  if (!entry.answer) return entry.description;
  return entry.description + '\n\n`' + entry.source + '` → `' + entry.answer + '`';
}

/**
 * Create a private registry for one editor. Dispose it after disposing the editor.
 * Read the selected cell’s dependencies on demand so that changing cells cannot
 * leak references between workbooks. No expression is evaluated for suggestions.
 */
export function createMathTSLanguages(dependencies: () => readonly string[]): LanguageRegistry {
  const languages = new LanguageRegistry();
  languages.register({ id: MATHTS_LANGUAGE, aliases: ['MathTS'] });
  languages.setLanguageConfiguration(MATHTS_LANGUAGE, {
    comments: { lineComment: '#', blockComment: ['/*', '*/'] },
    brackets: [
      ['(', ')'],
      ['[', ']'],
      ['{', '}'],
    ],
    wordPattern: identifier,
    autoClosingPairs: [
      { open: '(', close: ')' },
      { open: '[', close: ']' },
      { open: '{', close: '}' },
      { open: '"', close: '"', notIn: ['string', 'comment'] },
    ],
  });
  languages.setMonarchTokensProvider(MATHTS_LANGUAGE, {
    keywords: ['true', 'false', 'null', 'and', 'or', 'xor', 'not', 'mod', 'to', 'in'],
    constants: constants.map((entry) => entry.title),
    tokenizer: {
      root: [
        [/\s+/, ''],
        [/(?:#|\/\/).*$/, 'comment'],
        [/\/\*/, 'comment', '@block'],
        [/"(?:[^"\\]|\\.)*"?/, 'string'],
        [/(?<=[$_\p{L}\d)\]])'/u, 'operator'],
        [/'(?:[^'\\]|\\.)*'?/, 'string'],
        [/(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?/, 'number'],
        [/[$_\p{L}][$_\p{L}\d]*(?=\s*\()/u, 'function'],
        [/[√∛∜]/, 'function'],
        [
          identifier,
          { cases: { '@keywords': 'keyword', '@constants': 'constant', '@default': 'variable' } },
        ],
        [/[()[\]{},;:]/, 'delimiter'],
        [/[+\-*/%^!=<>?&|~'·⋅×÷−]/, 'operator'],
      ],
      block: [
        [/\*\//, 'comment', '@pop'],
        [/[^*]+/, 'comment'],
        [/\*/, 'comment'],
      ],
    },
  });

  // Completion and hover providers receive a model rather than a view. Cache
  // lexical state across requests, including inside multiline block comments.
  const tokens = new WeakMap<ITextModel, TokenizationController>();
  function inLiteral(model: ITextModel, position: Position, unitPrefix: string) {
    let controller = tokens.get(model);
    if (!controller) {
      controller = new TokenizationController(model, languages.getTokensProvider(MATHTS_LANGUAGE));
      tokens.set(model, controller);
      model.onWillDispose(() => controller?.dispose());
    }
    const token = controller
      .getLineTokens(position.lineNumber)
      .findLast(({ offset }) => offset < position.column);
    return (
      token?.type === 'comment' ||
      token?.type === 'string' ||
      (token?.type === 'number' && !unitPrefix)
    );
  }

  // External workbooks can carry IDs that cannot be inserted as bare symbols.
  const bindings = () =>
    new Set(dependencies().filter((id) => /^[A-Za-z_][A-Za-z_0-9]*$/.test(id)));
  languages.registerCompletionItemProvider(MATHTS_LANGUAGE, {
    provideCompletionItems(model, position) {
      const { range, argsPresent, unit, unitPrefix, converting, dimension } = symbolAt(
        model,
        position
      );
      if (inLiteral(model, position, unitPrefix)) return { suggestions: [] };
      const ids = bindings();
      const suggestions: CompletionItem[] = [];
      if (unit) {
        for (const [symbol, entry] of units) {
          if (
            ids.has(symbol) ||
            !symbol.startsWith(unitPrefix) ||
            (dimension && entry.dimension !== dimension)
          )
            continue;
          suggestions.push({
            label: symbol,
            kind: CompletionItemKind.Unit,
            detail: entry.label + ' · ' + entry.dimension,
            insertText: symbol,
            range,
          });
        }
        if (converting || unitPrefix) return { suggestions };
      }
      for (const id of ids) {
        suggestions.push({
          label: id,
          kind: CompletionItemKind.Variable,
          detail: 'Cell dependency',
          insertText: id,
          range,
          sortText: '0' + id,
        });
      }
      for (const [name, entry] of library) {
        if (ids.has(name)) continue;
        const callable = entry.title.includes('(');
        const snippet = callable && !argsPresent;
        suggestions.push({
          label: name,
          kind: callable ? CompletionItemKind.Function : CompletionItemKind.Constant,
          detail: entry.title,
          documentation: describe(entry),
          insertText: snippet ? name + '($0)' : name,
          insertTextRules: snippet
            ? CompletionItemInsertTextRule.InsertAsSnippet
            : CompletionItemInsertTextRule.None,
          range,
        });
      }
      return { suggestions };
    },
  });
  languages.registerHoverProvider(MATHTS_LANGUAGE, {
    provideHover(model, position) {
      const { name: id, range, unit, unitPrefix } = symbolAt(model, position);
      if (!id || inLiteral(model, position, unitPrefix)) return;
      if (bindings().has(id))
        return { range, contents: [{ value: '`' + id + '` · Cell dependency' }] };
      const measurement = unit && units.get(id);
      if (measurement)
        return {
          range,
          contents: [
            { value: '`' + id + '` · ' + measurement.label + ' · ' + measurement.dimension },
          ],
        };
      const entry = library.get(id);
      if (entry)
        return { range, contents: [{ value: '`' + entry.title + '`\n\n' + describe(entry) }] };
    },
  });
  return languages;
}
