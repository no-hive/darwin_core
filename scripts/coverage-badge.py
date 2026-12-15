"""Merge Foundry line hits or read Istanbul totals, then emit a Shields endpoint."""
import json
import re
import sys
from pathlib import Path


def contracts(directory):
    root = Path("contracts").resolve()
    sources = {p for p in root.glob("*/src/**/*.sol") if "interfaces" not in p.parts}
    hits = {}
    for project in ("main-protocol", "wallets", "score-as-a-service", "agora-governor-fork", "integration"):
        report = (directory / f"{project}.lcov").read_text().strip()
        if not report.endswith("end_of_record"):
            sys.exit(f"Incomplete LCOV for {project}")
        seen = set()
        for record in report.split("end_of_record")[:-1]:
            files = re.findall(r"^SF:(.+)$", record, re.M)
            if len(files) != 1:
                sys.exit(f"Invalid LCOV source in {project}")
            path = (root / project / files[0]).resolve()
            if path not in sources or path in seen:
                sys.exit(f"Unexpected or duplicate source: {path}")
            seen.add(path)
            lines = {}
            for entry in record.splitlines():
                if entry.startswith("DA:"):
                    match = re.fullmatch(r"DA:([1-9]\d*),(\d+)", entry)
                    if not match or match[1] in lines:
                        sys.exit(f"Invalid line in {path}: {entry}")
                    lines[match[1]] = int(match[2]) > 0
            for key, count in (("LH", sum(lines.values())), ("LF", len(lines))):
                if re.findall(rf"^{key}:(.*)$", record, re.M) != [str(count)]:
                    sys.exit(f"Invalid {key} for {path}")
            for line, hit in lines.items():
                hits[path, line] = hit or hits.get((path, line), False)

    missing = sources - {path for path, line in hits}
    if missing:
        sys.exit(f"Missing production coverage for {missing}")
    return sum(hits.values()), len(hits)


scope, file = sys.argv[1:]
if scope == "contracts":
    label = "Smart contracts coverage"
    covered, total = contracts(Path(file))
elif scope == "app":
    label = "App coverage"
    data = json.loads(Path(file).read_text())
    covered, total = data["covered"], data["total"]
else:
    sys.exit("Expected app or contracts")
if not (0 <= covered <= total and total > 0):
    sys.exit("Invalid coverage counts")
percent = 100 * covered / total
print(f"{label}: {covered}/{total} lines covered", file=sys.stderr)
print(json.dumps({
    "schemaVersion": 1,
    "label": label,
    "message": f"{percent:.2f}%",
    "color": "brightgreen" if percent >= 90 else "yellow" if percent >= 75 else "red",
}))
