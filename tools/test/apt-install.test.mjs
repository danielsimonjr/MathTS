import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SCRIPT = new URL('../ci/apt-install.sh', import.meta.url).pathname;

function makeRoot(name) {
  const root = join(tmpdir(), `apt-install-${name}-${process.pid}-${Date.now()}`);
  const etc = join(root, 'etc', 'apt', 'sources.list.d');
  const bin = join(root, 'bin');
  mkdirSync(etc, { recursive: true });
  mkdirSync(bin, { recursive: true });
  const calls = join(root, 'calls.txt');
  writeFileSync(calls, '');
  const stub = `#!/usr/bin/env bash
set -euo pipefail
printf '%s\\n' "$*" >> ${JSON.stringify(calls)}
etc=${JSON.stringify(join(root, 'etc', 'apt'))}
mode=$(cat ${JSON.stringify(join(root, 'mode'))})
blob=""
if [[ -f $etc/apt-mirrors.txt ]]; then blob+=$(cat "$etc/apt-mirrors.txt"); fi
if [[ -f $etc/sources.list ]]; then blob+=$(cat "$etc/sources.list"); fi
shopt -s nullglob
for f in "$etc"/sources.list.d/*; do
  [[ $f == *.mathts-ci-bak ]] && continue
  blob+=$(cat "$f")
done
if [[ $mode == hard ]]; then
  echo "E: Unable to locate package missing-pkg" >&2
  exit 100
fi
if [[ $mode == ok ]]; then
  echo "Hit:1 http://azure.archive.ubuntu.com/ubuntu noble InRelease" >&2
  exit 0
fi
if [[ $mode == always-dns ]]; then
  echo "E: Failed to fetch https://archive.ubuntu.com/ubuntu noble/InRelease Temporary failure resolving 'archive.ubuntu.com'" >&2
  exit 100
fi
if [[ $mode == thirdparty && $blob == *packages.microsoft.com* ]]; then
  echo "Hit:1 https://archive.ubuntu.com/ubuntu noble InRelease"
  echo "Hit:2 https://dl.google.com/linux/chrome/deb stable InRelease"
  echo "Err:3 https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease"
  echo "  403  Forbidden [IP: 13.107.246.40 443]"
  echo "E: Failed to fetch https://packages.microsoft.com/ubuntu/24.04/prod/dists/noble/InRelease  403  Forbidden [IP: 13.107.246.40 443]" >&2
  echo "E: The repository 'https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease' is no longer signed." >&2
  exit 100
fi
if [[ $mode == ubuntu403 ]]; then
  echo "Hit:1 https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease"
  echo "Err:2 https://security.ubuntu.com/ubuntu noble-security InRelease"
  echo "  403  Forbidden [IP: 91.189.91.81 443]"
  echo "E: Failed to fetch https://security.ubuntu.com/ubuntu/dists/noble-security/InRelease  403  Forbidden [IP: 91.189.91.81 443]" >&2
  exit 100
fi
if [[ $mode == hit-then-missing ]]; then
  echo "Hit:1 https://packages.microsoft.com/ubuntu/24.04/prod noble InRelease"
  echo "E: Unable to locate package missing-pkg" >&2
  exit 100
fi
if [[ $blob == *azure.archive.ubuntu.com* || $blob == *no-such.example.invalid* ]]; then
  echo "E: Failed to fetch mirror+file:/etc/apt/apt-mirrors.txt Temporary failure resolving 'azure.archive.ubuntu.com'" >&2
  exit 100
fi
echo "Hit:1 https://archive.ubuntu.com/ubuntu noble InRelease" >&2
exit 0
`;
  const stubPath = join(bin, 'apt-get');
  writeFileSync(stubPath, stub);
  chmodSync(stubPath, 0o755);
  const statusPath = join(bin, 'dpkg-query');
  writeFileSync(
    statusPath,
    `#!/usr/bin/env bash
status_file=${JSON.stringify(join(root, 'dpkg-status'))}
[[ -f $status_file ]] || exit 1
grep -Fxq -- "\${!#}" "$status_file" && printf 'installed\\n'
`
  );
  chmodSync(statusPath, 0o755);
  return { root, etc: join(root, 'etc', 'apt'), bin, calls };
}

function run(root, args) {
  return spawnSync('bash', [SCRIPT, ...args], {
    env: {
      ...process.env,
      PATH: `${root.bin}:${process.env.PATH}`,
      MATHTS_APT_ETC: root.etc,
      MATHTS_APT_RETRY_SLEEP: '0',
    },
    encoding: 'utf8',
  });
}

