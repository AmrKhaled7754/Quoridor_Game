from __future__ import annotations

from game.board import Board
from game.moves import apply_move, legal_moves
from game.rules import winner

from .heuristic import evaluate

WIN_SCORE = 10**6


def _search(board: Board, depth: int, me: int, stats: dict | None) -> int:
    """Return the minimax score of `board` from `me`'s point of view."""
    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1      

    won = winner(board)
    if won is not None:                                 
        return WIN_SCORE if won == me else -WIN_SCORE
    if depth == 0:                                     
        return evaluate(board, me)

    if board.turn == me:                                
        best = -WIN_SCORE - 1
        for move in legal_moves(board, board.turn):
            score = _search(apply_move(board, move), depth - 1, me, stats)
            if score > best:
                best = score
        return best

    best = WIN_SCORE + 1                                
    for move in legal_moves(board, board.turn):
        score = _search(apply_move(board, move), depth - 1, me, stats)
        if score < best:
            best = score
    return best


def get_best_move(board: Board, depth: int, stats: dict | None = None) -> tuple:
    """Return the best move for the player whose turn it is (plain Minimax)."""
    me = board.turn
    if stats is not None:
        stats["nodes"] = stats.get("nodes", 0) + 1     

    best_move = None
    best_score = -WIN_SCORE - 1
    for move in legal_moves(board, me):
        score = _search(apply_move(board, move), depth - 1, me, stats)
        if score > best_score:                          
            best_score = score
            best_move = move
    return best_move