#!/usr/bin/env python3
"""带 gzip 压缩与缓存头的静态服务器（本地预览/审计用）。"""
import http.server, socketserver, os, functools, gzip, io

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get("PORT", "8734"))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "public, max-age=604800")
        super().end_headers()

    def guess_type(self, path):
        t = super().guess_type(path)
        return t

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path) and not self.path.endswith("/"):
            return super().send_head()
        accepts = self.headers.get("Accept-Encoding", "")
        if "gzip" in accepts and path.endswith((".html", ".css", ".js", ".json", ".svg")):
            ftype = self.guess_type(path)
            try:
                with open(path, "rb") as f:
                    body = f.read()
                if ftype.startswith("text/") or ftype in ("application/javascript", "application/json"):
                    buf = io.BytesIO()
                    with gzip.GzipFile(fileobj=buf, mode="wb") as gz:
                        gz.write(body)
                    data = buf.getvalue()
                    self.send_response(200)
                    self.send_header("Content-Type", ftype + ("; charset=utf-8" if ftype.startswith("text/") or "javascript" in ftype or "json" in ftype else ""))
                    self.send_header("Content-Encoding", "gzip")
                    self.send_header("Content-Length", str(len(data)))
                    self.send_header("Vary", "Accept-Encoding")
                    self.end_headers()
                    self.wfile.write(data)
                    return None
            except OSError:
                pass
        return super().send_head()

    def log_message(self, *a):
        pass

class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        print(f"serving {ROOT} on http://127.0.0.1:{PORT}")
        httpd.serve_forever()
