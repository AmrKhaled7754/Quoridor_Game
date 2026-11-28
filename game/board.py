from __future__ import annotations

SIZE = 9
WALLS_PER_PLAYER = 10
PLAYER_1, PLAYER_2 = 1, 2
START_POSITIONS = {PLAYER_1: (SIZE - 1, SIZE // 2), PLAYER_2: (0, SIZE // 2)}
GOAL_ROW = {PLAYER_1: 0, PLAYER_2: SIZE - 1}
Position = tuple[int, int]
Wall = tuple[int, int, str]
Edge = tuple[Position, Position]



def other(player: int) -> int:
    return PLAYER_2 if player == PLAYER_1 else PLAYER_1


class Board:
    def __init__(self) -> None:
        self.pawns: dict[int, Position] = dict(START_POSITIONS)
        self.goal_row: dict[int, int] = dict(GOAL_ROW)
        self.walls_left: dict[int, int] = {
            PLAYER_1: WALLS_PER_PLAYER,
            PLAYER_2: WALLS_PER_PLAYER,
        }
        self.walls: set[Wall] = set()
        self.blocked: set[Edge] = set()
        self.turn: int = PLAYER_1



    def copy(self) -> Board:
        clone = Board.__new__(Board)
        clone.pawns = dict(self.pawns)
        clone.goal_row = self.goal_row
        clone.walls_left = dict(self.walls_left)
        clone.walls = set(self.walls)
        clone.blocked = set(self.blocked)
        clone.turn = self.turn
        return clone


    # Queries
    @staticmethod
    def inBounds(pos: Position) -> bool:
        r, c = pos
        return 0 <= r < SIZE and 0 <= c < SIZE

    def isBlocked(self, a: Position, b: Position) -> bool:
        return (a, b) in self.blocked


    # Debugging
    def __str__(self) -> str:
        p1, p2 = self.pawns[PLAYER_1], self.pawns[PLAYER_2]
        rows = []
        for r in range(SIZE):
            cells = []
            for c in range(SIZE):
                cells.append("1" if (r, c) == p1 else "2" if (r, c) == p2 else ".")
            rows.append(" ".join(cells))
        info = (f"turn={self.turn}  walls_left={self.walls_left}  "
                f"walls={sorted(self.walls)}")
        return "\n".join(rows) + "\n" + info