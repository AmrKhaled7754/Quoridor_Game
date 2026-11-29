from __future__ import annotations

from game.board import Board, PLAYER_1, PLAYER_2
from game.pathfinding import shortest_path_length, has_path


def test_distance_on_empty_board():
    b = Board()
    assert shortest_path_length(b, (8, 4), 0) == 8
    assert shortest_path_length(b, (0, 4), 8) == 8
    assert shortest_path_length(b, (0, 2), 0) == 0
    assert has_path(b, PLAYER_1) is True


def test_pawns_are_ignored():
    b = Board()
    b.pawns[PLAYER_2] = (7, 4)
    assert shortest_path_length(b, (8, 4), 0) == 8


def test_none_when_blocked():
    b = Board()
    b.blocked.update({((8, 4), (7, 4)), ((8, 4), (8, 3)), ((8, 4), (8, 5))})
    assert shortest_path_length(b, (8, 4), 0) is None
    assert has_path(b, PLAYER_1) is False


def test_detour_when_one_side_blocked():
    b = Board()
    b.blocked.update({((8, 4), (7, 4)), ((7, 4), (8, 4))})   # only "up" is blocked
    assert shortest_path_length(b, (8, 4), 0) == 9           # 1 step sideways + 8 up
    assert has_path(b, PLAYER_1) is True


def test_other_player_not_affected():
    b = Board()
    b.blocked.update({((8, 4), (7, 4)), ((8, 4), (8, 3)), ((8, 4), (8, 5))})
    assert has_path(b, PLAYER_1) is False
    assert has_path(b, PLAYER_2) is True                     # P2 at (0,4) is free
    assert shortest_path_length(b, (0, 4), 8) == 8



def test_long_detour_around_a_barrier():
    b = Board()
    block_row_gap(b, 4, range(8))  # barrier with one gap at col 8
    assert shortest_path_length(b, (8, 0), 0) == 16  # 8 right + 8 up
    assert shortest_path_length(b, (8, 8), 0) == 8  # right under the gap: no detour
def block_row_gap(b: Board, row: int, cols) -> None:

    for c in cols:
        b.blocked.add(((row, c), (row + 1, c)))
        b.blocked.add(((row + 1, c), (row, c)))




