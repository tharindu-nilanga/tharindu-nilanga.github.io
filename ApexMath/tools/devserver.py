#!/usr/bin/env python3
"""Static dev server that refuses to cache.

Chrome heuristically caches ES modules served by python's http.server (no
Cache-Control header), so an edit to js/*.js silently keeps running the old
code. This sends no-store on everything, which is what a dev loop wants.
"""
import functools
import http.server
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8123


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, *args):
        pass


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), functools.partial(Handler, directory=".")) as httpd:
    print(f"serving on http://localhost:{PORT}/ (no-store)")
    httpd.serve_forever()
