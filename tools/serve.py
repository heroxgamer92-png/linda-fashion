#!/usr/bin/env python3
"""Static preview server for dist/ with explicit no-store caching.
Used by the LIVE PREVIEW panel; assets are also fingerprinted at build time
(?v=hash) so the preview can never serve stale CSS/JS."""
import functools
import http.server
import pathlib

DIST = pathlib.Path(__file__).resolve().parent.parent / "dist"

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(DIST))
    server = http.server.ThreadingHTTPServer(("0.0.0.0", 8080), handler)
    print("Serving", DIST, "on 0.0.0.0:8080 (no-store)", flush=True)
    server.serve_forever()
