from __future__ import annotations

import threading
import webbrowser

from interface.server import Session, make_server


def main() -> None:
    server = make_server(Session())
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Quoridor is running at {url}  (Ctrl+C to stop)")
    # threading.Timer(0.5, webbrowser.open, args=(url,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()