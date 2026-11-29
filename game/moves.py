from __future__ import annotations

from .board import Board, Position, other
from .rules import is_wall_legal
from .walls import add_wall

DIRECTIONS = ((-1, 0), (1, 0), (0, -1), (0, 1))     # up, down, left, right


def _step(pos: Position, direction: tuple[int, int]) -> Position:
    """Return the cell reached from `pos` by one step in `direction`."""
    return (pos[0] + direction[0], pos[1] + direction[1])


def pawn_moves(board: Board, player: int) -> list[Position]:
    """Cells the pawn of `player` can go to (normal, jump, or side move)."""
    me = board.pawns[player]
    opp = board.pawns[other(player)]
    result: list[Position] = []
    for d in DIRECTIONS:
        target = _step(me, d)
        if not Board.in_bounds(target) or board.is_blocked(me, target):
            continue
        if target != opp:                       # free cell: normal move
            result.append(target)
            continue
        behind = _step(opp, d)                  # opponent is on the target
        if Board.in_bounds(behind) and not board.is_blocked(opp, behind):
            result.append(behind)               # jump (no side moves)
            continue
        # jump impossible: move beside the opponent (negative side first)
        sides = ((0, -1), (0, 1)) if d[0] != 0 else ((-1, 0), (1, 0))
        for s in sides:
            cell = _step(opp, s)
            if Board.in_bounds(cell) and not board.is_blocked(opp, cell):
                result.append(cell)
    return result


def wall_moves(board: Board, player: int) -> list[tuple]:
    """All legal wall placements as ('wall', (r, c, o))."""
    if board.walls_left[player] == 0:
        return []
    result: list[tuple] = []
    for r in range(8):
        for c in range(8):
            for o in ('H', 'V'):
                if is_wall_legal(board, (r, c, o), player):
                    result.append(('wall', (r, c, o)))
    return result


def legal_moves(board: Board, player: int) -> list[tuple]:
    """Pawn moves first, then wall moves."""
    return [('move', pos) for pos in pawn_moves(board, player)] + wall_moves(board, player)


def apply_move(board: Board, move: tuple) -> Board:
    """Return a NEW board after `move` (no legality check)."""
    new = board.copy()
    player = new.turn
    kind, value = move
    if kind == 'move':
        new.pawns[player] = value
    elif kind == 'wall':
        add_wall(new, value)
        new.walls_left[player] -= 1
    else:
        raise ValueError(f"unknown move type: {kind!r}")
    new.turn = other(player)
    return new

