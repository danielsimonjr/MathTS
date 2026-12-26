#!/usr/bin/env bash
set -euo pipefail
[[ $(uname -sm) == 'Linux x86_64' ]]
[[ $(cat lean/lake/lean-toolchain) == 'leanprover/lean4:v4.37.1' ]]
archive=lean-4.37.1-linux.tar.zst
digest=dd354d8f12414de3ca9c53290c70c38f4272bd6d6c9b659da24fd3438873bea1
cd "$RUNNER_TEMP"
if [[ ! -f "$archive" ]]; then
  curl --fail --location --retry 3 "https://github.com/leanprover/lean4/releases/download/v4.37.1/$archive" -o "$archive"
fi
echo "$digest  $archive" | sha256sum --check
tar --zstd -xf "$archive"
echo "LEAN_SYSROOT=$RUNNER_TEMP/lean-4.37.1-linux" >> "$GITHUB_ENV"
echo "$RUNNER_TEMP/lean-4.37.1-linux/bin" >> "$GITHUB_PATH"
