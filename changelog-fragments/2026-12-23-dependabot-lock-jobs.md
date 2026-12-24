### Changed

- **Dependabot bun.lock workflow:** the install and the lockfile push run in separate jobs. The install job has a read-only token and keeps no checkout credential. The commit job pushes `bun.lock` and runs no install.
