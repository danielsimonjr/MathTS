### Changed

- **Shared number kernels (#2757)** now live in `core/src/kernels/number/`. Functions and worker kernels use the same implementation through core’s internal entry point.
- **Repository layout checks (#2757)** now flag new duplicate directory names, unlisted paths, stale exceptions and the return of the removed plain directory.
