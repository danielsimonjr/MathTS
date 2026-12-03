import { expect, it } from 'vitest';
import { docsExamples, sweepDocs } from './sweep.js';

it('compares all seeded random examples, including BigNumber configuration', async () => {
  const { perName } = await docsExamples();
  const randomFunctions = new Set(['pickRandom', 'random', 'randomInt']);
  const selected = new Map([...perName].filter(([name]) => randomFunctions.has(name)));
  const { total, labels } = sweepDocs(selected);
  expect(total).toBe(33);
  expect([...labels]).toEqual([]);
}, 60_000);
