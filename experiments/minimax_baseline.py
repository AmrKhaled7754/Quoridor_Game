from __future__ import annotations

from typing import Callable

from game.board import Board
from game.moves import legal_moves, apply_move
from game.rules import winner


def _minimax(
    board: Board,
    depth: int,
    me: int,
    heuristic: Callable | None,
    stats: dict | None = None
) -> float:

    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    won = winner(board)

    if won is not None:
        if won == me:
            return 100000
        return -100000

    if depth == 0:
        if heuristic is None:
            return 0
        return heuristic(board, me)

    moves = legal_moves(board, board.turn)

    if board.turn == me:
        best_score = float("-inf")

        for move in moves:
            child = apply_move(board, move)

            score = _minimax(
                child,
                depth - 1,
                me,
                heuristic,
                stats
            )

            best_score = max(best_score, score)

        return best_score

    else:
        best_score = float("inf")

        for move in moves:
            child = apply_move(board, move)

            score = _minimax(
                child,
                depth - 1,
                me,
                heuristic,
                stats
            )

            best_score = min(best_score, score)

        return best_score


def get_best_move(
    board: Board,
    depth: int,
    heuristic: Callable | None = None,
    stats: dict | None = None
) -> tuple | None:

    me = board.turn

    best_score = float("-inf")
    best_move = None

    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    moves = legal_moves(board, me)

    for move in moves:
        child = apply_move(board, move)

        score = _minimax(
            child,
            depth - 1,
            me,
            heuristic,
            stats
        )

        if score > best_score:
            best_score = score
            best_move = move

    return best_move