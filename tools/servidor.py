"""Servidor local para testar o app no PC (sem cache, para ver mudanças na hora).

Uso (na pasta do projeto):  python tools/servidor.py
Depois abra http://localhost:8080 no Chrome.
"""
import functools
import http.server
from pathlib import Path

WWW = Path(__file__).resolve().parent.parent / "www"
PORTA = 8080


class SemCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".webmanifest": "application/manifest+json",
        ".json": "application/json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    handler = functools.partial(SemCache, directory=str(WWW))
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORTA), handler) as srv:
        print(f"App em http://localhost:{PORTA}  (Ctrl+C para parar)")
        srv.serve_forever()
