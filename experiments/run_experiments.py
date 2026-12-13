from __future__ import annotations

import csv
import random
import sys
import time
from pathlib import Path

import matplotlib.pyplot as plt

# Ensure project root is in sys.path so `game` and `algorithms` imports work cleanly
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from algorithms import alpha_beta as full_alpha_beta
from algorithms import minimax as full_minimax
from algorithms.heuristic import DEFAULT_MARGIN, evaluate_distance, evaluate, evaluate_blocking
from experiments import (
    minimax_alpha_beta,
    minimax_baseline,
)
from game.board import PLAYER_1, PLAYER_2, Board
from game.moves import apply_move, pawn_moves
from game.pathfinding import shortest_path_length
from game.rules import winner

PLOTS_DIR = ROOT_DIR / "docs" / "plots"
PLOTS_DIR.mkdir(parents=True, exist_ok=True)


# Registry of all 8 models to compare (Symmetric: 2 baselines + 3 Minimax + 3 Alpha-Beta).
# Both Minimax and Alpha-Beta agents use DEFAULT_MARGIN so the comparison is completely fair.
AGENTS = {
    "1. Minimax (No Heuristic)": lambda b, d, s: minimax_baseline.get_best_move(b, d, heuristic=None, stats=s),
    # NOTE: with no heuristic every leaf is 0, so almost everything is pruned. This row is
    # a best-case pruning bound, not a fair efficiency comparison; compare rows 3-5 with 6-8.
    "2. Alpha-Beta (No Heuristic)": lambda b, d, s: minimax_alpha_beta.get_best_move(b, d, stats=s),
    "3. Minimax + H1 (Distance)": lambda b, d, s: full_minimax.get_best_move(b, d, stats=s, heuristic=evaluate_distance, margin=DEFAULT_MARGIN),
    "4. Minimax + H2 (Dist+Walls)": lambda b, d, s: full_minimax.get_best_move(b, d, stats=s, heuristic=evaluate, margin=DEFAULT_MARGIN),
    "5. Minimax + H3 (Blocking)": lambda b, d, s: full_minimax.get_best_move(b, d, stats=s, heuristic=evaluate_blocking, margin=DEFAULT_MARGIN),
    "6. Alpha-Beta + H1 (Distance)": lambda b, d, s: full_alpha_beta.get_best_move(b, d, stats=s, heuristic=evaluate_distance, margin=DEFAULT_MARGIN),
    "7. Alpha-Beta + H2 (Dist+Walls)": lambda b, d, s: full_alpha_beta.get_best_move(b, d, stats=s, heuristic=evaluate, margin=DEFAULT_MARGIN),
    "8. Alpha-Beta + H3 (Blocking)": lambda b, d, s: full_alpha_beta.get_best_move(b, d, stats=s, heuristic=evaluate_blocking, margin=DEFAULT_MARGIN),
}


def build_benchmark_boards() -> list[Board]:
    """Create 3 representative board states (early, mid-game with walls, late-game)."""
    b1 = Board()  # Initial board

    b2 = Board()  # Mid-game with walls placed
    b2 = apply_move(b2, ("move", (7, 4)))
    b2 = apply_move(b2, ("move", (1, 4)))
    b2 = apply_move(b2, ("wall", (2, 4, "H")))
    b2 = apply_move(b2, ("wall", (6, 3, "H")))
    b2 = apply_move(b2, ("move", (6, 4)))
    b2 = apply_move(b2, ("move", (1, 3)))

    b3 = Board()  # Closer to goal with more walls
    b3 = apply_move(b3, ("move", (7, 4)))
    b3 = apply_move(b3, ("move", (1, 4)))
    b3 = apply_move(b3, ("wall", (2, 3, "H")))
    b3 = apply_move(b3, ("wall", (2, 5, "H")))
    b3 = apply_move(b3, ("wall", (5, 4, "V")))
    b3 = apply_move(b3, ("move", (6, 4)))
    b3 = apply_move(b3, ("move", (2, 2)))
    return [b1, b2, b3]


