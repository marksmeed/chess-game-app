#!/bin/sh
# The server judges moves with the game's own rules. Usage: ./build-rules.sh path/to/rules.js
{ echo "/* Made by build-rules.sh from the game's rules.js. Do not edit. */"; cat "$1"; echo "export{fresh,legal,apply,verdict,withBlock,canBlock,resize,print,sizes,canMix};"; } > src/rules.mjs