function calls(root) {
  return readFileSync(root.calls, 'utf8').split('\n').filter(Boolean);
}

test('mirror+file list falls back when the azure mirror does not fetch', () => {
  const root = makeRoot('mirrors');
  writeFileSync(join(root.root, 'mode'), 'dns');
  writeFileSync(
    join(root.etc, 'apt-mirrors.txt'),
    'https://azure.archive.ubuntu.com/ubuntu/\tpriority:1\nhttps://archive.ubuntu.com/ubuntu/\tpriority:2\n'
  );
  writeFileSync(
    join(root.etc, 'sources.list.d', 'ubuntu.sources'),
    'Types: deb\nURIs: mirror+file:/etc/apt/apt-mirrors.txt\nSuites: noble noble-updates\nComponents: main universe\n'
  );
  const result = run(root, ['install', 'mesa-vulkan-drivers']);
  assert.equal(result.status, 0, result.stderr);
  const mirrors = readFileSync(join(root.etc, 'apt-mirrors.txt'), 'utf8');
  assert.equal(mirrors.includes('azure.archive.ubuntu.com'), false);
  assert.match(mirrors, /archive\.ubuntu\.com\/ubuntu/);
  assert.match(mirrors, /security\.ubuntu\.com\/ubuntu/);
  const sources = readFileSync(join(root.etc, 'sources.list.d', 'ubuntu.sources'), 'utf8');
  assert.match(sources, /mirror\+file:\/etc\/apt\/apt-mirrors\.txt/);
  assert.equal(calls(root).length, 3);
});

