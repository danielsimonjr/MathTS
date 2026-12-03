import data from './mathjs-docs-15.3.0.generated.json' with { type: 'json' };

// The uppercase constants share the same help entries as their lowercase names.
// Placeholders keep aliases in their original enumeration order.
const docs: Record<string, unknown> = /* #__PURE__ */ Object.assign(data, {
  E: data.e,
  PI: data.pi,
});

export default docs;
