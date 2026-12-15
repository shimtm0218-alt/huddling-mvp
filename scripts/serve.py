#!/usr/bin/env python3
"""개발용 미리보기 서버.

- index.html(랜딩), app.html(앱), prompt.js만 내보낸다. .env 같은 다른 파일은 어떤 주소로도 내보내지 않는다.
- 127.0.0.1(이 컴퓨터 안)에서만 열린다. 같은 와이파이의 다른 기기에서는 접속할 수 없다.
"""
import http.server
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOW = {"/": "index.html", "/index.html": "index.html", "/app": "app.html", "/app.html": "app.html", "/prompt.js": "prompt.js"}


class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        name = ALLOW.get(self.path.split("?")[0])
        if not name:
            self.send_error(404)
            return
        with open(os.path.join(ROOT, name), "rb") as f:
            body = f.read()
        self.send_response(200)
        kind = "text/javascript" if name.endswith(".js") else "text/html"
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    http.server.ThreadingHTTPServer(("127.0.0.1", 5173), Handler).serve_forever()
