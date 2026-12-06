from game.board import Board
from experiments.minimax_baseline import get_best_move
from algorithms.heuristic import evaluate_distance


def get_move(board: Board, depth: int, stats: dict | None = None):
    return get_best_move(
        board,
        depth,
        heuristic=evaluate_distance,
        stats=stats
    )