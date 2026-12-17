import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dirname, '../../../..');

describe('Challenger #2682 slice 3 (PR #2701) findings', () => {
  it('F1: internalFactories.factory_* usages in updated tests must not use forbidden casts', () => {
    const files = [
      'functions/tests/arithmetic/powers-roots/complex-pow-1086.test.ts',
      'functions/tests/arithmetic/powers-roots/hypot-nan-1259.test.ts',
      'functions/tests/arithmetic/rounding/round-ties-996.test.ts',
    ];
    const forbidden = /internalFactories\.factory_\w+\s+as\s+unknown\s+as/;
    const hits: string[] = [];
    for (const rel of files) {
      const content = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      for (const [idx, line] of content.split(/\r?\n/).entries()) {
        if (forbidden.test(line)) {
          hits.push(`${rel}:${idx + 1}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });

  it('F2: stale factory_ handling is removed from native-chain.ts and generate-functions-reference.mjs', () => {
    const nativeChain = readFileSync(
      resolve(REPO_ROOT, 'functions/src/support/native-chain.ts'),
      'utf8'
    );
    const genRef = readFileSync(
      resolve(REPO_ROOT, 'tools/generate-functions-reference.mjs'),
      'utf8'
    );
    expect(nativeChain).not.toContain("startsWith('factory_')");
    expect(genRef).not.toContain("startsWith('factory_')");
  });
});
