from __future__ import annotations
from collections import deque
from .board import Board, Position


def shortest_path_length(board: Board, start: Position, goal_row: int) -> int | None:
    """Return the shortest step distance from current position `start` to any cell in `goal_row`."""
    if start[0] == goal_row:
        return 0

    queue: deque[tuple[Position, int]] = deque([(start, 0)])
    visited: set[Position] = {start}
    directions = ((-1, 0), (1, 0), (0, -1), (0, 1))

    while queue:
        curr, dist = queue.popleft()
        r, c = curr

        for dr, dc in directions:
            nxt = (r + dr, c + dc)
            if not Board.in_bounds(nxt) or nxt in visited:
                continue
            if board.is_blocked(curr, nxt):
                continue
            if nxt[0] == goal_row:
                return dist + 1

            visited.add(nxt)
            queue.append((nxt, dist + 1))

    return None


def has_path(board: Board, player: int) -> bool:
    """Return True if `player` still has a valid path to their goal row."""
    start = board.pawns[player]
    goal = board.goal_row[player]
    return shortest_path_length(board, start, goal) is not None


