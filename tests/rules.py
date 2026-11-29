from __future__ import annotations

from game.board import Board, PLAYER_1, PLAYER_2
from game.walls import add_wall
from game.rules import is_wall_legal, winner


def test_legal_wall_on_empty_board():
    assert is_wall_legal(Board(), (3, 3, 'H'), PLAYER_1) is True


def test_out_of_range_bad_orientation_and_no_walls_left():
    b = Board()
    assert is_wall_legal(b, (8, 0, 'H'), PLAYER_1) is False
    assert is_wall_legal(b, (0, -1, 'V'), PLAYER_1) is False
    assert is_wall_legal(b, (3, 3, 'X'), PLAYER_1) is False
    b.walls_left[PLAYER_1] = 0
    assert is_wall_legal(b, (3, 3, 'H'), PLAYER_1) is False


def test_overlap_and_cross_rejected():
    b = Board()
    add_wall(b, (3, 3, 'H'))
    for wall in [(3, 3, 'H'), (3, 3, 'V'), (3, 2, 'H'), (3, 4, 'H')]:
        assert is_wall_legal(b, wall, PLAYER_2) is False
    assert is_wall_legal(b, (3, 5, 'H'), PLAYER_2) is True


def test_no_trapping_rejects_wall_that_seals_a_player():
    b = Board()
    b.pawns[PLAYER_1] = (8, 8)
    add_wall(b, (6, 7, 'H'))                                 # roof of a 2x2 pocket
    assert is_wall_legal(b, (7, 6, 'V'), PLAYER_2) is False  # would close it


def test_no_trapping_allows_wall_when_a_path_remains():
    b = Board()
    b.pawns[PLAYER_1] = (8, 8)
    add_wall(b, (6, 7, 'H'))
    assert is_wall_legal(b, (7, 5, 'V'), PLAYER_2) is True


def test_board_is_unchanged_after_check():
    b = Board()
    b.pawns[PLAYER_1] = (8, 8)
    add_wall(b, (6, 7, 'H'))
    walls, blocked = set(b.walls), set(b.blocked)
    is_wall_legal(b, (7, 6, 'V'), PLAYER_2)       # rejected
    is_wall_legal(b, (3, 3, 'H'), PLAYER_2)       # accepted
    assert b.walls == walls and b.blocked == blocked


def test_winner():
    b = Board()
    assert winner(b) is None
    b.pawns[PLAYER_1] = (0, 3)
    assert winner(b) == PLAYER_1
    b.pawns[PLAYER_1] = (8, 0)                    # P1's start row is not its goal
    b.pawns[PLAYER_2] = (8, 5)
    assert winner(b) == PLAYER_2