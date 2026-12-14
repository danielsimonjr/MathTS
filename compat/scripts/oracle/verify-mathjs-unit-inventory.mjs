import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Verify that each upstream file is covered by a manifest or has an explicit reason. */
export function verifyMathjsUnitInventory(mathjsRoot, manifests, inapplicable) {
  const files = new Set(
    readdirSync(join(mathjsRoot, 'test/unit-tests'), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.test.js'))
      .map((entry) => relative(mathjsRoot, join(entry.parentPath, entry.name)).split(sep).join('/'))
  );
  const covered = new Set(manifests.flatMap(({ files: paths }) => paths));
  const excluded = Object.keys(inapplicable);
  const problems = [
    ...[...files]
      .filter((file) => !covered.has(file) && !Object.hasOwn(inapplicable, file))
      .map((file) => `Unclassified upstream file: ${file}`),
    ...[...covered, ...excluded]
      .filter((file) => !files.has(file))
      .map((file) => `Missing upstream file: ${file}`),
    ...excluded
      .filter((file) => covered.has(file))
      .map((file) => `Covered file also listed as inapplicable: ${file}`),
    ...excluded
      .filter((file) => typeof inapplicable[file] !== 'string' || !inapplicable[file].trim())
      .map((file) => `Inapplicable file has no reason: ${file}`),
  ];
  if (problems.length > 0) throw new Error(problems.join('\n'));
  return { files: files.size, covered: covered.size, inapplicable: excluded.length };
}
