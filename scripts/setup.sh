#!/bin/sh
# Fetch the official repository, at the commit this site was built with, into .tools/.
# Its build and check scripts run from there. Nothing in .tools/ is committed.
set -eu
COMMIT=287d599e180256b79786e30e5a435ef6de88050e
cd "$(dirname "$0")/.."
if [ ! -d .tools/agentic-web/.git ]; then
  git clone https://github.com/cognizant-ai-labs/agentic-web .tools/agentic-web
fi
git -C .tools/agentic-web cat-file -e "$COMMIT^{commit}" 2>/dev/null || git -C .tools/agentic-web fetch origin
git -C .tools/agentic-web checkout --quiet --detach "$COMMIT"
echo "Official tools ready at $COMMIT."
