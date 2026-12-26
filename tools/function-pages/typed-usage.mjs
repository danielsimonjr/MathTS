/**
 * The factory substrate uses the same TypedFunction interface for the builder
 * and its products. When the only declarations are the builder and a catch-all,
 * show the argument lists registered by the built function. These are dispatch
 * patterns, so we retain the library's type names and leave return types out.
 *
 * @param {object} record - Function inventory record.
 * @param {object} exports - Exports of the built functions package.
 * @returns {string[] | null} Registered argument lists, or null for ordinary declarations.
 */
export function registeredArguments(record, exports) {
  const signatures = record?.signatures;
  if (
    !record?.surfaces?.functionsExport ||
    signatures?.length !== 2 ||
    !signatures[0].startsWith('(name: string, signatures:') ||
    signatures[1] !== '(...args: unknown[]): unknown'
  )
    return null;
  const entries = Object.keys(exports[record.name]?.signatures ?? {});
  if (!entries.length) throw new Error('Missing typed dispatch signatures for ' + record.name);
  return entries.map(
    (types) =>
      '(' +
      types
        .split(',')
        .map((type) => type.trim())
        .join(', ') +
      ')'
  );
}
