"""Trusted host-side downloads for the optional, commit-pinned R0338 experiment."""

import concurrent.futures
import hashlib
import json
import os
import re
import subprocess

from preflight import FILES, MATHLIB, PROOF
from select_results import DIGESTS, PIN, read_tables, select

REPO = "https://github.com/formal-math-library/quantum-topology.git"
LEAN = "lean-4.33.1-linux"
SHA = "890afd185370f85666025b883914ab4f4b339136f8c96167b69cfb62aecaf235"
CLOSURE = "ad8e26ba58f366ca13ddff731f496d069bccf08c7f4c439f88d518b40436c107"
KEYS = "220e70c705862e6a3b0a955d4d5e62bb6001bd83c36b5393df7da41663b8f8ee"


def host(args, cwd, payload=None, timeout=240):
    """Use public anonymous downloads, no user configuration or Git credential helper."""
    env = {k: v for k, v in os.environ.items() if k.lower() in
           {"path", "http_proxy", "https_proxy", "no_proxy"}}
    env.update(HOME="/nonexistent", GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL="/dev/null",
               GIT_TERMINAL_PROMPT="0", GIT_ALLOW_PROTOCOL="https", LC_ALL="C.UTF-8")
    return subprocess.run(args, cwd=cwd, env=env, input=payload, capture_output=True,
                          timeout=timeout, check=True).stdout


def download(url, file, limit):
    """Bound retries, time, protocol and file size for a single public HTTPS asset."""
    host(["curl", "-q", "-fsSL", "--proto", "=https", "--retry", "2",
          "--max-time", "180", "--max-filesize", str(limit), "-o", file.name, url],
         file.parent, timeout=580)


def compiler(root):
    """Install only the verified historical compiler under the disposable root."""
    archive = root / (LEAN + ".tar.zst")
    download("https://github.com/leanprover/lean4/releases/download/v4.33.1/" + archive.name,
             archive, 570405234)
    with archive.open('rb') as stream:
        digest = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
        if digest.hexdigest() != SHA:
            raise ValueError("Compiler digest mismatch")
    host(["tar", "--no-same-owner", "--zstd", "-xf", archive.name], root)
    archive.unlink()


def git(repo, *args, payload=None):
    """Run Git without hooks, filters from the host or recursive submodule checkouts."""
    return host(["git", "-c", "core.hooksPath=/dev/null", "-c", "credential.helper=",
                 "-c", "gc.auto=0", *args], repo, payload)


def fetch(repo, url, rev, sparse=False):
    """Fetch one exact revision and verify its object ID before reading the tree."""
    repo.mkdir(parents=True)
    git(repo, "init", "-q")
    git(repo, "remote", "add", "origin", url)
    git(repo, "fetch", "--depth=1", "--no-tags", "--no-recurse-submodules",
        *(["--filter=blob:none"] if sparse else []), "origin", rev)
    if git(repo, "rev-parse", "FETCH_HEAD").decode().strip() != rev:
        raise ValueError("Unexpected Git commit")
    if not sparse:
        git(repo, "checkout", "--detach", "-q", rev)
        git(repo, "remote", "set-url", "origin", url.removesuffix(".git"))


def files(repo, index, names):
    """Read regular blobs in batches. Materialize only reviewed relative paths."""
    if not names or any(not re.fullmatch(r"[A-Za-z0-9_./'-]+", n) or n not in index or
                        n.startswith("/") or ".." in n for n in names):
        raise ValueError("Unexpected file in pinned tree")
    ids = sorted({index[name] for name in names})
    git(repo, "fetch", "--no-write-fetch-head", "--no-tags", "--no-recurse-submodules",
        "--filter=blob:none", "--stdin", "origin", payload=("\n".join(ids) + "\n").encode())
    git(repo, "restore", "--source=" + PIN, "--worktree", "--", *sorted(names))


