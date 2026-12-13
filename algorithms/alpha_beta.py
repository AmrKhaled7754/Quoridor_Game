from __future__ import annotations

from typing import Callable

from game.board import Board
from game.moves import legal_moves, apply_move
from game.pathfinding import shortest_path_length
from game.rules import winner
from .heuristic import evaluate, terminal_score, DEFAULT_MARGIN

TERMINAL = 10**5  # any score at or above this means a forced win/loss


def position_key(board: Board) -> tuple:
    return (
        tuple(sorted(board.pawns.items())),
        frozenset(board.walls),
        board.turn,
        tuple(sorted(board.walls_left.items())),
    )


def _alpha_beta(
    board: Board, depth: int, alpha: float, beta: float, me: int, stats: dict | None,
    heuristic: Callable = evaluate,
) -> float:
    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    won = winner(board)
    if won is not None:
        return terminal_score(board, me, won, depth)

    if depth == 0:
        return heuristic(board, me)

    moves = legal_moves(board, board.turn)

    if board.turn == me:
        value = float("-inf")
        for move in moves:
            child = apply_move(board, move)
            score = _alpha_beta(child, depth - 1, alpha, beta, me, stats, heuristic)
            value = max(value, score)
            alpha = max(alpha, value)
            if alpha >= beta:
                if stats is not None:
                    stats["prunes"] = stats.get("prunes", 0) + 1
                break
        return value

    value = float("inf")
    for move in moves:
        child = apply_move(board, move)
        score = _alpha_beta(child, depth - 1, alpha, beta, me, stats, heuristic)
        value = min(value, score)
        beta = min(beta, value)
        if alpha >= beta:
            if stats is not None:
                stats["prunes"] = stats.get("prunes", 0) + 1
            break
    return value


def get_best_move(
    board: Board,
    depth: int,
    stats: dict | None = None,
    visited: set | None = None,
    margin: int = DEFAULT_MARGIN,
    heuristic: Callable = evaluate,
) -> tuple:
    me = board.turn
    beta = float("inf")
    best_score = float("-inf")
    scored: list[tuple[float, tuple]] = []

    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    for move in legal_moves(board, me):
        child = apply_move(board, move)
        alpha = best_score - margin - 1 if best_score > -TERMINAL else best_score - 1
        score = _alpha_beta(child, depth - 1, alpha, beta, me, stats, heuristic)
        scored.append((score, move))
        if score > best_score:
            best_score = score

    if not scored:
        return None

    exact = [(s, m) for s, m in scored if s == best_score]
    if abs(best_score) >= TERMINAL or any(m[0] == "wall" for _, m in exact):
        candidates = exact
    else:
        candidates = [(s, m) for s, m in scored
                      if m[0] == "move" and s >= best_score - margin]

    if len(candidates) == 1:
        return candidates[0][1]

    def tie_key(item: tuple[float, tuple]) -> tuple:
        s, m = item
        child = apply_move(board, m)
        dist = shortest_path_length(child, child.pawns[me], child.goal_row[me])
        repeated = 1 if (visited is not None and position_key(child) in visited) else 0
        return (repeated, -s, dist)

    return min(candidates, key=tie_key)[1]