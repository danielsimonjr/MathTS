"""Compare all approved source signatures to the pinned English CSV entries. Never run upstream code."""

import argparse
import csv
import json
from pathlib import Path
import re
import tempfile

from select_results import DIGESTS, PIN, read_tables, select
from stage import REPO, fetch, files, git, host

HERE = Path(__file__).resolve().parent
# Explicit, proposition-valued header binders reviewed for this commit.
# Instances are parameters. This list says nothing about binders inside the conclusion.
ASSUMPTIONS = frozenset(
    "hn hst hqr h hm hL hL' h₁ h₂ hc ha hD hG hP hu hD' hx hT hT' hP' hS hf ht hC hK "
    "hab hba hoa hob hb ha' ho h₀₀ h₀₁ h₁₁ hd' hκ hΔ hk hδ hθ".split()
)


def corpus(root):
    """Fetch the audit inputs before selecting statements and English rows by name and file."""
    fetch(root, REPO, PIN, sparse=True)
    index = {}
    for line in git(root, "ls-tree", "-r", PIN, "library", "pinnacles", "audit", "english").decode().splitlines():
        if line.startswith("100644 blob "):
            info, name = line.split("\t", 1)
            index[name] = info.split()[-1]
    files(root, index, {("audit/" if k == "known-faults" else "pinnacles/") + k + ".csv" for k in DIGESTS})
    tables = read_tables(root)
    approved = list(select(tables))
    if approved != json.loads((HERE / "candidates.json").read_text())["results"]:
        raise ValueError("Reviewed catalogue differs")
    ids = {row["number"] for row in approved}
    rows = {row["lean_name"]: row for row in tables["results"] if int(row["no"]) in ids}
    if len(rows) != 51:
        raise ValueError("Unexpected sample size or duplicate names")
    english = sorted(name for name in index if re.fullmatch(r"english/\d\d\.csv", name))
    files(root, index, set(english) | {"library/" + row[k] for row in rows.values()
                                      for k in ("statement_file", "check_file")})
    seen = set()
    for file in english:
        with (root / file).open(encoding="utf8", newline="") as stream:
            for record, item in enumerate(csv.DictReader(stream), 2):
                name = item["lean_name"]
                if name not in rows:
                    continue
                row = rows[name]
                if (name in seen or item["kind"] != "statement" or not item["english"].strip()
                        or item["file"] != row["statement_file"]):
                    raise ValueError("Ambiguous English entry")
                seen.add(name)
                check = (root / "library" / row["check_file"]).read_text()
                if "type_of% @" + name not in check:
                    raise ValueError("Missing statement binding")
                text = (root / "library" / row["statement_file"]).read_text()
                yield int(row["no"]), (name, file, record, item["english"], text)
    if seen != set(rows):
        raise ValueError("Missing English entries")


def signature(text, name):
    """Split only the balanced leading groups of this fixed sample, preserving the remaining text."""
    leaf = re.escape(name.split(".")[-1])
    matches = list(re.finditer(r"(?m)^theorem\s+([\w.']*\b" + leaf + r")\s+", text))
    if len(matches) != 1 or not ("." + name).endswith("." + matches[0][1]):
        raise ValueError("Unexpected theorem name " + name)
    match = matches[0]
    line = text.count("\n", 0, match.start()) + 1
    split = re.split(r":=\s*(?:by\s+)?sorry\b", text[match.end():], maxsplit=1)
    if len(split) != 2 or re.search(r"\btheorem\b", split[0]):
        raise ValueError("Missing statement terminator")
    tail = " ".join(split[0].split())
    groups = []
    pairs = dict(zip("({[", ")}]"))
    while tail[0] in pairs:
        stack = []
        for j, token in enumerate(tail):
            if token in pairs:
                stack.append(pairs[token])
            elif token in pairs.values():
                if stack.pop() != token:
                    raise ValueError("Bad delimiter")
                if not stack:
                    break
        if stack:
            raise ValueError("Unclosed binder")
        opening, group = tail[0], tail[1:j]
        tail = tail[j + 1:].strip()
        if opening == "[":
            labels, domain = ["instance" + str(len(groups))], group
        else:
            labels, domain = group.split(" : ", 1)
            labels = labels.split()
        for label in labels:
            groups.append(dict(name=label, domain=domain, implicit=opening != "(",
                               hypothesis=label in ASSUMPTIONS))
    if not tail.startswith(": "):
        raise ValueError("Missing result")
    return dict(line=line, binders=groups, conclusion=tail[2:])


def compare(root, proof=None, show=None):
    """Check the reviewed table against source, rendering and English. Never publish source text."""
    matched = dict(corpus(root))
    payload = {i: signature(text, name) for i, (name, _, _, _, text) in matched.items()}
    args = ["node", HERE / "render_english.mjs"]
    if proof:
        args.append(proof.resolve())
    rendered = json.loads(host(args, HERE, json.dumps(payload).encode()))
    lines = (HERE / "english-comparison.md").read_text().splitlines()
    reviewed = set()
    for row in lines:
        if not re.match(r"^\| \d+ ", row):
            continue
        number, loc, csv_id, counts, cue, note = [s.strip() for s in row.split("|")[1:-1]]
        i = int(number)
        name, file, record, english, _ = matched[i]
        display = rendered[number]
        if (i in reviewed or loc != f"`{name}` L{payload[i]['line']}" or not note
                or csv_id != f"{Path(file).stem}/{record}" or counts != display["counts"]):
            raise ValueError("Review row metadata mismatch for " + number)
        pattern = r"\b" + re.escape(cue) + r"\b"
        if not re.search(pattern, english, re.I) or re.search(pattern, display["markdown"], re.I):
            raise ValueError("Check English cue for " + number)
        reviewed.add(i)
        if i == show:
            print(json.dumps(dict(sourceView=display["markdown"], english=english, observation=note)))
    if reviewed != set(matched):
        raise ValueError("Incomplete review")
    if proof:
        cue = "biproduct"
        present = bool(re.search(r"\b" + cue + r"\b", rendered["proof"]["statement"], re.I))
        print("R0338 English cue in compiled view:", present)
        print("R0338 rendered characters:", len(rendered["proof"]["statement"]))
        print("R0338 hypothesis IDs:", rendered["proof"]["hypotheses"])
        if show == 338:
            print("R0338 compiler rendering", json.dumps(rendered["proof"]))
    print(f"Checked {len(reviewed)} source projections in three formats against {len(matched)} English records.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--proof", type=Path, help="Optional strict display extraction of R0338")
    parser.add_argument("--show", type=int, help="Inspect one pair locally by result number")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        compare(Path(directory) / "sample", args.proof, args.show)
