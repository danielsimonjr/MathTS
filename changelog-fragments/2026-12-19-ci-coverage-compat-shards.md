### Fixed

- Run each of the 3 compat coverage batches on its own CI runner, beside the coverage of the other packages, and merge the shard reports and logs in the Coverage job, so Coverage finishes well inside its 30-minute hang guard with one coverage batch per runner.
- Restore the 3 compat coverage batches used before #2858 and #2861: the 24-batch split listed about 1,200 comment, blank and type lines as uncovered, which lowered compat line coverage on `main` from 95.31% to 91.88%, below its 95% floor.
