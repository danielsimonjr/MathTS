import data from './mathjs-docs-15.3.0.generated.json' with { type: 'json' };

function unpackHelpDocs(): Record<string, unknown> {
  const docs: Record<string, unknown> = {};
  for (const [name, schema, ...values] of data.entries as [
    string,
    number | string,
    ...unknown[],
  ][]) {
    docs[name] =
      typeof schema === 'string'
        ? docs[schema]
        : Object.fromEntries(data.fields[schema].map((field, index) => [field, values[index]]));
  }
  return docs;
}

// Restore the original property order and shared references for aliases.
const docs = /* #__PURE__ */ unpackHelpDocs();
export default docs;
