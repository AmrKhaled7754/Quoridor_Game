from __future__ import annotations

import random

from algorithms import alpha_beta
from game.board import Board
from game.moves import legal_moves, pawn_moves

LEVELS = ("beginner", "intermediate", "expert")


def _beginner_move(board: Board, visited: set | None) -> tuple:
    # Mostly moves the pawn, occasionally plays a random step
    moves = [('move', pos) for pos in pawn_moves(board, board.turn)]
    if moves and random.random() < 0.45:
        return random.choice(moves)
    return alpha_beta.get_best_move(board, depth=1, visited=visited)


def _intermediate_move(board: Board, visited: set | None) -> tuple:
    # Looks 1 step ahead with walls, with a small chance of a random move
    if random.random() < 0.15:
        return random.choice(legal_moves(board, board.turn))
    return alpha_beta.get_best_move(board, depth=1, visited=visited)


def get_ai_move(
    board: Board,
    level: str = "expert",
    visited: set | None = None,
) -> tuple:
    if level == "beginner":
        return _beginner_move(board, visited)
    if level == "intermediate":
        return _intermediate_move(board, visited)
    if level == "expert":
        return alpha_beta.get_best_move(board, depth=2, visited=visited)
    raise ValueError(f"unknown level: {level!r}")