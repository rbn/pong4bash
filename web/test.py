"""Smoke test the built demo. Playwright Chromium must be installed."""
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

handler = partial(SimpleHTTPRequestHandler, directory='out')
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page()
    page.set_default_timeout(45000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    assert not page.workers
    assert not page.evaluate("""performance.getEntriesByType('resource')
        .some(r => /wasm|state.bin|xterm|v86|board.txt/.test(r.name))""")
    start = time.monotonic()
    page.click('#launch')
    page.wait_for_function("session?.term?.buffer.active.getLine(0)?.getCell(0)?.getChars()==='█'")
    print('First board (s)', round(time.monotonic()-start, 3), flush=True)
    page.evaluate("""() => {
        window.moves = []
        const term = session.term
        const write = term.write.bind(term)
        term.write = (data, cb) => {
            moves.push(performance.now())
            write(data, cb)
        }
    }""")
    page.wait_for_function('moves.length >= 40')
    print('Updates/sec after warmup', page.evaluate('30000/(moves[39]-moves[9])'), flush=True)
    for key, x, y in [('q', 0, 11), ('s', 80, 18)]:
        start = time.monotonic()
        page.keyboard.press(key)
        page.wait_for_function(f"session.term.buffer.active.getLine({y}).getCell({x}).getChars()==='█'",timeout=4000)
        print(key, 'response (ms)', round((time.monotonic()-start)*1000), flush=True)
    page.keyboard.press('Space')
    page.wait_for_function('session.paused',timeout=2000)
    page.wait_for_timeout(400)
    count = page.evaluate('moves.length')
    page.wait_for_timeout(400)
    assert page.evaluate('moves.length') == count
    page.click('#restart')
    page.wait_for_function("session.term.buffer.active.getLine(11).getCell(0).getChars()!=='█'",timeout=6000)
    page.keyboard.press('Escape')
    page.locator('#launch').wait_for(state='visible',timeout=3000)
    page.click('#launch')
    page.locator('#pause').wait_for(state='visible')
    page.click('#stop')
    assert page.evaluate('!session') and not errors, errors
    browser.close()
