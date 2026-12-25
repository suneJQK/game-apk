"""Server tĩnh để xem trước, không cache (tránh trình duyệt giữ bản cũ).

    python3 tools/serve.py [cổng]      # mặc định 8080

Phục vụ toàn bộ repo (nên mở /game/index.html và /docs/preview-ui.html),
gửi kèm Cache-Control: no-store cho mọi tệp.
"""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def log_message(self, *a):
        pass


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    srv = ThreadingHTTPServer(('0.0.0.0', port), partial(NoCache, directory=ROOT))
    print(f'no-cache server: http://0.0.0.0:{port}  root={ROOT}', flush=True)
    srv.serve_forever()


if __name__ == '__main__':
    main()
