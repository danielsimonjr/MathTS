import { expect, it } from 'vitest';
import { ALL_GAPS } from '../parity/known-gaps/index.js';
import { docsExamples, sweepDocs } from '../parity/oracle-harness/sweep.js';

export function testEmbeddedDocs(config: Record<string, unknown>): void {
  const tag = JSON.stringify(config);
  it(`every embedded-docs example matches the oracle or a recorded gap for ${tag}`, async () => {
    const { perName, total } = await docsExamples();
    expect(total).toBeGreaterThan(900);
    const { labels } = sweepDocs(perName, [config]);
    const unrecorded = [...labels].filter((label) => !ALL_GAPS.has(label));
    expect(unrecorded, 'doc example divergences not recorded in known-gaps/').toEqual([]);
    const stale = [...ALL_GAPS].filter(
      (label) => label.startsWith(tag + ' ') && !labels.has(label)
    );
    expect(stale, 'known-gaps/ lists doc labels that now match the oracle').toEqual([]);
  }, 600_000);
}
