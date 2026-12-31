#!/usr/bin/env bash
# Puts the whole website together: the public game, and beside it in preview/ the newest work of the branch "preview".
# GitHub Pages always replaces everything at once, so both are built every time.
#   public:  the newest change on main whose tests and build have passed. Work from the preview never gets in.
#   preview: the newest work on "preview" together with the public game. If that doesn't build, an older one that does, or none.
# Usage: site.sh <new folder>. Needs the whole history, and gh with access to the checks. See .github/workflows/publish.yml.
set -euo pipefail
out=$(realpath -m "$1"); work=$(mktemp -d); repo=${GITHUB_REPOSITORY:-martinbacs/diabolical}
[ ! -e "$out" ] || { echo "$out exists already"; exit 1; }
trap 'git worktree remove --force "$work/public" 2>/dev/null || true; git worktree remove --force "$work/preview" 2>/dev/null || true' EXIT
say() { echo "$1"; echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; }

# Every test group and the build have passed on this commit, in one run or another.
passed() {
  gh api "repos/$repo/commits/$1/check-runs?per_page=100" --jq '[.check_runs[] | select(.name | test("^test \\d+/\\d+$|^build$"))] | group_by(.name) | (any(.[]; .[0].name == "build")) and (any(.[]; .[0].name != "build")) and all(.[]; any(.[]; .conclusion == "success"))'
}
# build <folder> <where to> <word> <number>
build() { (cd "$1" && npm ci --no-audit --no-fund --silent && VITE_CHANNEL="$3" VITE_VERSION="$4" npm run build --silent) && cp -r "$1/dist" "$2"; }

git fetch -q origin main; main=
for c in $(git rev-list --first-parent -n 30 origin/main); do ok=$(passed "$c"); if [ "$ok" = true ]; then main=$c; break; fi; done
[ -n "$main" ] || { echo "::error::No recent change on main has passed its tests, so nothing was published."; exit 1; }
git worktree add -q --detach "$work/public" "$main"
build "$work/public" "$out" Version "$(git rev-list --count --first-parent "$main")"
say "Public game: version $(git rev-list --count --first-parent "$main") ($(git log -1 --format=%h "$main"))"

if ! git fetch -q origin +refs/heads/preview:refs/remotes/origin/preview; then say "There is no branch called preview."; exit 0; fi
git worktree add -q --detach "$work/preview" origin/preview
for c in $(git rev-list --first-parent -n 5 origin/preview); do for with in main nothing; do
  git -C "$work/preview" reset -q --hard "$c"
  if [ $with = nothing ]; then echo "::warning::preview doesn't fit together with the newest public game, so it lacks it. Merge main into preview."
  elif ! git -C "$work/preview" -c user.name=publish -c user.email=publish@localhost merge -q --no-edit "$main" > /dev/null; then git -C "$work/preview" merge --abort; continue; fi
  number=$(git -C "$work/preview" rev-list --count HEAD)
  if build "$work/preview" "$out/preview" Preview "$number"; then
    # Both live at one address and would share what the browser stores, so the preview keeps its own.
    for page in "$out"/preview/*.html; do sed -i '0,/<head>/s//<head><script>for(const n of["getItem","setItem","removeItem"]){const f=Storage.prototype[n];Storage.prototype[n]=function(k,...v){return f.call(this,"preview:"+k,...v)}}<\/script>/' "$page"; done
    say "Preview: $number ($(git log -1 --format=%h "$c"))"; [ "$c" = "$(git rev-parse origin/preview)" ] || echo "::error::The newest work on preview doesn't build, so an older preview is shown."
    exit 0
  fi
  rm -rf "$out/preview"
done; done
echo "::error::Nothing recent on preview builds, so there is no preview."