test('deb822 azure URIs are rewritten to the official archives', () => {
  const root = makeRoot('deb822');
  writeFileSync(join(root.root, 'mode'), 'dns');
  writeFileSync(
    join(root.etc, 'sources.list.d', 'ubuntu.sources'),
    [
      'Types: deb',
      'URIs: http://azure.archive.ubuntu.com/ubuntu/',
      'Suites: noble noble-updates',
      'Components: main',
      '',
      'Types: deb',
      'URIs: http://azure.archive.ubuntu.com/ubuntu/',
      'Suites: noble-security',
      'Components: main',
      '',
    ].join('\n')
  );
  const result = run(root, ['update']);
  assert.equal(result.status, 0, result.stderr);
  const sources = readFileSync(join(root.etc, 'sources.list.d', 'ubuntu.sources'), 'utf8');
  assert.equal(sources.includes('azure.archive.ubuntu.com'), false);
  const stanzas = sources.split(/\n\n/);
  const archiveStanza = stanzas.find((stanza) => stanza.includes('noble-updates'));
  const securityStanza = stanzas.find((stanza) => stanza.includes('noble-security'));
  assert.match(archiveStanza, /URIs: https:\/\/archive\.ubuntu\.com\/ubuntu\//);
  assert.match(securityStanza, /URIs: https:\/\/security\.ubuntu\.com\/ubuntu\//);
});

test('legacy one-line sources fall back the same way', () => {
  const root = makeRoot('oneline');
  writeFileSync(join(root.root, 'mode'), 'dns');
  writeFileSync(
    join(root.etc, 'sources.list'),
    [
      'deb http://azure.archive.ubuntu.com/ubuntu noble main',
      'deb http://azure.archive.ubuntu.com/ubuntu noble-security main',
      '',
    ].join('\n')
  );
  const result = run(root, ['update']);
  assert.equal(result.status, 0, result.stderr);
  const sources = readFileSync(join(root.etc, 'sources.list'), 'utf8');
  assert.equal(sources.includes('azure.archive.ubuntu.com'), false);
  assert.match(sources, /deb https:\/\/archive\.ubuntu\.com\/ubuntu\/ noble main/);
  assert.match(sources, /deb https:\/\/security\.ubuntu\.com\/ubuntu\/ noble-security main/);
});

test('DNS failure for the azure mirror switches sources before apt-get', () => {
  const root = makeRoot('dns-preflight');
  writeFileSync(join(root.root, 'mode'), 'dns');
  writeFileSync(
    join(root.etc, 'apt-mirrors.txt'),
    'https://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n'
  );
  writeFileSync(
    join(root.bin, 'getent'),
    `#!/usr/bin/env bash
if [[ "$*" == *azure.archive.ubuntu.com* ]]; then
  exit 1
fi
if [[ "$*" == *archive.ubuntu.com* && "$*" != *us.archive.ubuntu.com* ]]; then
  exit 0
fi
exit 1
`
  );
  chmodSync(join(root.bin, 'getent'), 0o755);
  const result = run(root, ['install', 'mesa-vulkan-drivers']);
  assert.equal(result.status, 0, result.stderr);
  const mirrors = readFileSync(join(root.etc, 'apt-mirrors.txt'), 'utf8');
  assert.equal(mirrors.includes('azure.archive.ubuntu.com'), false);
  assert.match(result.stderr, /does not resolve/);
  assert.equal(calls(root).length, 2);
});

test('a successful apt run that names azure in Hit lines is not a failure', () => {
  const root = makeRoot('hit');
  writeFileSync(join(root.root, 'mode'), 'ok');
  writeFileSync(
    join(root.etc, 'apt-mirrors.txt'),
    'https://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n'
  );
  const result = run(root, ['install', 'libegl1']);
  assert.equal(result.status, 0, result.stderr);
  const mirrors = readFileSync(join(root.etc, 'apt-mirrors.txt'), 'utf8');
  assert.match(mirrors, /azure\.archive\.ubuntu\.com/);
  assert.equal(calls(root).length, 2);
});

test('a missing package fails once and keeps apt exit 100', () => {
  const root = makeRoot('hard');
  writeFileSync(join(root.root, 'mode'), 'hard');
  writeFileSync(
    join(root.etc, 'apt-mirrors.txt'),
    'https://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n'
  );
  const result = run(root, ['install', 'missing-pkg']);
  assert.equal(result.status, 100, result.stderr);
  assert.equal(calls(root).length, 1);
});

test('a mirror that still fails after the official archives exits 100', () => {
  const root = makeRoot('still');
  writeFileSync(join(root.root, 'mode'), 'always-dns');
  writeFileSync(
    join(root.etc, 'apt-mirrors.txt'),
    'https://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n'
  );
  const result = run(root, ['update']);
  assert.equal(result.status, 100, result.stderr);
  assert.equal(calls(root).length, 3);
});

test('install with no packages is a hard error', () => {
  const root = makeRoot('empty');
  writeFileSync(join(root.root, 'mode'), 'ok');
  const result = run(root, ['install']);
  assert.equal(result.status, 2, result.stderr);
  assert.equal(calls(root).length, 0);
});

test('already-installed packages skip both apt update and install', () => {
  const root = makeRoot('installed');
  writeFileSync(join(root.root, 'mode'), 'hard');
  writeFileSync(join(root.root, 'dpkg-status'), 'libegl1\nmesa-vulkan-drivers\n');
  const result = run(root, ['install', 'libegl1', 'mesa-vulkan-drivers']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /already installed/);
  assert.deepEqual(calls(root), []);
});

test('a missing or version-pinned package still uses apt', () => {
  const root = makeRoot('partial');
  writeFileSync(join(root.root, 'mode'), 'ok');
  writeFileSync(join(root.root, 'dpkg-status'), 'libegl1\nlibegl1=1.7.0\n');
  const partial = run(root, ['install', 'libegl1', 'mesa-vulkan-drivers']);
  assert.equal(partial.status, 0, partial.stderr);
  const pinned = run(root, ['install', 'libegl1=1.7.0']);
  assert.equal(pinned.status, 0, pinned.stderr);
  assert.deepEqual(
    calls(root).map((call) => call.replace(/^.*? (update|install) /, '$1 ')),
    [
      'update -y',
      'install -y --no-install-recommends libegl1 mesa-vulkan-drivers',
      'update -y',
      'install -y --no-install-recommends libegl1=1.7.0',
    ]
  );
});

const MICROSOFT_DEB822 =
  'Types: deb\nURIs: https://packages.microsoft.com/ubuntu/24.04/prod\nSuites: noble\nComponents: main\nSigned-By: /usr/share/keyrings/microsoft-prod.gpg\n';
const UBUNTU_DEB822 =
  'Types: deb\nURIs: https://archive.ubuntu.com/ubuntu/\nSuites: noble noble-updates\nComponents: main universe\n\nTypes: deb\nURIs: https://security.ubuntu.com/ubuntu/\nSuites: noble-security\nComponents: main universe\n';
const CHROME_LIST = 'deb [arch=amd64] https://dl.google.com/linux/chrome/deb/ stable main\n';

test('a third-party deb822 source that returns 403 is moved aside and apt retries', () => {
  const root = makeRoot('thirdparty-deb822');
  writeFileSync(join(root.root, 'mode'), 'thirdparty');
  const d = join(root.etc, 'sources.list.d');
  writeFileSync(join(d, 'microsoft-prod.sources'), MICROSOFT_DEB822);
  writeFileSync(join(d, 'ubuntu.sources'), UBUNTU_DEB822);
  writeFileSync(join(d, 'google-chrome.list'), CHROME_LIST);
  const result = run(root, ['install', 'mesa-vulkan-drivers']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(d, 'microsoft-prod.sources')), false);
  assert.equal(
    readFileSync(join(d, 'microsoft-prod.sources.mathts-ci-bak'), 'utf8'),
    MICROSOFT_DEB822
  );
  assert.equal(readFileSync(join(d, 'ubuntu.sources'), 'utf8'), UBUNTU_DEB822);
  assert.equal(readFileSync(join(d, 'google-chrome.list'), 'utf8'), CHROME_LIST);
  assert.match(
    result.stderr,
    /disabled third-party apt source .*microsoft-prod\.sources.*packages\.microsoft\.com failed/
  );
  assert.deepEqual(
    calls(root).map((line) => line.split(' ').at(-1)),
    ['-y', '-y', 'mesa-vulkan-drivers']
  );
});

test('a third-party one-line .list source that fails is moved aside', () => {
  const root = makeRoot('thirdparty-list');
  writeFileSync(join(root.root, 'mode'), 'thirdparty');
  const d = join(root.etc, 'sources.list.d');
  const list = 'deb [arch=amd64] https://packages.microsoft.com/ubuntu/24.04/prod noble main\n';
  writeFileSync(join(d, 'microsoft-prod.list'), list);
  writeFileSync(join(d, 'ubuntu.sources'), UBUNTU_DEB822);
  const result = run(root, ['update']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(d, 'microsoft-prod.list')), false);
  assert.equal(readFileSync(join(d, 'microsoft-prod.list.mathts-ci-bak'), 'utf8'), list);
  assert.equal(calls(root).length, 2);
});

