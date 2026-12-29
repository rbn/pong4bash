# pong4bash

A two-player terminal game in Bash. The ball advances on a 100 ms clock.
Each paddle move redraws only its two changing edges. The first frame draws
the whole board in a single terminal print.

## Play locally

Use Bash 5 or later in a UTF-8 terminal at least 81 columns wide and 35 rows
high. Run `./pong`. Move the left paddle with **Q / A** and the right with
**W / S**. Press **Space** to pause, **R** after a miss, or **Esc** to exit.

## Inside the browser

Launch starts a Linux guest in a dedicated worker using v86 and WebAssembly.
The saved session starts at the first frame. Bash still decides collisions,
movement and what to draw. The browser sends key presses and ticks over a
serial console and xterm.js displays the resulting terminal output. Slow
devices can skip ticks. Returning to a hidden tab requires resuming the game.
Stop or leave the page to release the VM.

[Source and browser build instructions](https://github.com/rbn/pong4bash/tree/main/web)

## Benchmark notes

The tables below measure Bash rendering in a terminal. Browser startup also
depends on network speed and VM restore time. For the native benchmark run
`./pong -d` without pressing keys. After 100 frames, check
`tail -1 /tmp/pong-debug.log`.

