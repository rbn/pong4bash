'use strict'
const byId = id => document.getElementById(id)
const launch = byId('launch'), pause = byId('pause'), stopButton = byId('stop')
const restart = byId('restart'), host = byId('terminal'), statusLine = byId('status')
let session, assets

function loadTerminal() {
  if (assets) return assets
  assets = Promise.all(['xterm.css', 'xterm.js'].map(file => new Promise((resolve, reject) => {
    const css = file.endsWith('.css')
    const tag = document.createElement(css ? 'link' : 'script')
    tag.onload = resolve
    tag.onerror = reject
    if (css) { tag.rel = 'stylesheet'; tag.href = file }
    else tag.src = file
    document.head.append(tag)
  }))).catch(error => { assets = null; throw error })
  return assets
}

function stop(message = 'Demo stopped.') {
  if (!session) return
  const old = session
  session = null
  clearTimeout(old.timer)
  old.abort.abort()
  old.worker?.terminate()
  old.term?.dispose()
  host.replaceChildren()
  host.hidden = pause.hidden = restart.hidden = stopButton.hidden = true
  byId('cover').hidden = launch.disabled = false
  launch.textContent = 'Launch demo'
  statusLine.textContent = message
}

function setPaused(value) {
  if (!session?.term) return
  session.paused = value
  session.worker.postMessage(value ? 'pause' : 'resume')
  pause.textContent = value ? 'Resume' : 'Pause'
  statusLine.textContent = value ? 'Paused' : 'Playing · Press R after a miss.'
}

function send(key) {
  if (!session?.term) return
  if (key === 'Escape') return stop()
  if (key === ' ') setPaused(!session.paused)
  else if (key === 'r' || !session.paused) {
    if (key === 'r' && session.paused) setPaused(false)
    session.worker.postMessage(key)
  }
  session.term.focus()
}

function resize() {
  if (session?.term) session.term.options.fontSize = Math.max(7, Math.min(17, Math.floor(host.clientWidth / 54)))
}

launch.onclick = async () => {
  if (session) return
  const current = session = {abort: new AbortController()}
  launch.disabled = true
  launch.textContent = 'Loading…'
  stopButton.hidden = false
  statusLine.textContent = 'Restoring the Linux session…'
  const fail = () => {
    if (session === current) stop('Could not launch the demo. Check your connection and try again.')
  }
  current.timer = setTimeout(fail, 45000)
  try {
    const worker = current.worker = new Worker('worker.js')
    worker.onerror = fail
    const output = []
    const ready = new Promise(resolve => {
      worker.onmessage = ({data}) => {
        if (current !== session) return
        if (data === 'ready') resolve()
        else if (data === 'exit') stop()
        else if (current.term) current.term.write(data)
        else output.push(data)
      }
    })
    const [board] = await Promise.all([
      fetch('board.txt', {signal:current.abort.signal}).then(r => {
        if (!r.ok) throw Error('Missing board')
        return r.text()
      }), ready, loadTerminal()
    ])
    if (current !== session) return
    clearTimeout(current.timer)
    byId('cover').hidden = true
    host.hidden = pause.hidden = restart.hidden = false
    const term = current.term = new Terminal({cols:83, rows:35, scrollback:0, disableStdin:true,
      theme: {background:'#000000', black:'#000000'}
    })
    resize()
    term.open(host)
    term.write('\x1b[?25l' + board)
    for (const bytes of output) term.write(bytes)
    term.focus()
    setPaused(document.hidden)
  } catch { fail() }
}

host.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  if (!['q','a','w','s','r',' ','Escape'].includes(key)) return
  event.preventDefault()
  if (!event.repeat || /^[qaws]$/.test(key)) send(key)
}, true)
pause.onclick = () => send(' ')
restart.onclick = () => send('r')
stopButton.onclick = () => stop()
window.addEventListener('resize', resize)
window.addEventListener('pagehide', () => stop())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setPaused(true)
})
