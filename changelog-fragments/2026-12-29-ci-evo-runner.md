### Changed

- Most Linux CI jobs use the runner selected by `CI_RUNNER` and fall back to GitHub-hosted runners. Fork pull requests always use GitHub-hosted runners. The full Node and coverage jobs that measure workbook deadlines use dedicated GitHub-hosted runners. Browser tests load one page at a time. Release and publish workflows are unchanged.
- The full unit oracle builds the internal typed-function export before testing the core package on Bun and Node.
- Self-hosted Node jobs limit Vitest to two workers per job. Each job still runs every selected test.
- The unit constructor isolation test uses file URLs for fresh Node processes on Windows.
