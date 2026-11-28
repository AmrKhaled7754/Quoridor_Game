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



# Test cases
if __name__ == "__main__":
    from game.board import PLAYER_1, PLAYER_2

    b = Board()
    stats: dict = {}
    move = get_best_move(b, depth=2, stats=stats)
    assert move in legal_moves(b, PLAYER_1)
    assert stats["nodes"] > 1
    assert b.pawns[PLAYER_1] == (8, 4) and b.turn == PLAYER_1

    # Immediate winning move
    b_win = Board()
    b_win.pawns[PLAYER_1] = (1, 4)
    b_win.pawns[PLAYER_2] = (0, 0)
    assert get_best_move(b_win, depth=2) == ("move", (0, 4))

    # Defensive wall when opponent is 1 step from winning
    b_def = Board()
    b_def.pawns[PLAYER_1] = (8, 0)
    b_def.pawns[PLAYER_2] = (7, 4)
    defensive_move = get_best_move(b_def, depth=2)
    assert defensive_move[0] == "wall"

    print("All tests passed!")
    
    
    
    
# midterm question
if __name__ == "__main__":
    import algorithms.alpha_beta as ab
    from game.board import PLAYER_1, PLAYER_2

    class Node:
        def __init__(self, name: str, turn: int) -> None:
            self.name = name
            self.turn = turn

    tree = {
        "ROOT": ["Branch 1", "Branch 2", "Branch 3"],
        "Branch 1": ["L1", "L2"],
        "Branch 2": ["L3", "L4"],
        "Branch 3": ["L5", "L6"],
    }
    leaves = {"L1": 6, "L2": 2, "L3": 5, "L4": 9, "L5": 3, "L6": 8}
    visited_leaves: list[int] = []

    ab.legal_moves = lambda bd, p: tree[bd.name]
    ab.apply_move = lambda bd, m: Node(m, PLAYER_2 if bd.turn == PLAYER_1 else PLAYER_1)
    ab.winner = lambda bd: None

    def fake_eval(bd: Node, me: int) -> int:
        visited_leaves.append(leaves[bd.name])
        return leaves[bd.name]

    ab.evaluate = fake_eval

    stats: dict = {}
    best = ab.get_best_move(Node("ROOT", PLAYER_1), depth=2, stats=stats)  # type: ignore

    pruned_count = 10 - stats["nodes"]
    pruned_values = [v for v in leaves.values() if v not in visited_leaves]

    print("18) Best initial move:", best)
    print("19) Pruned nodes count:", pruned_count, f"(visited {stats['nodes']}/10)")
    print("20) Pruned leaf value:", pruned_values)

    assert best == "Branch 2"
    assert pruned_count == 1
    assert pruned_values == [8]
    print("\nMidterm question matched 100%!")