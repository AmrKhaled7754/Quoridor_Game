from __future__ import annotations

from game.board import Board, other
from game.pathfinding import shortest_path_length

W_PATH, W_WALLS = 10, 2



#THE FIRST FUNCTIONNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN (distance only)

def evaluate_distance(board: Board, player: int) -> int:
    """
    Evaluate the board based only on the distance
    between each player and their goal.
    """

    
    opp = other(player)

    my_d = shortest_path_length(
        board,
        board.pawns[player],
        board.goal_row[player]
    )

  
    opp_d = shortest_path_length(
        board,
        board.pawns[opp],
        board.goal_row[opp]
    )

    if board.turn == player:
        my_d -= 1
    else:
        opp_d -= 1

    score = (opp_d - my_d) * W_PATH

    return score




#THE SECOND FUNCTIONNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN(distance+walls)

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


def terminal_score(board: Board, me: int, won: int, depth: int) -> int:
    """Score a finished game for `me`.

    A win found earlier scores higher (`depth` is the plies still unused).
    A loss found later scores higher, and among losses the one that leaves
    `me` closest to its goal scores highest, so a lost position still
    makes progress instead of picking an arbitrary move.
    """
    if won == me:
        return 10**6 + depth
    remaining = shortest_path_length(board, board.pawns[me], board.goal_row[me])
    return -(10**6) - depth - remaining




#THE THIRD FUNCTIONNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN(Opponent Blocking)

def evaluate_blocking(board: Board, player: int) -> int:
    opp = other(player)

    wall_free_board = board.copy()
    wall_free_board.walls.clear()
    wall_free_board.blocked.clear()

    my_actual = shortest_path_length(
        board,
        board.pawns[player],
        board.goal_row[player]
    )

    opp_actual = shortest_path_length(
        board,
        board.pawns[opp],
        board.goal_row[opp]
    )

    my_free = shortest_path_length(
        wall_free_board,
        wall_free_board.pawns[player],
        wall_free_board.goal_row[player]
    )

    opp_free = shortest_path_length(
        wall_free_board,
        wall_free_board.pawns[opp],
        wall_free_board.goal_row[opp]
    )

    if None in (my_actual, opp_actual, my_free, opp_free):
        return 0

    my_detour = my_actual - my_free
    opp_detour = opp_actual - opp_free

    score = (opp_detour - my_detour) * W_PATH

    return score