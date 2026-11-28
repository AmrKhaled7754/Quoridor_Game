from __future__ import annotations
from .board import Board, Wall, Edge


def wall_edges(wall: Wall) -> list[Edge]:
    """Return the two edges blocked by a wall."""
    r, c, o = wall

    if o == 'H':
        return [
            ((r, c), (r + 1, c)),
            ((r, c + 1), (r + 1, c + 1))
        ]

    elif o == 'V':
        return [
            ((r, c), (r, c + 1)),
            ((r + 1, c), (r + 1, c + 1))
        ]

    else:
        raise ValueError("Wall orientation must be 'H' or 'V'")


def add_wall(board: Board, wall: Wall) -> None:
    """Add a wall and block its edges in both directions."""
    board.walls.add(wall)

    for edge in wall_edges(wall):
        a, b = edge
        board.blocked.add((a, b))
        board.blocked.add((b, a))


def remove_wall(board: Board, wall: Wall) -> None:
    """Remove a wall and unblock its edges."""
    board.walls.discard(wall)

    for edge in wall_edges(wall):
        a, b = edge
        board.blocked.discard((a, b))
        board.blocked.discard((b, a))


def overlaps_or_crosses(board: Board, wall: Wall) -> bool:
    """Check whether a wall overlaps or crosses an existing wall."""
    r, c, o = wall

    # Check if the same wall already exists
    if wall in board.walls:
        return True

    # Check if an opposite wall exists at the same position
    if o == 'H':
        if (r, c, 'V') in board.walls:
            return True

        # Check horizontal overlaps
        if (r, c - 1, 'H') in board.walls:
            return True

        if (r, c + 1, 'H') in board.walls:
            return True

    elif o == 'V':
        if (r, c, 'H') in board.walls:
            return True

        # Check vertical overlaps
        if (r - 1, c, 'V') in board.walls:
            return True

        if (r + 1, c, 'V') in board.walls:
            return True

    return False