from __future__ import annotations

import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
import time

from algorithms.alpha_beta import position_key
from algorithms.levels import ALGORITHMS, HEURISTICS, LEVEL_DEPTH, LEVELS, get_ai_move
from game.board import Board, PLAYER_1
from game.moves import apply_move, legal_moves
from game.rules import winner

WEB_DIR = Path(__file__).parent / "web"
HUMAN = PLAYER_1
DEFAULT_LEVEL = "expert"
_DEPTH_TO_LEVEL = {1: "beginner", 2: "expert"}   # old Session(depth=...) calls


def parse_move(raw) -> tuple:
    kind, value = raw
    if kind == "move":
        return ("move", (int(value[0]), int(value[1])))
    if kind == "wall":
        return ("wall", (int(value[0]), int(value[1]), str(value[2])))
    raise ValueError("unknown move type")


class Session:
    def __init__(self, level: str = DEFAULT_LEVEL, depth: int | None = None) -> None:
        self.lock = Lock()
        self.level = _DEPTH_TO_LEVEL.get(depth, level) if depth is not None else level
        self.algorithm = "alphabeta"
        self.heuristic = "h2"
        self.reset()

    def reset(self) -> None:
        self.board = Board()
        self.plies = 0
        self.last = None
        self.history = []
        self.initial = {
            "pawns": {str(p): list(pos) for p, pos in self.board.pawns.items()},
            "wallsLeft": {str(p): n for p, n in self.board.walls_left.items()},
        }
        self.visited = {position_key(self.board)}
        self.stats = None

    def snapshot(self) -> dict:
        board = self.board
        won = winner(board)
        data = {
            "pawns": {str(p): list(pos) for p, pos in board.pawns.items()},
            "walls": [list(w) for w in sorted(board.walls)],
            "wallsLeft": {str(p): n for p, n in board.walls_left.items()},
            "turn": board.turn,
            "winner": won,
            "human": HUMAN,
            "plies": self.plies,
            "level": self.level,
            "algorithm": self.algorithm,
            "heuristic": self.heuristic,
            "stats": self.stats,
            "last": self.last,
            "history": self.history,
            "initial": self.initial,
            "legal": None,
        }
        if won is None and board.turn == HUMAN:
            options = legal_moves(board, HUMAN)
            data["legal"] = {
                "moves": [list(v) for k, v in options if k == "move"],
                "walls": [list(v) for k, v in options if k == "wall"],
            }
        return data

    def play(self, raw) -> None:
        move = parse_move(raw)
        if winner(self.board) is not None or self.board.turn != HUMAN:
            raise ValueError("not your turn")
        if move not in legal_moves(self.board, HUMAN):
            raise ValueError("illegal move")
        self._apply(move)

    def reply(self) -> None:
        if winner(self.board) is not None or self.board.turn == HUMAN:
            raise ValueError("not the engine's turn")
        raw: dict = {}
        started = time.perf_counter()
        move = get_ai_move(self.board, self.level, visited=self.visited,
                           algorithm=self.algorithm, heuristic=self.heuristic, stats=raw)
        self.stats = {
            "nodes": raw.get("nodes", 0),
            "prunes": raw.get("prunes", 0),
            "ms": round((time.perf_counter() - started) * 1000, 1),
            "depth": LEVEL_DEPTH[self.level],
            "algorithm": self.algorithm,
            "heuristic": self.heuristic,
        }
        self._apply(move)

    def set_level(self, level: str) -> None:
        if level not in LEVELS:
            raise ValueError("unsupported level")
        self.level = level

    def set_engine(self, algorithm: str, heuristic: str) -> None:
        if algorithm not in ALGORITHMS or heuristic not in HEURISTICS:
            raise ValueError("unsupported algorithm or heuristic")
        self.algorithm, self.heuristic = algorithm, heuristic

    def _apply(self, move: tuple) -> None:
        self.last = {"player": self.board.turn, "kind": move[0], "value": list(move[1])}
        self.history.append(self.last)
        self.board = apply_move(self.board, move)
        self.visited.add(position_key(self.board))
        self.plies += 1


def make_handler(session: Session):
    class Handler(SimpleHTTPRequestHandler):
        extensions_map = {
            **SimpleHTTPRequestHandler.extensions_map,
            ".woff2": "font/woff2",
            ".js": "text/javascript",
        }

        def __init__(self, *args, **kwargs) -> None:
            super().__init__(*args, directory=str(WEB_DIR), **kwargs)

        def log_message(self, format, *args) -> None:
            pass

        def end_headers(self) -> None:
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def do_GET(self) -> None:
            if self.path.startswith("/api/"):
                self.api()
            else:
                super().do_GET()

        def do_POST(self) -> None:
            self.api()

        def api(self) -> None:
            length = int(self.headers.get("Content-Length") or 0)
            try:
                body = json.loads(self.rfile.read(length) or b"{}")
                with session.lock:
                    payload = self.dispatch(self.path, body)
                status = 200
            except (ValueError, TypeError, KeyError, IndexError) as error:
                payload, status = {"error": str(error)}, 400
            data = json.dumps(payload).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def dispatch(self, path: str, body: dict) -> dict:
            if path == "/api/move":
                session.play(body["move"])
            elif path == "/api/ai":
                session.reply()
            elif path == "/api/new":
                session.reset()
            elif path == "/api/level":
                session.set_level(str(body["level"]))
            elif path == "/api/engine":
                session.set_engine(str(body["algorithm"]), str(body["heuristic"]))
            elif path != "/api/state":
                raise KeyError("unknown endpoint")
            return session.snapshot()

    return Handler


def make_server(session: Session, port: int = 8765) -> ThreadingHTTPServer:
    handler = make_handler(session)
    try:
        return ThreadingHTTPServer(("127.0.0.1", port), handler)
    except OSError:
        return ThreadingHTTPServer(("127.0.0.1", 0), handler)