def greedy_shortest_path_bot(board: Board) -> tuple:
    """Reference opponent that always steps along its shortest BFS path."""
    me = board.turn
    goal = board.goal_row[me]
    moves = [("move", pos) for pos in pawn_moves(board, me)]
    best_move = moves[0]
    best_dist = float("inf")
    for m in moves:
        child = apply_move(board, m)
        d = shortest_path_length(child, child.pawns[me], goal)
        if d is not None and d < best_dist:
            best_dist = d
            best_move = m
    return best_move


def play_match(agent_fn, depth: int, agent_side: int, max_turns: int = 80,
               opening_plies: int = 4) -> tuple[int | None, int]:
    """Play a single match between `agent_fn` and `greedy_shortest_path_bot`.

    Both agents are deterministic, so the first `opening_plies` plies are random pawn
    moves (seeded by the caller); otherwise every game per side would be identical.
    """
    board = Board()
    turns = 0
    for _ in range(opening_plies):
        board = apply_move(board, ("move", random.choice(pawn_moves(board, board.turn))))
        turns += 1
    while winner(board) is None and turns < max_turns:
        if board.turn == agent_side:
            move = agent_fn(board, depth, None)
        else:
            move = greedy_shortest_path_bot(board)
        if move is None:
            break
        board = apply_move(board, move)
        turns += 1
    return winner(board), turns


def run_all_experiments() -> list[dict]:
    boards = build_benchmark_boards()
    results: list[dict] = []

    print("Running benchmarks (This may take 3743854 minutes)...\n")

    for name, agent_fn in AGENTS.items():
        # 1. Measure Speed & Nodes at Depth 1 and Depth 2
        metrics_by_depth = {}
        for d in (1, 2):
            total_time_ms = 0.0
            total_nodes = 0
            for b in boards:
                stats: dict = {}
                t0 = time.perf_counter()
                agent_fn(b, d, stats)
                dt_ms = (time.perf_counter() - t0) * 1000.0
                total_time_ms += dt_ms
                total_nodes += stats.get("nodes", 0)

            metrics_by_depth[d] = {
                "avg_time_ms": round(total_time_ms / len(boards), 2),
                "avg_nodes": round(total_nodes / len(boards), 1),
            }

        # 2. Measure Solution Quality (6 games at depth=2: 3 as P1, 3 as P2)
        wins = 0
        total_games = 6
        win_turns: list[int] = []
        for g in range(total_games):
            random.seed(42 + g)
            side = PLAYER_1 if g % 2 == 0 else PLAYER_2
            w, turns = play_match(agent_fn, depth=2, agent_side=side)
            if w == side:
                wins += 1
                win_turns.append(turns)

        win_rate = round((wins / total_games) * 100.0, 1)
        avg_moves_to_win = round(sum(win_turns) / len(win_turns), 1) if win_turns else 0.0

        row = {
            "Algorithm": name,
            "Nodes_D1": metrics_by_depth[1]["avg_nodes"],
            "Time_ms_D1": metrics_by_depth[1]["avg_time_ms"],
            "Nodes_D2": metrics_by_depth[2]["avg_nodes"],
            "Time_ms_D2": metrics_by_depth[2]["avg_time_ms"],
            "Win_Rate_Pct": win_rate,
            "Avg_Moves_To_Win": avg_moves_to_win,
        }
        results.append(row)
        print(f"Done: {name} -> D2 Nodes={row['Nodes_D2']}, D2 Time={row['Time_ms_D2']}ms, WinRate={win_rate}%")

    return results


def save_csv(results: list[dict]) -> Path:
    csv_path = PLOTS_DIR / "results_summary.csv"
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(results[0].keys()))
        writer.writeheader()
        writer.writerows(results)
    return csv_path


