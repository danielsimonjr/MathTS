import data from './mathjs-docs-15.3.0.generated.json' with { type: 'json' };

function unpackHelpDocs(): Record<string, unknown> {
  const docs: Record<string, unknown> = {};
  for (const [name, schema, ...values] of data.entries as [
    string,
    number | string,
    ...unknown[],
  ][]) {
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
              return [field, field === 'category' ? data.categories[value as number] : value];
            })
          );
  }
  return docs;
}

// Restore the original property order and shared references for aliases.
const docs = /* #__PURE__ */ unpackHelpDocs();
export default docs;
