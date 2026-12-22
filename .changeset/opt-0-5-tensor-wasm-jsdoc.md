---
'@danielsimonjr/mathts-tensor': patch
---

Update JSDoc on `tensorEigWasm` and `tensorSvdWasm` (emitted into `.d.ts`) to accurately describe them as async JS compatibility shims delegating to pure-JS `eig` / `svd` after removal of the slower AssemblyScript eig/svd kernels (#1803 Wave 0.5).
