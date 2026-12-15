"""Convert Foundry LCOV to a Shields endpoint from contracts/main-protocol."""
import json
import re
import sys
from pathlib import Path

sources = {str(path) for path in Path("src").rglob("*.sol")}
covered = total = 0
report = Path(sys.argv[1]).read_text().strip()
if not report.endswith("end_of_record"):
    sys.exit("Missing or incomplete LCOV report")

for record in report.split("end_of_record")[:-1]:
    files = re.findall(r"^SF:(.+)$", record, re.M)
    if len(files) != 1 or files[0] not in sources:
        sys.exit(f"Unexpected or duplicate LCOV source: {files}")
    sources.remove(files[0])
    lines = {}
    for entry in record.splitlines():
        if entry.startswith("DA:"):
            match = re.fullmatch(r"DA:([1-9]\d*),(\d+)", entry)
            if not match or match[1] in lines:
                sys.exit(f"Invalid or duplicate line in {files[0]}: {entry}")
            lines[match[1]] = int(match[2])
    hits = sum(count > 0 for count in lines.values())
    for key, count in (("LH", hits), ("LF", len(lines))):
        if re.findall(rf"^{key}:(.*)$", record, re.M) != [str(count)]:
            sys.exit(f"Invalid {key} for {files[0]}")
    covered += hits
    total += len(lines)

if not total:
    sys.exit("No executable lines in Main Protocol")
percent = 100 * covered / total
print(f"Main Protocol: {covered}/{total} lines covered", file=sys.stderr)
print(json.dumps({
    "schemaVersion": 1,
    "label": "Main Protocol coverage",
    "message": f"{percent:.2f}%",
    "color": "brightgreen" if percent >= 90 else "yellow" if percent >= 75 else "red",
}))