def stage(root):
    """Audit first, then follow the exact static Canon imports of the pinned check."""
    repo = root / "qt"
    fetch(repo, REPO, PIN, sparse=True)
    index = {}
    for row in git(repo, "ls-tree", "-r", PIN, "library", "pinnacles", "audit").decode().splitlines():
        if row.startswith("100644 blob "):
            info, name = row.split("\t", 1)
            index[name] = info.split()[-1]
    files(repo, index, {("audit/" if n == "known-faults" else "pinnacles/") + n + ".csv"
                        for n in DIGESTS})
    tables = read_tables(repo)
    approved = {record["number"]: record for record in select(tables)}
    if approved[338]["proofFile"] != PROOF or approved[338]["flags"]:
        raise ValueError("Unapproved fusion result")

    source = repo / "library"
    pending = {"Check/R0338.lean", "lakefile.lean", "lean-toolchain", "lake-manifest.json"}
    seen, imports = set(), set()
    while pending:
        if len(seen | pending) > 343:
            raise ValueError("Source count exceeds the reviewed closure")
        files(repo, index, {"library/" + p for p in pending})
        seen.update(pending)
        next_batch = set()
        for path in pending:
            data = (source / path).read_bytes()
            if path in FILES and (len(data), hashlib.sha256(data).hexdigest()) != FILES[path]:
                raise ValueError("Pinned build input mismatch")
            if path == "lakefile.lean" or not path.endswith(".lean"):
                continue
            for name in re.findall(r"(?m)^ *(?:(?:public|meta) +)*import +(?:all +)?([a-zA-Z0-9_'.]+)",
                                   data.decode()):
                if name.startswith("Canon."):
                    next_batch.add(name.replace(".", "/") + ".lean")
                elif name.startswith("Mathlib."):
                    imports.add(name)
                else:
                    raise ValueError("Unrecognized dependency")
        pending = next_batch - seen
    if hashlib.sha256(("\n".join(sorted(seen)) + "\n").encode()).hexdigest() != CLOSURE:
        raise ValueError("Unexpected sparse source closure")
    for table in ("known-faults", "definitions-under-review", "claims-lean-contradicts", "definitions"):
        if any(row.get("file") in seen and (table != "definitions" or row["known_fault"])
               for row in tables[table]):
            raise ValueError("Flagged dependency")
    if len(imports) != 291:
        raise ValueError("Unexpected direct imports")
    return sorted(imports)


def packages(root):
    """Only trust package URLs and revisions from the verified manifest."""
    source = root / "qt/library"
    data = (source / "lake-manifest.json").read_bytes()
    if hashlib.sha256(data).hexdigest() != FILES["lake-manifest.json"][1]:
        raise ValueError("Manifest digest mismatch")
    deps = json.loads(data)["packages"]
    if len(deps) != 9 or deps[0]["rev"] != MATHLIB:
        raise ValueError("Unexpected Mathlib revision")
    for dep in deps:
        fetch(source / ".lake/packages" / dep["name"], dep["url"] + ".git", dep["rev"])


def cache_keys(raw):
    """Reject any unreviewed request from the isolated cache hash calculation."""
    keys = sorted(raw.decode("ascii").splitlines())
    if (len(keys) != 3748 or any(not re.fullmatch(r"[0-9a-f]{16}\.ltar", k) for k in keys)
            or hashlib.sha256(("\n".join(keys) + "\n").encode()).hexdigest() != KEYS):
        raise ValueError("Unexpected cache plan")
    return keys


def cache(root, raw):
    """Fetch the exact reviewed cache plan from Mathlib's public master and legacy containers."""
    keys = cache_keys(raw)

    def get(key):
        """Use only the two official HTTPS origins and never execute a cache entry here."""
        for container in ("mathlib4-master", "mathlib4"):
            url = "https://lakecache.blob.core.windows.net/" + container + "/f/" + key
            try:
                dest = root / "cache" / key
                download(url, dest, 32 * 1024 * 1024)
                with dest.open("rb") as response:
                    if response.read(4) not in (b"LTAR", b"LTR2", b"LTR3"):
                        raise ValueError("Unexpected cache archive format")
                return
            except subprocess.CalledProcessError as exc:
                if container == "mathlib4":
                    raise RuntimeError("Official Mathlib cache unavailable for " + key) from exc

    get(keys[0])
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for start in range(1, len(keys), 128):
            list(pool.map(get, keys[start:start + 128]))
