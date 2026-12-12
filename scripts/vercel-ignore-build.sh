#!/bin/sh
# Vercel's "Ignored Build Step": exit 0 skips the build, exit 1 builds.
#
# Only production builds run: previews have no Convex deploy key yet, so
# `convex deploy` would fail them. A first version tested VERCEL_ENV alone
# and skipped production too, so this builds when either signal says
# production, and prints what it saw so the build log explains the decision.
echo "ignore-step: VERCEL_ENV=${VERCEL_ENV:-unset} VERCEL_TARGET_ENV=${VERCEL_TARGET_ENV:-unset} branch=${VERCEL_GIT_COMMIT_REF:-unset}"

if [ "$VERCEL_ENV" = "production" ] || [ "$VERCEL_TARGET_ENV" = "production" ] || [ "$VERCEL_GIT_COMMIT_REF" = "master" ]; then
  echo "ignore-step: production build, building"
  exit 1
fi

echo "ignore-step: preview build, skipped"
exit 0
