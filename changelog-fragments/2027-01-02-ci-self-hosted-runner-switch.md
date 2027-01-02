### Changed

- **CI can run on self-hosted runners:** the repository variables `CI_RUNNER` and `CI_GATE_RUNNER` select the runner of most `ci.yml` jobs. Without a variable, and for a pull request from a fork, a job runs on `ubuntu-latest`.
