#!/bin/zsh
# Local tests only. Does not open the game or enable the scheduler.
set -eu
cd "$(dirname "$0")"
mkdir -p build
clang++ -std=c++17 -O3 -fobjc-arc -framework Foundation Tests.mm -o build/tests
./build/tests
for file in ui/*.js Witness.js; do node --check "$file"; done
node verified.test.cjs
node trials.test.cjs
node cluster.test.cjs
node words.test.cjs
node parent.test.cjs