test('a failing Ubuntu host never disables an Ubuntu source', () => {
  const root = makeRoot('ubuntu403');
  writeFileSync(join(root.root, 'mode'), 'ubuntu403');
  const d = join(root.etc, 'sources.list.d');
  writeFileSync(join(d, 'ubuntu.sources'), UBUNTU_DEB822);
  writeFileSync(join(d, 'microsoft-prod.sources'), MICROSOFT_DEB822);
  const result = run(root, ['update']);
  assert.equal(result.status, 100);
  assert.equal(readFileSync(join(d, 'ubuntu.sources'), 'utf8'), UBUNTU_DEB822);
  assert.equal(readFileSync(join(d, 'microsoft-prod.sources'), 'utf8'), MICROSOFT_DEB822);
  assert.equal(existsSync(join(d, 'ubuntu.sources.mathts-ci-bak')), false);
  assert.equal(existsSync(join(d, 'microsoft-prod.sources.mathts-ci-bak')), false);
  assert.doesNotMatch(result.stderr, /disabled third-party/);
});

test('a file that also lists an Ubuntu source is not disabled', () => {
  const root = makeRoot('thirdparty-mixed');
  writeFileSync(join(root.root, 'mode'), 'thirdparty');
  const d = join(root.etc, 'sources.list.d');
  const mixed =
    'deb https://archive.ubuntu.com/ubuntu noble main\ndeb https://packages.microsoft.com/ubuntu/24.04/prod noble main\n';
  writeFileSync(join(d, 'mixed.list'), mixed);
  const result = run(root, ['update']);
  assert.equal(result.status, 100);
  assert.equal(readFileSync(join(d, 'mixed.list'), 'utf8'), mixed);
  assert.equal(existsSync(join(d, 'mixed.list.mathts-ci-bak')), false);
  assert.match(result.stderr, /not disabling .*mixed\.list: it also lists an Ubuntu source/);
});

test('a third-party host named only in Hit lines is left alone', () => {
  const root = makeRoot('thirdparty-hit');
  writeFileSync(join(root.root, 'mode'), 'hit-then-missing');
  const d = join(root.etc, 'sources.list.d');
  writeFileSync(join(d, 'microsoft-prod.sources'), MICROSOFT_DEB822);
  const result = run(root, ['update']);
  assert.equal(result.status, 100);
  assert.equal(readFileSync(join(d, 'microsoft-prod.sources'), 'utf8'), MICROSOFT_DEB822);
  assert.equal(calls(root).length, 1);
});
