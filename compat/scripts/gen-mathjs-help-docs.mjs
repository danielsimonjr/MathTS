// Pack the pinned MathJS embedded help catalog without repeating its field names.
// Run: node compat/scripts/gen-mathjs-help-docs.mjs [--check]
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runGenerator } from './generated-file.mjs';

const require = createRequire(import.meta.url);
const mathjsDirectory = dirname(require.resolve('mathjs/package.json'));
const output = fileURLToPath(new URL('../src/mathjs-docs-15.3.0.generated.ts', import.meta.url));

async function generate() {
  const { version } = require('mathjs/package.json');
  if (version !== '15.3.0') throw new Error(`Expected MathJS 15.3.0, found ${version}`);
  const source = pathToFileURL(
    resolve(mathjsDirectory, 'lib/esm/expression/embeddedDocs/embeddedDocs.js')
  );
  const { embeddedDocs } = await import(source.href);
  const fields = [];
  const categories = [];
  const schemas = new Map();
  const canonicalEntries = new Map();
  const entryIndexes = new Map(Object.keys(embeddedDocs).map((name, index) => [name, index]));
  const rows = Object.entries(embeddedDocs).map(([name, doc]) => {
    const alias = canonicalEntries.get(doc);
    if (alias !== undefined) return [name, alias];
    canonicalEntries.set(doc, name);
    const names = Object.keys(doc);
    const signature = JSON.stringify(names);
    let schema = schemas.get(signature);
    if (schema === undefined) {
      schema = fields.length;
      schemas.set(signature, schema);
      fields.push(names);
    }
    if (Object.hasOwn(doc, 'name') && doc.name !== name) {
      throw new Error(`Help entry ${name} has a different name: ${doc.name}`);
    }
    const values = names
      .filter((field) => field !== 'name')
      .map((field) => {
        const value = doc[field];
        if (field === 'seealso') {
          return value.map((name) => {
            if (!entryIndexes.has(name)) throw new Error(`Unknown related help entry: ${name}`);
            return entryIndexes.get(name);
          });
        }
        if (field !== 'category') return value;
        const index = categories.indexOf(value);
        return index === -1 ? categories.push(value) - 1 : index;
      });
    return [name, schema, ...values];
  });
  const occurrences = new Map();
  for (const [, schema, ...values] of rows) {
    if (typeof schema === 'string') continue;
    for (const value of values.flat()) {
      if (typeof value === 'string') occurrences.set(value, (occurrences.get(value) ?? 0) + 1);
    }
  }
  const texts = [];
  const indexes = new Map();
  for (const [value, count] of occurrences) {
    const bytes = Buffer.byteLength(JSON.stringify(value));
    if ((bytes - String(texts.length).length) * count <= bytes + 1) continue;
    indexes.set(value, texts.push(value) - 1);
  }
  const encodeText = (value) => indexes.get(value) ?? value;
  const entries = rows.map(([name, schema, ...values]) => [
    name,
    schema,
    ...values.map((value) => (Array.isArray(value) ? value.map(encodeText) : encodeText(value))),
  ]);
  // A token starts with '@'. Use one printable character for the most frequent words and two
  // for the rest. Reserve '@@' for a literal '@'.
  const wordCodes =
    '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' + "!#$%&'()*+,-./:;<=>?[]_{|}";
  const wordPrefixes = '^~';
  const wordCounts = new Map();
  for (const value of [...texts, ...entries.flatMap((row) => row.slice(2).flat())]) {
    if (typeof value !== 'string') continue;
    for (const word of value.match(/[A-Za-z]{4,}/g) ?? []) {
      wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
    }
  }
  const selectWords = (tokenBytes, count) =>
    Array.from(wordCounts, ([word, occurrences]) => ({
      word,
      saved: occurrences * (word.length - tokenBytes) - word.length - 3,
    }))
      .filter(({ saved }) => saved > 0)
      .sort((a, b) => b.saved - a.saved)
      .slice(0, count)
      .map(({ word }) => word);
  const frequent = selectWords(2, wordCodes.length);
  for (const word of frequent) wordCounts.delete(word);
  const words = [...frequent, ...selectWords(3, wordCodes.length * wordPrefixes.length)];
  const tokens = new Map(
    words.map((word, index) => {
      const group = Math.floor(index / wordCodes.length);
      const prefix = group ? wordPrefixes[group - 1] : '';
      return [word, '@' + prefix + wordCodes[index % wordCodes.length]];
    })
  );
  const packWords = (value) =>
    typeof value === 'string'
      ? value.replace(/@|[A-Za-z]{4,}/g, (word) =>
          word === '@' ? '@@' : (tokens.get(word) ?? word)
        )
      : value;
  const packedEntries = entries.map(([name, schema, ...values]) => [
    name,
    schema,
    ...values.map((value) => (Array.isArray(value) ? value.map(packWords) : packWords(value))),
  ]);
  // Keep JSON quotes as-is inside a raw template. Escape its two delimiter sequences in JSON.
  const packed = JSON.stringify({
    fields,
    categories,
    texts: texts.map(packWords),
    wordCodes,
    wordPrefixes,
    words,
    entries: packedEntries,
  })
    .replaceAll('`', '\\u0060')
    .replaceAll('${', '\\u0024{');
  return `const data = /* #__PURE__ */ (() => JSON.parse(String.raw\`${packed}\`))() as {\n  fields: string[][];\n  categories: string[];\n  texts: string[];\n  wordCodes: string;\n  wordPrefixes: string;\n  words: string[];\n  entries: [string, number | string, ...unknown[]][];\n};\n\nexport default data;\n`;
}

await runGenerator(output, generate, 'gen-mathjs-help-docs.mjs');
