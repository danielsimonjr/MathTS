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
  const entries = Object.entries(embeddedDocs).map(([name, doc]) => {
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
  // Keep JSON quotes as-is inside a raw template. Escape its two delimiter sequences in JSON.
  const packed = JSON.stringify({ fields, categories, entries })
    .replaceAll('`', '\\u0060')
    .replaceAll('${', '\\u0024{');
  return `const data = /* #__PURE__ */ JSON.parse(/* #__PURE__ */ String.raw\`${packed}\`) as {\n  fields: string[][];\n  categories: string[];\n  entries: [string, number | string, ...unknown[]][];\n};\n\nexport default data;\n`;
}

await runGenerator(output, generate, 'gen-mathjs-help-docs.mjs');
