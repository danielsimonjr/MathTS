import packed, { length } from './mathjs-docs-15.3.0.generated.js';

type PackedDocs = {
  fields: string[][];
  categories: string[];
  texts: string[];
  entries: [string, number | string, ...unknown[]][];
};

/** Expand the generator's literal and backward-reference tokens. */
function unpackBytes(): PackedDocs {
  const input = atob(packed);
  const bytes = new Uint8Array(length);
  let read = 0;
  let written = 0;
  while (read < input.length) {
    const control = input.charCodeAt(read++);
    for (let bit = 0; bit < 8 && read < input.length; bit++) {
      if (control & (1 << bit)) {
        const word = (input.charCodeAt(read++) << 8) | input.charCodeAt(read++);
        const distance = (word >>> 4) + 1;
        const end = written + (word & 15) + 3;
        while (written < end) {
          bytes[written] = bytes[written - distance];
          written++;
        }
      } else {
        bytes[written++] = input.charCodeAt(read++);
      }
    }
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as PackedDocs;
}

function unpackHelpDocs(): Record<string, unknown> {
  const data = unpackBytes();
  const unpackText = (value: unknown) => (typeof value === 'number' ? data.texts[value] : value);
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
