import { readFileSync } from 'node:fs';
// Verify seuclidean(V=[3,3,3]) claim before it ships.
const s = await import('@danielsimonjr/mathts-statistics');
console.log(s.seuclidean([1, 2, 3], [4, 5, 6], [3, 3, 3])); // expect 3
console.log(s.sqeuclidean([0, 1], [0, 1])); // 0
