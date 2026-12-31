# Defines `changed <pattern>`: whether a file that matches it has changed. Source it with the name of
# the workflow, whose own file counts for every pattern. It reads EVENT and BEFORE from the step.

workflow=$1

# A pull request is checked out as a merge, whose first parent is the base branch
case "$EVENT" in
  pull_request) base='HEAD^1' ;;
  push) base="$BEFORE" ;;
  *) base='' ;;
esac
# Without something to compare with, everything counts as changed
if [[ -n "$base" ]] && files=$(git diff --name-only --no-renames "$base" HEAD); then
  changed() { grep -qE "^($1|Taskfile\.yaml$|\.github/(workflows/$workflow\.yml$|actions/setup/|changed\.sh$))" <<< "$files"; }
else
  changed() { true; }
fi
