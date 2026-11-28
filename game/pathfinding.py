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


# Test cases
if __name__ == "__main__":
    from .board import PLAYER_1, PLAYER_2

    b = Board()
    assert shortest_path_length(b, (8, 4), 0) == 8
    assert shortest_path_length(b, (0, 4), 8) == 8
    assert shortest_path_length(b, (0, 2), 0) == 0
    assert has_path(b, PLAYER_1) is True

    b.pawns[PLAYER_2] = (7, 4)
    assert shortest_path_length(b, (8, 4), 0) == 8

    b.blocked.update({((8, 4), (7, 4)), ((8, 4), (8, 3)), ((8, 4), (8, 5))})
    assert shortest_path_length(b, (8, 4), 0) is None
    assert has_path(b, PLAYER_1) is False

    print("All tests passed!")