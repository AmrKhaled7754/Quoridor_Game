import algorithms.heuristic as h
import algorithms.alpha_beta as ab

from algorithms.heuristic import evaluate
from game.board import Board, PLAYER_1, PLAYER_2
from game.moves import apply_move


def test_golden_value_player_1():
    b = Board()
    assert evaluate(b, PLAYER_1) == 10


def test_golden_value_player_2():
    b = Board()
    assert evaluate(b, PLAYER_2) == -10


def test_after_one_pawn_step():
    b = Board()
    n = apply_move(b, ('move', (7, 4)))

    assert evaluate(n, PLAYER_1) == 0
    assert evaluate(n, PLAYER_2) == 0


def test_useless_wall():
    b = Board()
    n = apply_move(b, ('wall', (0, 0, 'H')))

    assert evaluate(n, PLAYER_1) == -12


def test_useful_wall():
    b = Board()
    b.pawns[PLAYER_2] = (0, 0)
    n = apply_move(b, ('wall', (0, 0, 'H')))

    assert evaluate(n, PLAYER_1) == 8


def test_weights_read_at_call_time(monkeypatch):
    monkeypatch.setattr(h, "W_PATH", 5)
    assert evaluate(Board(), PLAYER_1) == 5

    monkeypatch.setattr(h, "W_PATH", 10)
    monkeypatch.setattr(h, "W_WALLS", 100)

    n = apply_move(Board(), ('wall', (0, 0, 'H')))
    assert evaluate(n, PLAYER_1) == -110

    monkeypatch.setattr(h, "W_WALLS", 2)
    assert evaluate(Board(), PLAYER_1) == 10


# midterm question
if __name__ == "__main__":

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

    stats: dict = {}
    best = ab.get_best_move(
        Node("ROOT", PLAYER_1),  # type: ignore
        depth=2,
        stats=stats,
        heuristic=fake_eval,
    )

    pruned_count = 10 - stats["nodes"]
    pruned_values = [v for v in leaves.values() if v not in visited_leaves]

    print("18) Best initial move:", best)
    print("19) Pruned nodes count:", pruned_count, f"(visited {stats['nodes']}/10)")
    print("20) Pruned leaf value:", pruned_values)

    assert best == "Branch 2"
    assert pruned_count == 1
    assert pruned_values == [8]
    print("\nMidterm question matched 100%!")