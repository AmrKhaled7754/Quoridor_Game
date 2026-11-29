from __future__ import annotations

from game.board import Board, PLAYER_1, PLAYER_2
from game.walls import add_wall
from game.moves import pawn_moves, wall_moves, legal_moves, apply_move


def make_board(p1, p2) -> Board:
    b = Board()
    b.pawns[PLAYER_1], b.pawns[PLAYER_2] = p1, p2
    return b


def test_start_position_counts():
    b = Board()
    assert set(pawn_moves(b, PLAYER_1)) == {(7, 4), (8, 3), (8, 5)}
    assert set(pawn_moves(b, PLAYER_2)) == {(1, 4), (0, 3), (0, 5)}
    assert len(wall_moves(b, PLAYER_1)) == 128
    assert len(legal_moves(b, PLAYER_1)) == 131


def test_legal_moves_order():
    moves = legal_moves(Board(), PLAYER_1)
    assert moves[:3] == [('move', (7, 4)), ('move', (8, 3)), ('move', (8, 5))]
    assert moves[3] == ('wall', (0, 0, 'H')) and moves[4] == ('wall', (0, 0, 'V'))


def test_wall_blocks_pawn_move():
    b = Board()
    add_wall(b, (7, 4, 'H'))                      # between (8,4) and (7,4)
    assert set(pawn_moves(b, PLAYER_1)) == {(8, 3), (8, 5)}


def test_straight_jump():
    b = make_board((4, 4), (3, 4))
    assert set(pawn_moves(b, PLAYER_1)) == {(2, 4), (4, 3), (4, 5), (5, 4)}


def test_side_moves_when_jump_is_blocked_by_wall():
    b = make_board((4, 4), (3, 4))
    add_wall(b, (2, 3, 'H'))                      # wall behind the opponent
    assert set(pawn_moves(b, PLAYER_1)) == {(5, 4), (4, 3), (4, 5), (3, 3), (3, 5)}


def test_side_moves_when_jump_is_blocked_by_board_edge():
    b = make_board((1, 4), (0, 4))
    assert set(pawn_moves(b, PLAYER_1)) == {(2, 4), (1, 3), (1, 5), (0, 3), (0, 5)}


def test_no_wall_moves_without_walls_left():
    b = Board()
    b.walls_left[PLAYER_1] = 0
    assert wall_moves(b, PLAYER_1) == []


def test_apply_pawn_move():
    b = Board()
    nb = apply_move(b, ('move', (7, 4)))
    assert nb.pawns[PLAYER_1] == (7, 4) and nb.turn == PLAYER_2
    assert nb.walls_left == {PLAYER_1: 10, PLAYER_2: 10}
    assert b.pawns[PLAYER_1] == (8, 4) and b.turn == PLAYER_1     # original untouched


def test_apply_wall_move():
    b = Board()
    nb = apply_move(b, ('wall', (3, 3, 'H')))
    assert (3, 3, 'H') in nb.walls and nb.is_blocked((3, 3), (4, 3))
    assert nb.walls_left == {PLAYER_1: 9, PLAYER_2: 10} and nb.turn == PLAYER_2
    assert b.walls == set() and b.blocked == set() and b.walls_left[PLAYER_1] == 10