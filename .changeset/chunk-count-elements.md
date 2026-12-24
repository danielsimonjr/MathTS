---
'@danielsimonjr/mathts-parallel': patch
---

Never plan more chunks than elements, and round a fractional `minChunkSize` up, so no chunk is empty and every index is an integer.
