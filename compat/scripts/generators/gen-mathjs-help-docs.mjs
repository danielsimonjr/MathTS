// Pack the pinned MathJS embedded help catalog without repeating its field names.
// Run: node compat/scripts/generators/gen-mathjs-help-docs.mjs [--check]
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runGenerator } from './generated-file.mjs';

const require = createRequire(import.meta.url);
const mathjsDirectory = dirname(require.resolve('mathjs/package.json'));
const output = fileURLToPath(
  new URL('../../src/help/mathjs-docs-15.3.0.generated.ts', import.meta.url)
);

// Eight tokens share a control byte. A set bit encodes a 12-bit backward distance
// and a four-bit match length in two bytes. A clear bit encodes a literal byte.
function packBytes(bytes) {
  const output = [];
  const latest = new Map();
  const previous = new Int32Array(bytes.length).fill(-1);
  const keyAt = (index) => (bytes[index] << 16) | (bytes[index + 1] << 8) | bytes[index + 2];
  let offset = 0;

  while (offset < bytes.length) {
    const controlIndex = output.length;
    output.push(0);
    for (let bit = 0; bit < 8 && offset < bytes.length; bit++) {
      const maximum = Math.min(18, bytes.length - offset);
      let length = 2;
      let distance = 0;
      for (
        let candidate = latest.get(keyAt(offset));
        maximum >= 3 && candidate !== undefined && candidate >= Math.max(0, offset - 4096);
        candidate = previous[candidate]
      ) {
        let matched = 3;
        while (matched < maximum && bytes[candidate + matched] === bytes[offset + matched]) {
          matched++;
        }
        if (matched <= length) continue;
        length = matched;
        distance = offset - candidate;
        if (matched === maximum) break;
      }
      if (distance) {
        output[controlIndex] |= 1 << bit;
        const word = ((distance - 1) << 4) | (length - 3);
        output.push(word >>> 8, word & 255);
      } else {
        output.push(bytes[offset]);
        length = 1;
      }
      for (let end = offset + length; offset < end; offset++) {
        const key = keyAt(offset);
        previous[offset] = latest.get(key) ?? -1;
        latest.set(key, offset);
      }
    }
  }
  return Buffer.from(output).toString('base64');
}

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
  const bytes = Buffer.from(JSON.stringify({ fields, categories, texts, entries }));
  return `export const length = ${bytes.length};\nexport default '${packBytes(bytes)}';\n`;
}

await runGenerator(output, generate, 'gen-mathjs-help-docs.mjs');
