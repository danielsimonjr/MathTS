"""Rebuild algebra and fusion fixtures using local, pinned Debian GAP packages."""

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
PACKAGES = {
    'gap-core_4.14.0-3_amd64.deb': 'a2a1ea30e20c2876e4a102389d60902e00fae4d3cb99dbb760d31b58e7c99bdb',
    'gap-libs_4.14.0-3_all.deb': '3d293997454cf5c4fff66ad732746704ebd596c58ea5b88876af731f641647b6',
    'libgap9_4.14.0-3_amd64.deb': 'e36200e91f14ed56803d8bc3d66f99e1a5e886d7052c3f2db9738185d84abf50',
    'gap-gapdoc_1.6.7-1_all.deb': '8164f8754a13aa0ba1827308a402de9c5af3df93d10f03566ded2cddd37b5673',
}


def safe_integer(text):
    """Reject integers outside the safe range for JavaScript numbers."""
    value = int(text)
    if abs(value) >= 2**53:
        raise ValueError('Fixture needs exact decimal string encoding')
    return value


def generate(downloads, work):
    """Verify and unpack GAP packages, then validate the complete fixture batch."""
    for name, expected in PACKAGES.items():
        path = downloads / name
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError('Unexpected package digest for ' + name)
        subprocess.run(['dpkg-deb', '-x', path, work], check=True)
    lib = work / 'usr/lib/x86_64-linux-gnu'
    roots = f'{work}/usr/share/gap;{work}/usr/lib/gap;'
    proc = subprocess.run(
        [lib / 'gap/gap', '-q', '-A', '-r', '-l', roots],
        input=(HERE / 'compare.g').read_text(), text=True, cwd=work,
        capture_output=True, timeout=180, check=True,
        env={'HOME': str(work), 'LD_LIBRARY_PATH': str(lib), 'LC_ALL': 'C'},
    )
    if proc.stderr:
        raise ValueError(proc.stderr)
    records = [json.loads(line, parse_int=safe_integer) for line in proc.stdout.splitlines()]
    if [row[0] for row in records] != [1]*6 + [2]*5 + [3]*8:
        raise ValueError('Incomplete GAP output')
    return records


def main():
    """Compare the recorded algebra and fusion fixtures or rewrite them on request."""
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('downloads', type=Path)
    args.add_argument('--write', action='store_true', help='replace recorded results')
    options = args.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        rows = generate(options.downloads, Path(tmp).resolve())
    for package, selected in [('algebra', rows[:11]), ('fusion', rows[11:])]:
        path = HERE.parents[1] / package / 'tests/fixtures/gap.jsonl'
        data = ''.join(json.dumps(row, separators=(',', ':')) + '\n' for row in selected)
        if options.write:
            path.write_text(data)
        elif path.read_text() != data:
            raise ValueError('Reference drift in ' + str(path))
        print(package, len(selected), 'records')


if __name__ == '__main__':
    main()
