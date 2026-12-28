# pong4bash Performance Benchmarks

## 1. Baseline — Full-Screen Rendering

**Date:** December 27, 2026

### Test Environment

- Platform: WSL2 / Ubuntu
- Shell: Bash
- Terminal multiplexer: tmux
- Board dimensions: 81 × 31 (2,511 cells)
- Game tick interval: 100 ms

### Methodology

- Five independent runs of 100 rendered frames each.
- No user input during gameplay.
- Instrumentation enabled using the `-d` flag.
- Render duration measured using Bash's `EPOCHREALTIME`.
- Statistics accumulated in memory and logged upon exit.
- No live log monitoring during testing.

### Results

| Run | Min (ms) | Max (ms) | Avg (ms) |
| --: | -------: | -------: | -------: |
|   1 |    73.15 |   122.57 |    91.13 |
|   2 |    68.73 |   123.60 |    90.30 |
|   3 |    67.74 |   112.26 |    88.79 |
|   4 |    66.66 |   122.93 |    88.64 |
|   5 |    69.20 |   113.38 |    89.50 |

### Summary

| Metric                  |     Value |
| ----------------------- | --------: |
| Total frames            |       500 |
| Average render time     |  89.67 ms |
| Minimum render time     |  66.66 ms |
| Maximum render time     | 123.60 ms |
| Theoretical maximum FPS |     11.15 |
| Tick budget consumed    |    89.67% |

### Observations

The renderer redraws all 2,511 cells on every frame,
regardless of how many cells have changed.

Rendering consumes approximately 90% of the available
tick budget on average. Individual frames occasionally
exceed the 100 ms tick interval.

### Proposed Optimization

Implement incremental rendering by updating only cells
whose visual state has changed since the previous frame.
