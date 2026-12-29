# Browser build

From this directory on Linux, use Node 22 or 24, npm, Python 3, GNU tar, coreutils and zstd.

```sh
bash build.sh
python3 -m http.server 8080 --directory out
```

Open http://localhost:8080/. To run the smoke test, install Playwright in a Python virtual environment, run `python -m playwright install chromium`, then `python test.py`.

## How it works

The build verifies the external-sandbox-v86 archive before selecting its Alpine i386 kernel, firmware and a subset of its initramfs. The guest has no network relay, shared host directory or general shell prompt. Always build snapshots from clean release inputs. Never capture an interactive VM containing secrets.

The browser adapter sources the native game and replaces only its FIFO event reader. The guest prints ASCII 30 when waiting for an event. The build stops there and saves both the terminal bytes and a compressed VM snapshot. Keep the state and v86 runtime from the same build together.

On launch a worker restores the snapshot. It sends a dot for each tick and limits pending input while Bash is busy. ASCII 29 signals exit. Space pauses the browser clock. Stop, Esc and pagehide terminate the worker. All movement and drawing remain in Bash.

## Release

PRs build a downloadable preview without the site credential. Before the first release, configure the GitHub environment `web` with `WEB_PUBLISH_TOKEN`, a fine-grained token limited to Contents read/write for rbn/nymanr.com. Restrict publishing to protected release tags and trusted main runs. Review third-party notices and corresponding source availability before distribution.

After merging, tag the reviewed main commit with a new version such as `v0.1.0`. The workflow builds, exercises Chromium, and pushes only public/pong4bash/0.1.0/ into the site repository on main. That push starts the existing Azure workflow. The site adds project navigation and renders the README and benchmark notes. Existing versions are immutable. Manual dispatch defaults to a dry run against an existing tag.
