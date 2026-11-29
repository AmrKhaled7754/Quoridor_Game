import algorithms.heuristic as h
from algorithms.heuristic import evaluate
from game.board import Board, PLAYER_1, PLAYER_2
from game.moves import apply_move


b = Board()
assert evaluate(b, PLAYER_1) == 10
print("1) golden value OK: evaluate(start, P1) == 10")


assert evaluate(b, PLAYER_2) == -10
print("2) player 2 view OK: -10")


n = apply_move(b, ('move', (7, 4)))
assert evaluate(n, PLAYER_1) == 0 and evaluate(n, PLAYER_2) == 0
print("3) after one pawn step OK: 0 and 0")


n = apply_move(b, ('wall', (0, 0, 'H')))
assert evaluate(n, PLAYER_1) == -12
print("4) useless wall OK: -12")


b2 = Board(); b2.pawns[PLAYER_2] = (0, 0)
n = apply_move(b2, ('wall', (0, 0, 'H')))
assert evaluate(n, PLAYER_1) == 8
print("5) useful wall OK: 8")


h.W_PATH = 5
assert evaluate(Board(), PLAYER_1) == 5
h.W_PATH = 10
h.W_WALLS = 100
assert evaluate(apply_move(Board(), ('wall', (0, 0, 'H'))), PLAYER_1) == -10 - 100
h.W_WALLS = 2
assert evaluate(Board(), PLAYER_1) == 10
print("6) weights read at call time OK")
print("ALL HEURISTIC CHECKS PASSED")