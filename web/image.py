"""Filter the pinned Alpine newc archive in memory without extracting guest files."""
import gzip
from pathlib import Path

base = gzip.open('package/images/linux/initrd.img').read()
out = bytearray()
keep = set(''.join([
    '. bin dev proc tmp usr usr/bin usr/lib lib etc sys ',
    'bin/bash bin/busybox bin/sh bin/mount bin/stty usr/bin/setsid usr/bin/clear bin/sleep',
]).split())
libs = ('lib/ld-musl', 'lib/libc.musl', 'usr/lib/libncursesw.so', 'usr/lib/libreadline.so')

def align(n):
    return (n + 3) & ~3

def append(data):
    out.extend(data)
    out.extend(bytes(align(len(out)) - len(out)))

def add(name, data):
    fields = [90000 + len(out), 0o100755, 0, 0, 1, 0, len(data), 0, 0, 0, 0, len(name)+1, 0]
    append(b'070701' + b''.join(b'%08x' % v for v in fields) + name.encode() + b'\0')
    append(data)

offset = 0
while base[offset:offset+6] == b'070701':
    header = base[offset+6:offset+110]
    size = int(header[48:56], 16)
    length = int(header[88:96], 16)
    name = base[offset+110:offset+109+length].decode()
    end = align(align(offset + 110 + length) + size)
    if name in keep or name.startswith(libs):
        out.extend(base[offset:end])
        keep.discard(name)
    offset = end

if keep:
    raise RuntimeError(f'Missing guest files: {keep}')

add('init', b"""#!/bin/sh
export PATH=/bin:/usr/bin TERM=xterm LANG=C.UTF-8
mount -t devtmpfs devtmpfs /dev
mount -t proc proc /proc
setsid -c /bin/bash /console.sh </dev/ttyS0 >/dev/ttyS0 2>&1
printf '\\035' >/dev/ttyS0
sleep 3600
""")
# xterm.js hides the cursor. No terminfo database is needed.
add('bin/tput', b'#!/bin/sh\nexit 0\n')
add('pong', Path('../pong').read_bytes())
add('console.sh', Path('console.sh').read_bytes())
add('TRAILER!!!', b'')
Path('mini.gz').write_bytes(gzip.compress(out, mtime=0))
