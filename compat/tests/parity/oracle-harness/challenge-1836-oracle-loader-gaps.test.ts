/**
 * Challenge #1836: the canonical mocha loader must redirect every mathjs `src/`
 * module imported by the pinned oracle manifests. #1784 files import
 * `src/utils/is.js`, `src/utils/object.js`, and
 * `src/type/unit/physicalConstants.js` (real mathjs, not compat).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = join(dirname(fileURLToPath(import.meta.url)), '../../../scripts/oracle');

describe('challenge #1836 oracle loader covers all mathjs src imports', () => {
  it('redirects is.js, object.js, and physicalConstants.js used by unit1784 files', () => {
    const loader = readFileSync(join(scripts, 'mathjs-unit-oracle-loader.mjs'), 'utf8');
    expect(loader).toContain('/src/utils/is.js');
    expect(loader).toContain('/src/utils/object.js');
    expect(loader).toContain('/src/type/unit/physicalConstants.js');
  });
});
