// One VM per launch. Bash holds all game state and emits ANSI over serial.
importScripts('libv86.js')
const vm = new V86({
  wasm_path: 'v86.wasm', memory_size: 128 * 1024 * 1024,
  initial_state: {url: 'state.bin'}, autostart: true,
  disable_keyboard: true, disable_mouse: true, disable_speaker: true,
})
let ready = false, busy = false, paused = true
let bytes = []
const keys = []
let due = 0
function pump() {
  if (paused || busy) return
  const now = performance.now()
  if (keys.length && now < due + 50) send(keys.shift())
  else if (now >= due) {
    // Keep the original cadence through small delays, never replay stale ticks.
    due = Math.max(due + 100, now + 70)
    send('.')
  }
}
function send(key) {
  busy = true
  vm.serial0_send(key)
}
vm.add_listener('serial0-output-byte', byte => {
  if (byte === 29) return postMessage('exit')
  if (byte !== 30) return bytes.push(byte)
  if (bytes.length) postMessage(Uint8Array.from(bytes))
  bytes = []
  busy = false
  pump()
})
vm.add_listener('emulator-ready', () => {
  ready = true
  postMessage('ready')
  setInterval(pump, 10)
})
onmessage = ({data}) => {
  if (!ready) return
  if (data === 'pause' || data === 'resume') {
    paused = data === 'pause'
    keys.length = 0
    due = performance.now() + 100
    return
  }
  if (paused || !/^[qawsr]$/.test(data)) return
  if (!busy) send(data)
  else if (data === 'r') keys.splice(0, keys.length, data)
  else if (keys.length < 2) keys.push(data)
}
