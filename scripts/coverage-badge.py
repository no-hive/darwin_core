"""Merge Foundry line hits and combine the seven production coverage reports."""
import json
import os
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


def badge(label, covered, total):
    percent = 100 * covered / total
    return json.dumps({
        "schemaVersion": 1,
        "label": label,
        "message": f"{percent:.2f}%",
        "color": "brightgreen" if percent >= 90 else "yellow" if percent >= 75 else "red",
    })


def summarize(reports):
    names = ["contracts", "app", "web", "tools", "studio", "sdk", "subgraph"]
    if set(reports) != set(names):
        sys.exit("Incomplete or unexpected coverage reports")
    rows = ["| Module | Covered | Executable | Line coverage |", "| --- | ---: | ---: | ---: |"]
    hits = lines = 0
    for name in names:
        covered, total = reports[name]["covered"], reports[name]["total"]
        if type(covered) is not int or type(total) is not int or not (0 <= covered <= total and total > 0):
            sys.exit(f"Invalid coverage for {name}")
        rows.append(f"| {name} | {covered} | {total} | {100*covered/total:.2f}% |")
        hits += covered
        lines += total
    rows.append(f"| **Project** | {hits} | {lines} | **{100*hits/lines:.2f}%** |")
    print("\n".join(rows))
    return badge("tests - coverage", hits, lines)


if __name__ == "__main__":
    if sys.argv[1] == "contracts":
        covered, total = contracts(Path(sys.argv[2]))
        print(json.dumps({"covered": covered, "total": total}))
    elif sys.argv[1] == "project":
        directory = Path(sys.argv[2])
        reports = json.loads((directory / "project.json").read_text())
        for name in ("app", "subgraph", "contracts"):
            reports[name] = json.loads((directory / f"{name}.json").read_text())
        result = summarize(reports)
        with open(os.environ["GITHUB_OUTPUT"], "a") as outputs:
            print("project=" + result, file=outputs)
            # Preserve existing public endpoints while the README migrates.
            print("contracts=" + badge("Smart contracts coverage", **reports["contracts"]), file=outputs)
            print("app=" + badge("App coverage", **reports["app"]), file=outputs)
    else:
        sys.exit("Expected contracts or project")
