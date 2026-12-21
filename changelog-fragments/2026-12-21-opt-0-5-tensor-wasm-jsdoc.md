### Documented

- **Honest JSDoc on `tensorEigWasm` and `tensorSvdWasm` (#1803 Wave 0.5):** updated the JSDoc comments in `tensor/src/operations/eig.ts` and `tensor/src/operations/svd.ts` to clarify that the AssemblyScript WASM eig/svd kernels were removed (measured slower than JS) and that `eigWasm` / `svdWasm` are async JS shims delegating to the pure-JS `eig` / `svd` implementations, kept async for API compatibility with the same results as `tensorEig` / `tensorSvd`.
