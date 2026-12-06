from __future__ import annotations

from game.board import Board
from game.moves import legal_moves, apply_move
from game.rules import winner


def _alpha_beta(
    board: Board,
    depth: int,
    alpha: float,
    beta: float,
    me: int,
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
        return 0

    moves = legal_moves(board, board.turn)

    if board.turn == me:
        best_score = float("-inf")

        for move in moves:
            child = apply_move(board, move)

            score = _alpha_beta(
                child,
                depth - 1,
                alpha,
                beta,
                me,
                stats
            )

            best_score = max(best_score, score)
            alpha = max(alpha, best_score)

            if alpha >= beta:
                if stats is not None:
                    stats["prunes"] = stats.get("prunes", 0) + 1
                break

        return best_score

    else:
        best_score = float("inf")

        for move in moves:
            child = apply_move(board, move)

            score = _alpha_beta(
                child,
                depth - 1,
                alpha,
                beta,
                me,
                stats
            )

            best_score = min(best_score, score)
            beta = min(beta, best_score)

            if alpha >= beta:
                if stats is not None:
                    stats["prunes"] = stats.get("prunes", 0) + 1
                break

        return best_score


def get_best_move(
    board: Board,
    depth: int,
    stats: dict | None = None
) -> tuple | None:

    me = board.turn

    best_score = float("-inf")
    best_move = None
    alpha = float("-inf")
    beta = float("inf")

    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    moves = legal_moves(board, me)

    for move in moves:
        child = apply_move(board, move)

        score = _alpha_beta(
            child,
            depth - 1,
            alpha,
            beta,
            me,
            stats
        )

        if score > best_score:
            best_score = score
            best_move = move

        alpha = max(alpha, best_score)

    return best_move