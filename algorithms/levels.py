from __future__ import annotations

import random

from algorithms import alpha_beta, minimax
from algorithms.heuristic import H1, H2, H3
from game.board import Board
from game.moves import legal_moves, pawn_moves

LEVELS = ("beginner", "intermediate", "expert")
ALGORITHMS = {"alphabeta": alpha_beta, "minimax": minimax}
HEURISTICS = {"h1": H1, "h2": H2, "h3": H3}
LEVEL_DEPTH = {"beginner": 1, "intermediate": 2, "expert": 2}


def _search(board, depth, visited, algorithm, heuristic, stats):
    return ALGORITHMS[algorithm].get_best_move(
        board, depth, stats=stats, visited=visited, heuristic=HEURISTICS[heuristic])


def _beginner_move(board: Board, visited: set | None, search) -> tuple:
    # Weakest level: depth 1, and 45% of the time a random pawn step
    moves = [('move', pos) for pos in pawn_moves(board, board.turn)]
    if moves and random.random() < 0.45:
        return random.choice(moves)
    return search(LEVEL_DEPTH["beginner"])


def _intermediate_move(board: Board, visited: set | None, search) -> tuple:
    # Depth 1 with walls, with a small chance of a random move
    if random.random() < 0.12:
        return random.choice(legal_moves(board, board.turn))
    return search(LEVEL_DEPTH["intermediate"])


def get_ai_move(
    board: Board,
    level: str = "expert",
    visited: set | None = None,
    algorithm: str = "alphabeta",
    heuristic: str = "h2",
    stats: dict | None = None,
) -> tuple:
    if algorithm not in ALGORITHMS:
        raise ValueError(f"unknown algorithm: {algorithm!r}")
    if heuristic not in HEURISTICS:
        raise ValueError(f"unknown heuristic: {heuristic!r}")

    def search(depth):
        return _search(board, depth, visited, algorithm, heuristic, stats)

    if level == "beginner":
        return _beginner_move(board, visited, search)
    if level == "intermediate":
        return _intermediate_move(board, visited, search)
    if level == "expert":
        return search(LEVEL_DEPTH["expert"])
    raise ValueError(f"unknown level: {level!r}")