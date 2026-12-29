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

## 3. Optimization 1 — Incremental Rendering

**Date:** December 28, 2026

### Objective

Reduce rendering overhead by updating only the cells whose
visual state has changed since the previous frame.

### Implementation

The original renderer traversed the entire backing array,
redrawing all 2,511 cells on every frame regardless of
whether their contents had changed.

The optimized implementation separates rendering into
several functions with distinct responsibilities.

| Function                | Responsibility                                             |
| ----------------------- | ---------------------------------------------------------- |
| `render()`              | Full-screen rendering during initialization and restart    |
| `render_cell()`         | Determine cell appearance and draw at absolute coordinates |
| `render_delta()`        | Redraw the previous and current ball positions             |
| `render_paddle_delta()` | Redraw the departing and arriving paddle edges             |
| `timed_render()`        | Instrument rendering performance                           |

ANSI cursor positioning allows individual cells to be
updated directly without traversing the entire board.

The backing array remains the source of truth for dynamic
game state. Static elements, including borders and the
center net, are determined procedurally during rendering.

### Rendering Complexity

| Event                   | Original cells drawn | Optimized cells drawn |
| ----------------------- | -------------------: | --------------------: |
| Initialization          |                2,511 |                 2,511 |
| Ball movement           |                2,511 |                     2 |
| Paddle movement         |                2,511 |                     2 |
| Blocked paddle movement |                2,511 |                     0 |
| Restart                 |                2,511 |                 2,511 |

For ordinary movement, rendering complexity was reduced
from O(W × H) to O(1), where W and H represent the width
and height of the game board.

This represents a 99.92% reduction in cell updates during
ordinary movement.

### Test Environment

Identical to the original WSL2 baseline in Section 1.

### Methodology

- Five independent runs of 100 rendered frames each.
- No user input during gameplay.
- Identical instrumentation and logging configuration.
- Initial full-screen rendering included in measurements.
- Game tick interval unchanged at 100 ms.

### Results

| Run | Min (ms) | Max (ms) | Avg (ms) |
| --: | -------: | -------: | -------: |
|   1 |    0.107 |  122.414 |    1.517 |
|   2 |    0.106 |  122.124 |    1.450 |
|   3 |    0.100 |  119.729 |    1.500 |
|   4 |    0.106 |  121.238 |    1.515 |
|   5 |    0.068 |  120.409 |    1.518 |

### Before and After Comparison

| Metric                          |  Original | Optimized |
| ------------------------------- | --------: | --------: |
| Total frames                    |       500 |       500 |
| Average render time             |  89.67 ms |   1.50 ms |
| Minimum render time             |  66.66 ms |  0.068 ms |
| Maximum render time             | 123.60 ms | 122.41 ms |
| Tick budget consumed            |    89.67% |     1.50% |
| Average time remaining per tick |  10.33 ms |  98.50 ms |

### Performance Improvement

| Metric                            | Improvement |
| --------------------------------- | ----------: |
| Average render time reduction     |      98.33% |
| Rendering speedup                 |       59.8× |
| Cell updates avoided per movement |       2,509 |
| Reduction in cell updates         |      99.92% |

### Estimated Steady-State Performance

Each run includes one initial full-screen render. The
maximum render time recorded during each run is consistent
with the expected cost of this operation.

Assuming the slowest frame in each run corresponds to
initialization, excluding those five frames produces the
following estimate.

| Metric                          | Estimated value |
| ------------------------------- | --------------: |
| Incremental frames              |             495 |
| Average incremental render time |        0.291 ms |
| Rendering speedup over baseline |            308× |
| Tick budget consumed            |          0.291% |

These figures are estimates. Initialization and incremental
rendering were not independently instrumented.

### Observations

Incremental rendering substantially reduced the computational
cost of updating the terminal while preserving the existing
game mechanics and fixed tick interval.

The optimization does not intentionally increase gameplay
speed. Ball movement remains governed by the independent
100 ms tick generator.

The reduction in rendering overhead provides additional
capacity for input processing, game logic, and future
features while reducing the likelihood of queued events
accumulating between frames.

Maximum render time remains largely unchanged because
initialization still requires a complete redraw.

The automated benchmark exercised ball movement. Paddle
movement was verified manually.

### Future Evaluation

- Repeat the optimized benchmark in the cloud Linux environment.
- Evaluate performance under WebAssembly using an emulated
  Linux environment and xterm.js.
- Determine whether the optimized Bash renderer is sufficiently
  responsive for browser-based gameplay without requiring a
  separate JavaScript rendering implementation.
