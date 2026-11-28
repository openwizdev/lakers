#!/bin/sh
# Refuse private shapes in the public tree and pull request text: home folders,
# CloudRoom ids, tokens and real email addresses (docs/agents/fleet.md; AGENTS.md).
# Synthetic forms pass: /home/runner, /home/synthetic*, *syn* or *web* ids,
# @example.com and GitHub noreply addresses.
set -u
PATTERN='(/Users/[A-Za-z]|/home/[A-Za-z]|\b(thr|proj|prj|mch|usr|acct|auto|cr)_[A-Za-z0-9]{6,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})'
ALLOW='(/home/runner|/home/synthetic|_(syn|web)[A-Za-z0-9]*|@example\.com|@users\.noreply\.github\.com|noreply@anthropic\.com|noreply@github\.com)'
found=0
check() { # $1: label, stdin: text
  hits=$(grep -nE "$PATTERN" | grep -vE "$ALLOW" || true)
  if [ -n "$hits" ]; then echo "privacy: $1:"; echo "$hits" | cut -c1-200; found=1; fi
}
for f in $(git ls-files | grep -v '^ci/privacy.sh$' | grep -v 'package-lock.json$'); do
  [ -f "$f" ] && grep -Iq . "$f" 2>/dev/null && check "$f" < "$f"
done
text=$(mktemp)
printf '%s\n%s\n' "${PR_TITLE:-}" "${PR_BODY:-}" > "$text"
check "pull request text" < "$text"
rm -f "$text"
[ "$found" = 0 ] && echo "privacy: clean" && exit 0
echo "privacy: refused. Use synthetic forms (see AGENTS.md)."; exit 1
