from __future__ import annotations

from game.board import Board, other
from game.pathfinding import shortest_path_length

W_PATH, W_WALLS = 10, 2


def evaluate(board: Board, player: int) -> int:
    opp = other(player)
    my_d = shortest_path_length(board, board.pawns[player], board.goal_row[player])
    opp_d = shortest_path_length(board, board.pawns[opp], board.goal_row[opp])

    if board.turn == player:
        my_d -= 1
    else:
        opp_d -= 1

    score = (opp_d - my_d) * W_PATH
    score += (board.walls_left[player] - board.walls_left[opp]) * W_WALLS
    return score
