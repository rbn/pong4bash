#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash -n ../pong
bash -n console.sh
npm ci --ignore-scripts --no-audit --no-fund
archive=external-sandbox-v86-0.4.0.tgz
npm pack --ignore-scripts --silent external-sandbox-v86@0.4.0
echo "e8d486a069f34b7bd1217ae3011136d78f1c22f07004fc255b348a3dbdb1350f  $archive" | sha256sum -c -
tar xzf "$archive" package/images package/PROVENANCE.md package/LICENSE
mkdir -p out
cp node_modules/v86/build/{libv86.js,v86.wasm} out/
cp node_modules/@xterm/xterm/{lib/xterm.js,css/xterm.css} out/
python3 image.py
timeout 180 node snapshot.mjs
zstd -12f state -o out/state.bin
cp worker.js demo.js demo.css out/
bytes=$(wc -c out/{board.txt,worker.js,libv86.js,v86.wasm,xterm.js,xterm.css,state.bin} | tail -1 | awk '{print $1}')
echo "On-demand bytes: $bytes"
test "$bytes" -lt 15000000
sed "s/DOWNLOAD/$(((bytes+99999)/100000/10)).$(((bytes+99999)/100000%10)) MB/" index.html >out/index.html
{
  echo 'pong4bash · https://github.com/rbn/pong4bash'
  echo 'v86 (BSD) and xterm.js (MIT) distribution licenses'
  cat node_modules/v86/LICENSE node_modules/@xterm/xterm/LICENSE
  echo 'Guest subset of external-sandbox-v86 0.4.0: firmware, Linux, BusyBox, Bash, musl, readline and ncurses.'
  echo 'The upstream notices below cover the full source image. Only selected components ship.'
  cat package/LICENSE package/PROVENANCE.md package/images/THIRD-PARTY-NOTICES.md
  for license in package/images/licenses/*.txt; do
    echo "$license"
    cat "$license"
  done
} >out/notices.txt
cat ../README.md ../benchmarks.md >out/README.md
