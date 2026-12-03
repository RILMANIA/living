"""Server kecil untuk situs LIVING: tanpa cache (selalu memuat berkas terbaru), port berbeda per versi."""
import http.server, socketserver, webbrowser, os, sys, threading

VERSI = 12
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()
    def log_message(self, *a):
        pass

socketserver.ThreadingTCPServer.allow_reuse_address = False
srv = None
for port in range(8000 + VERSI, 8000 + VERSI + 40):
    try:
        srv = socketserver.ThreadingTCPServer(("127.0.0.1", port), H)
        break
    except OSError:
        continue
if srv is None:
    print("Tidak menemukan port kosong."); sys.exit(1)
alamat = "http://localhost:%d/" % port
print("LIVING v%d berjalan di %s" % (VERSI, alamat))
print("Biarkan jendela ini terbuka. Tutup jendela ini untuk berhenti.")
if "--tanpa-browser" not in sys.argv:
    threading.Timer(1.0, lambda: webbrowser.open(alamat)).start()
try:
    srv.serve_forever()
except KeyboardInterrupt:
    pass