def generate_plots(results: list[dict]) -> None:
    short_labels = [
        "Minimax\n(No Heur.)",
        "Alpha-Beta\n(No Heur.)",
        "Minimax\n+ H1",
        "Minimax\n+ H2",
        "Minimax\n+ H3",
        "Alpha-Beta\n+ H1",
        "Alpha-Beta\n+ H2",
        "Alpha-Beta\n+ H3",
    ]
    custom_colors = [
        "#c9ada7",  # 1. Minimax only
        "#a3b18a",  # 2. Alpha-Beta only
        "#9a8c98",  # 3. Minimax + H1
        "#4a4e69",  # 4. Minimax + H2
        "#22223b",  # 5. Minimax + H3
        "#588157",  # 6. Alpha-Beta + H1
        "#3a5a40",  # 7. Alpha-Beta + H2
        "#344e41",  # 8. Alpha-Beta + H3
    ]
    x = range(len(results))

    # Plot 1: Nodes Visited at Depth 2 (Log Scale + ylim headroom)
    nodes_d2 = [r["Nodes_D2"] for r in results]
    plt.figure(figsize=(11, 6.5))
    bars = plt.bar(x, nodes_d2, color=custom_colors)
    plt.yscale("log")
    plt.ylim(top=max(nodes_d2) * 2.5)
    plt.xticks(x, short_labels)
    plt.ylabel("Average Nodes Visited (Log Scale)")
    plt.title("Search Efficiency: Nodes Visited per Move (Depth = 2)")
    plt.grid(axis="y", linestyle="--", alpha=0.5)
    for bar, val in zip(bars, nodes_d2):
        plt.text(bar.get_x() + bar.get_width() / 2, val * 1.15, f"{int(val)}", ha="center", va="bottom", fontsize=9, fontweight="bold")
    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "1_nodes_visited_d2.png", dpi=300)
    plt.close()

    # Plot 2: Execution Time per Move (Depth 1 vs Depth 2)
    time_d1 = [r["Time_ms_D1"] for r in results]
    time_d2 = [r["Time_ms_D2"] for r in results]
    width = 0.36
    plt.figure(figsize=(11, 6.2))
    plt.bar([i - width / 2 for i in x], time_d1, width=width, label="Depth = 1", color="#9a8c98")
    plt.bar([i + width / 2 for i in x], time_d2, width=width, label="Depth = 2", color="#3a5a40")
    plt.ylim(0, max(time_d2) * 1.18)
    plt.xticks(x, short_labels)
    plt.ylabel("Average Decision Time (ms)")
    plt.title("Search Speed: Average Execution Time per Move (Depth 1 vs Depth 2)")
    plt.legend()
    plt.grid(axis="y", linestyle="--", alpha=0.5)
    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "2_execution_time_comparison.png", dpi=300)
    plt.close()

    # Plot 3: Solution Quality (Win Rate %)
    win_rates = [r["Win_Rate_Pct"] for r in results]
    plt.figure(figsize=(11, 6.2))
    bars = plt.bar(x, win_rates, color=custom_colors)
    plt.ylim(0, 118)
    plt.xticks(x, short_labels)
    plt.ylabel("Win Rate (%)")
    plt.title("Solution Quality: Win Rate Against Shortest-Path Baseline (Depth = 2)")
    plt.grid(axis="y", linestyle="--", alpha=0.5)
    for bar, val in zip(bars, win_rates):
        plt.text(bar.get_x() + bar.get_width() / 2, val + 2, f"{val}%", ha="center", va="bottom", fontsize=9, fontweight="bold")
    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "3_win_rate_quality.png", dpi=300)
    plt.close()
    

if __name__ == "__main__":
    data = run_all_experiments()
    csv_file = save_csv(data)
    generate_plots(data)
    print(f"\nSaved CSV table to: {csv_file}")
    print(f"Saved 3 plots inside: {PLOTS_DIR}")