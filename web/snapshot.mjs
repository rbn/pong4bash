import { V86 } from 'v86'
import { writeFileSync } from 'node:fs'

const image = name => ({url: 'package/images/linux/' + name})
const vm = new V86({
  wasm_path: 'out/v86.wasm', memory_size: 128 * 1024 * 1024,
  bios: image('seabios.bin'), vga_bios: image('vgabios.bin'),
  bzimage: image('bzimage'), initrd: {url: 'mini.gz'},
  cmdline: 'console=ttyS0,115200 acpi=off init_on_free=1 quiet loglevel=3 rdinit=/init',
  autostart: true, disable_keyboard: true, disable_mouse: true, disable_speaker: true,
})
const bytes = []
vm.add_listener('serial0-output-byte', byte => {
  if (byte !== 30) return bytes.push(byte)
  setImmediate(async () => {
    await vm.stop()
    const screen = Buffer.from(bytes).toString()
    if (!screen.includes('Happy ponging!') || screen.includes('not found')) throw Error(screen)
    writeFileSync('out/board.txt', screen)
    writeFileSync('state', Buffer.from(await vm.save_state()))
    process.exit(0)
  })
})
