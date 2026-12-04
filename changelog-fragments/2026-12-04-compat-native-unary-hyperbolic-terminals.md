### Changed

- Unary BigNumber trigonometric functions now construct NaN results directly. Hyperbolic sine, cosine, tangent and inverse sine use native MathTS kernels at signed zero and infinity, preserving MathJS result ownership (#2416, #1855).
