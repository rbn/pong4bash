#!/bin/bash
# Only the packaged Linux guest runs this adapter.
source /pong
stty -echo -icanon min 1
read_event() {
  # Signal that the previous event is complete before waiting for another.
  printf '\036'
  IFS= read -rsn1 char || return 1
  action=input
  case "$char" in
    .) action=tick; char= ;;
    r) char=restart ;;
    ' ') char=space ;;
    $'\e') char=escape ;;
  esac
}
start_game
game_loop
