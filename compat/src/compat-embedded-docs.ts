import data from './mathjs-docs-15.3.0.generated.js';

function unpackText(value: unknown): unknown {
  const text = typeof value === 'number' ? data.texts[value] : value;
  return typeof text === 'string'
    ? text.replace(/@([@\da-zA-Z])/g, (_token, code: string) =>
        code === '@' ? '@' : data.words[data.wordCodes.indexOf(code)]
      )
    : text;
}

function unpackHelpDocs(): Record<string, unknown> {
  const docs: Record<string, unknown> = {};
  for (const [name, schema, ...values] of data.entries) {
    let index = 0;
    docs[name] =
      typeof schema === 'string'
        ? docs[schema]
        : Object.fromEntries(
            data.fields[schema].map((field) => {
              const value = field === 'name' ? name : values[index++];
              if (field === 'seealso') {
                return [field, (value as number[]).map((entry) => data.entries[entry][0])];
              }
              if (field === 'category') return [field, data.categories[value as number]];
              return [field, Array.isArray(value) ? value.map(unpackText) : unpackText(value)];
            })
          );
  }
  return docs;
}

// Restore the original property order and shared references for aliases.
const docs = /* #__PURE__ */ unpackHelpDocs();
export default docs;
