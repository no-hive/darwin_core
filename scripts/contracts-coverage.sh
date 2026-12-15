#!/usr/bin/env bash
set -euo pipefail
reports=$(mktemp -d)
for project in main-protocol wallets score-as-a-service agora-governor-fork integration; do
  (
    cd "contracts/$project"
    options=()
    if [[ $project == integration ]]; then
      # Resolve relative and transitive imports to the same OpenZeppelin files.
      options+=(--remappings "@openzeppelin/contracts/=$(realpath ../agora-governor-fork/lib/openzeppelin-contracts/contracts)/")
    fi
    forge coverage --ir-minimum --exclude-tests --no-match-coverage '(^|/)(lib|script)/' \
      --report lcov --report-file "$reports/$project.lcov" "${options[@]}" >&2
  )
done
python3 scripts/coverage-badge.py contracts "$reports"
