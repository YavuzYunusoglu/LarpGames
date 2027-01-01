import http.server, functools, os, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
# birkaç telefon aynı anda ~70 dosya ister; varsayılan 5'lik sıra bağlantıları reddeder
http.server.ThreadingHTTPServer.request_queue_size = 256
http.server.ThreadingHTTPServer(('0.0.0.0', port), functools.partial(NoCache, directory=root)).serve_forever()
