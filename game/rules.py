from __future__ import annotations

from .board import Board, Wall, PLAYER_1, PLAYER_2
from .walls import add_wall, remove_wall, overlaps_or_crosses
from .pathfinding import has_path


def is_wall_legal(board: Board, wall: Wall, player: int) -> bool:
    # Check whether a wall can legally be placed

    r, c, o = wall

    # 1. Check if the player has walls left
    if board.walls_left[player] <= 0:
        return False

    # 2. Check wall orientation and board boundaries
    if o not in ("H", "V"):
        return False

    if not (0 <= r <= 7 and 0 <= c <= 7):
        return False

    # 3. Check overlap or crossing with existing walls
    if overlaps_or_crosses(board, wall):
        return False

    # 4. Check the No-Trapping rule
    add_wall(board, wall)

    try:
        return has_path(board, PLAYER_1) and has_path(board, PLAYER_2)
    finally:
        remove_wall(board, wall)


def winner(board: Board) -> int | None:
    # Return the winner, or None if the game is still ongoing.

    for player in (PLAYER_1, PLAYER_2):
        if board.pawns[player][0] == board.goal_row[player]:
            return player

    return None