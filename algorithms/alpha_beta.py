from __future__ import annotations

from game.board import Board
from game.moves import legal_moves, apply_move
from game.rules import winner
from .heuristic import evaluate


def _alpha_beta(
    board: Board, depth: int, alpha: float, beta: float, me: int, stats: dict | None,
               ) -> float:
    """Recursively evaluate game states using Minimax with Alpha-Beta pruning."""
    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    won = winner(board)

    if won is not None:
        if won == me:
            return 10**6
        return -(10**6)

    if depth == 0:
        return evaluate(board, me)

    moves = legal_moves(board, board.turn)

    if board.turn == me:
        value = float("-inf")

        for move in moves:
            child = apply_move(board, move)

            score = _alpha_beta(
                child, depth - 1, alpha, beta, me, stats
            )

            value = max(value, score)
            alpha = max(alpha, value)

            if alpha >= beta:
                break

        return value

    else:
        value = float("inf")

        for move in moves:
            child = apply_move(board, move)

            score = _alpha_beta(
                child, depth - 1, alpha, beta, me, stats
            )

            value = min(value, score)
            beta = min(beta, value)

            if alpha >= beta:
                break

        return value


def get_best_move(
    board: Board, depth: int, stats: dict | None = None
                 ) -> tuple:
    """Return the optimal legal move for the current player at the given depth."""

    me = board.turn

    best_move = None
    best_score = float("-inf")

    alpha = float("-inf")
    beta = float("inf")

    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    moves = legal_moves(board, me)

    for move in moves:
        child = apply_move(board, move)

        score = _alpha_beta(
            child, depth - 1, alpha, beta, me, stats
        )

        if score > best_score:
            best_score = score
            best_move = move

        alpha = max(alpha, best_score)

    return best_move