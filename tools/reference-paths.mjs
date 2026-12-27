/**
 * Both reference generators share docs/reference/exports. Paths below are
 * relative to that directory, with forward slashes. The API index places
 * details directly under the package or in a package-prefixed range bucket.
 * Function pages always have a category, optionally followed by a range.
 */
export function isExportDetailPath(rel) {
  const parts = rel.split('/');
  return (
    rel.endsWith('.md') &&
    (parts.length === 2 || (parts.length === 3 && parts[1].startsWith(parts[0] + '-')))
  );
}

/** Category indexes and their function pages belong to docs:functions. */
export function isFunctionPagePath(rel) {
  return rel.endsWith('.md') && !isExportDetailPath(rel);
}

/** Map the source category to its package/category directory in the reference. */
export function referencePairPath(pair) {
  return pair === 'statistics/distribution-api' ? 'statistics/distribution' : pair;
}

/** Recover the source category when looking up a page in the inventory. */
export function inventoryPairPath(pair) {
  return pair === 'statistics/distribution' ? 'statistics/distribution-api' : pair;
}
