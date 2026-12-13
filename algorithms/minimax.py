from __future__ import annotations

from typing import Callable

from game.board import Board
from game.moves import apply_move, legal_moves
from game.pathfinding import shortest_path_length
from game.rules import winner

from .heuristic import evaluate, terminal_score, DEFAULT_MARGIN
from .alpha_beta import position_key, TERMINAL


def _search(board: Board, depth: int, me: int, stats: dict | None,
            heuristic: Callable = evaluate) -> int:
    """Return the minimax score of `board` from `me`'s point of view."""
    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    won = winner(board)
    if won is not None:
        return terminal_score(board, me, won, depth)
    if depth == 0:
        return heuristic(board, me)

    if board.turn == me:
        best = float("-inf")
        for move in legal_moves(board, board.turn):
            best = max(best, _search(apply_move(board, move), depth - 1, me, stats, heuristic))
        return best

    best = float("inf")
    for move in legal_moves(board, board.turn):
        best = min(best, _search(apply_move(board, move), depth - 1, me, stats, heuristic))
    return best


def get_best_move(
    board: Board,
    depth: int,
    stats: dict | None = None,
    visited: set | None = None,
    margin: int = DEFAULT_MARGIN,
    heuristic: Callable = evaluate,
) -> tuple:
    """Plain Minimax with the same move selection as alpha_beta.get_best_move."""
    me = board.turn
    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1

    scored: list[tuple[float, tuple]] = []
    for move in legal_moves(board, me):
        score = _search(apply_move(board, move), depth - 1, me, stats, heuristic)
        scored.append((score, move))
    if not scored:
        return None

    best_score = max(s for s, _ in scored)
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