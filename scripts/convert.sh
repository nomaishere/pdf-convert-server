#!/usr/bin/env bash
set -euo pipefail


pdf2htmlEX --zoom 1.3 "$1" "$2"

echo "Complete converting"