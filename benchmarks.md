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

## 2. Secondary Baseline — Cloud Linux Environment

### Test Environment

- Platform: Cloud-hosted Linux (x86_64)
- Shell: GNU Bash 5.2.37
- Terminal: Pseudo-terminal (PTY)
- Terminal dimensions: 110 columns × 40 rows
- Terminal multiplexer: None
- Graphical rendering: None
- Git commit: `1158160`

### Methodology

The same unmodified source code and instrumentation were
used as in the original baseline. Five independent runs
of 100 frames each were executed without user input.

Terminal output was processed through a pseudo-terminal
and discarded without graphical display.

### Results

| Run | Min (ms) | Max (ms) | Avg (ms) |
| --: | -------: | -------: | -------: |
|   1 |    44.64 |    88.19 |    62.32 |
|   2 |    47.51 |    98.21 |    63.21 |
|   3 |    44.25 |    83.43 |    62.38 |
|   4 |    41.47 |    79.16 |    58.39 |
|   5 |    44.94 |    76.28 |    61.62 |

### Environment Comparison

| Metric                  | WSL2 + tmux | Cloud Linux |
| ----------------------- | ----------: | ----------: |
| Total frames            |         500 |         500 |
| Average render time     |    89.67 ms |    61.58 ms |
| Minimum render time     |    66.66 ms |    41.47 ms |
| Maximum render time     |   123.60 ms |    98.21 ms |
| Theoretical maximum FPS |       11.15 |       16.24 |
| Tick budget consumed    |      89.67% |      61.58% |

### Observations

Average render time was 31.3% lower in the cloud Linux
environment.

Differences in hardware, virtualization, terminal processing,
and system load prevent attributing the improvement to any
single factor.

Both environments demonstrate a substantial rendering cost
relative to the 100 ms game tick interval.

Future optimizations will be evaluated against each
environment's respective baseline to measure improvements
independently of environmental differences.
