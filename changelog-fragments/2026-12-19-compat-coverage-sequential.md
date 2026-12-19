### Fixed

- Run compat coverage batches sequentially (concurrency 1 across 24 batches) so peak RSS stays within 16 GB GitHub Actions runners instead of triggering exit 143 OOM kills.
