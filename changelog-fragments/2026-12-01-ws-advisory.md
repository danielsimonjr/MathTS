### Security

- **`ws` 8.22.0 → 8.23.0 in `bun.lock`** (GHSA-37g9-w4hg-h9qr, high: memory exhaustion through
  automatic pong responses). `ws` is a development dependency of `@vitest/browser`. No
  published package depends on it.
