"""
TERRAIN (nama sementara) - chatbot natural medis, lokal.

Cara kerja:
  pertanyaan -> cari potongan naskah yang paling relevan -> kirim ke model
  lokal (Ollama) bersama instruksi -> jawaban ditampilkan di browser.

Tidak membutuhkan pemasangan tambahan (hanya Python bawaan).
Semua berjalan di komputer ini. Tidak ada data yang dikirim ke internet.
"""
import json, math, os, re, sys, threading, time, webbrowser
import urllib.request, urllib.error

# Jangan lewat proxy Windows untuk alamat lokal
BUKA = urllib.request.build_opener(urllib.request.ProxyHandler({})).open
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

FOLDER = os.path.dirname(os.path.abspath(__file__))


def baca(nama, default=None):
    p = os.path.join(FOLDER, nama)
    if not os.path.exists(p):
        return default
    with open(p, encoding="utf-8") as f:
        return f.read()


CONFIG = {"model": "gemma3:4b", "ollama": "http://127.0.0.1:11434",
          "port": 8765, "top_k": 2, "top_kartu": 3, "kartu_min": 3.2, "num_ctx": 8192, "suhu": 0.6, "riwayat": 6,
          "kode_akses": "", "batas_per_jam": 20, "maks_pesan": 1200, "maks_antre": 4}
try:
    CONFIG.update(json.loads(baca("config.json", "{}")))
except Exception as e:
    print("Peringatan: config.json tidak terbaca:", e)

# ---------------------------------------------------------------- pencarian
STOP = set("""yang dan di ke dari untuk dengan ini itu adalah pada juga tidak bukan saya aku kita kami
kamu anda dia mereka akan atau sebagai oleh dalam karena sudah telah masih lebih sangat apa
siapa bagaimana mengapa kenapa kapan dimana apakah ada jadi itulah inilah saja hanya
bisa dapat harus mau ingin seperti sebuah suatu para pun lah kah nya setiap semua tolong beri berikan""".split())

PREFIKS = ["meng", "meny", "men", "mem", "me", "ber", "ter", "per", "pe", "di", "ke", "se"]
SUFIKS = ["kan", "an", "i", "nya", "lah", "kah", "pun"]


def batang(w):
    if w == "terrain":
        return w
    for s in SUFIKS:
        if w.endswith(s) and len(w) - len(s) >= 4:
            w = w[: -len(s)]
            break
    for p in PREFIKS:
        if w.startswith(p) and len(w) - len(p) >= 4:
            w = w[len(p):]
            break
    return w


def token(teks):
    ws = re.findall(r"[a-zA-Z\u00C0-\u024F]+", teks.lower())
    return [batang(w) for w in ws if w not in STOP and (len(w) > 2 or w == "ph")]


class Pencari:
    def __init__(self, potongan):
        self.p = potongan
        self.tf = [Counter(token(x["bab"] + " " + x["teks"])) for x in potongan]
        self.len = [sum(c.values()) for c in self.tf]
        self.avg = sum(self.len) / max(1, len(self.len))
        df = Counter()
        for c in self.tf:
            df.update(c.keys())
        n = len(potongan)
        self.idf = {t: math.log(1 + (n - d + 0.5) / (d + 0.5)) for t, d in df.items()}

    def cari(self, q, k=4, minimal=0.0):
        qt = token(q)
        if not qt:
            return []
        skor = []
        for i, c in enumerate(self.tf):
            s = 0.0
            for t in qt:
                f = c.get(t, 0)
                if f:
                    s += self.idf.get(t, 0) * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * self.len[i] / self.avg))
            if s > minimal:
                skor.append((s, i))
        skor.sort(reverse=True)
        hasil, terpakai = [], Counter()
        for s, i in skor:
            kunci = (self.p[i]["buku"], self.p[i]["bab"])
            if terpakai[kunci] >= 2:      # jangan semuanya dari bab yang sama
                continue
            terpakai[kunci] += 1
            hasil.append(self.p[i])
            if len(hasil) >= k:
                break
        return hasil


KORPUS = json.loads(baca("korpus.json", "[]"))
PENCARI = Pencari(KORPUS) if KORPUS else None
INSTRUKSI = baca("instruksi.txt", "Kamu adalah teman bicara yang tenang.")
INTI = baca("kerangka/inti.txt", "")
KARTU = [{"buku": "Kerangka", "bab": k["judul"], "teks": k["teks"]}
         for k in json.loads(baca("kerangka/kartu.json", "[]"))]
PENCARI_KARTU = Pencari(KARTU) if KARTU else None

# --------------------------------------------------------------------- model


def susun_pesan(pertanyaan, riwayat, potongan, kartu=()):
    bekal = "\n\n".join(
        "[%s]\n%s" % (x["bab"], x["teks"]) for x in potongan
    ) or "(tidak ada cuplikan naskah yang relevan)"
    kar = "\n\n".join("[%s]\n%s" % (x["bab"], x["teks"]) for x in kartu) \
        or "(tidak ada kartu konsep yang cocok; andalkan kerangka inti)"
    sistem = (INSTRUKSI.strip()
              + "\n\n[KERANGKA INTI TERRAIN]\n" + INTI.strip()
              + "\n\n[KARTU KONSEP YANG BERKAITAN DENGAN PERTANYAAN]\n" + kar
              + "\n\n[CUPLIKAN NASKAH BUKU - pelengkap, jangan disalin kalimatnya]\n" + bekal)
    pesan = [{"role": "system", "content": sistem}]
    for r in riwayat[-CONFIG["riwayat"]:]:
        if r.get("role") in ("user", "assistant") and r.get("content"):
            pesan.append({"role": r["role"], "content": r["content"]})
    pesan.append({"role": "user", "content": pertanyaan})
    return pesan


def ollama_chat(pesan):
    body = json.dumps({
        "model": CONFIG["model"], "messages": pesan, "stream": True,
        "options": {"temperature": CONFIG["suhu"], "num_ctx": CONFIG["num_ctx"]},
        "keep_alive": "30m",
    }).encode("utf-8")
    req = urllib.request.Request(CONFIG["ollama"] + "/api/chat", data=body,
                                 headers={"Content-Type": "application/json"})
    return BUKA(req, timeout=600)


def cek_ollama():
    try:
        with BUKA(CONFIG["ollama"] + "/api/tags", timeout=4) as r:
            data = json.loads(r.read().decode("utf-8"))
        nama = [m.get("name", "") for m in data.get("models", [])]
        return True, nama
    except Exception as e:
        return False, str(e)



# ------------------------------------------------------------ mode teman
KUNCI = threading.Lock()          # model lokal melayani satu orang pada satu waktu
STATE = threading.Lock()
MENUNGGU = [0]
RIWAYAT_IP = {}


def batas_terlampaui(ip):
    sekarang = time.time()
    with STATE:
        daftar = [t for t in RIWAYAT_IP.get(ip, []) if sekarang - t < 3600]
        if len(daftar) >= CONFIG["batas_per_jam"]:
            RIWAYAT_IP[ip] = daftar
            return True
        daftar.append(sekarang)
        RIWAYAT_IP[ip] = daftar
        return False

# ---------------------------------------------------------------------- web
class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def cors(self):
        """Izinkan halaman situs LIVING (dibuka dari berkas atau dari domain Ibu) memanggil bot ini."""
        boleh = CONFIG.get("origin_diizinkan", ["*"])
        asal = self.headers.get("Origin", "")
        if "*" in boleh:
            self.send_header("Access-Control-Allow-Origin", "*")
        elif asal in boleh:
            self.send_header("Access-Control-Allow-Origin", asal)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Kode")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def kirim(self, kode, tipe, isi):
        self.send_response(kode)
        self.send_header("Content-Type", tipe)
        self.send_header("Content-Length", str(len(isi)))
        self.cors()
        self.end_headers()
        self.wfile.write(isi)

    def publik(self):
        """True bila permintaan datang lewat tunnel/internet, bukan langsung dari komputer ini."""
        h = self.headers
        if h.get("X-Forwarded-For") or h.get("CF-Connecting-IP") or h.get("Forwarded"):
            return True
        host = (h.get("Host") or "").split(":")[0].lower()
        return host not in ("127.0.0.1", "localhost", "")

    def kunci_ip(self):
        h = self.headers
        ip = h.get("CF-Connecting-IP") or (h.get("X-Forwarded-For") or "").split(",")[0].strip()
        return ip or self.client_address[0]

    def kode_ok(self):
        kode = CONFIG.get("kode_akses", "")
        return bool(kode) and self.headers.get("X-Kode", "") == kode

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            html = baca("index.html", "index.html tidak ditemukan").replace("__MODEL__", CONFIG["model"])
            return self.kirim(200, "text/html; charset=utf-8", html.encode("utf-8"))
        if self.path == "/api/status":
            ok, info = cek_ollama()
            out = {"ollama": ok, "model": CONFIG["model"], "potongan": len(KORPUS),
                   "model_ada": ok and any(CONFIG["model"] in n for n in info)}
            if self.publik():
                out = {"ollama": ok, "model_ada": ok and any(CONFIG["model"] in n for n in info),
                       "publik": True, "perlu_kode": True}
            return self.kirim(200, "application/json", json.dumps(out).encode("utf-8"))
        self.kirim(404, "text/plain", b"tidak ada")

    def do_POST(self):
        if self.path != "/api/chat":
            return self.kirim(404, "text/plain", b"tidak ada")
        try:
            n = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(n).decode("utf-8"))
            tanya = (data.get("pesan") or "").strip()
            riwayat = data.get("riwayat") or []
        except Exception:
            return self.kirim(400, "text/plain", b"permintaan tidak terbaca")
        if not tanya:
            return self.kirim(400, "text/plain", b"pesan kosong")

        publik = self.publik()
        if publik:
            if not CONFIG.get("kode_akses"):
                return self.kirim(403, "application/json", json.dumps({"galat": "Kode akses belum diatur di config.json."}).encode("utf-8"))
            if not self.kode_ok():
                return self.kirim(403, "application/json", json.dumps({"galat": "kode"}).encode("utf-8"))
            if batas_terlampaui(self.kunci_ip()):
                return self.kirim(429, "application/json", json.dumps({"galat": "Sudah banyak pertanyaan dalam satu jam ini. Silakan lanjutkan sebentar lagi."}).encode("utf-8"))
            tanya = tanya[: CONFIG["maks_pesan"]]
            riwayat = [{"role": r.get("role"), "content": str(r.get("content", ""))[: CONFIG["maks_pesan"] * 3]}
                       for r in riwayat[-CONFIG["riwayat"]:] if isinstance(r, dict)]

        # cari dengan pertanyaan + sedikit konteks dari giliran sebelumnya
        konteks = tanya
        if riwayat:
            terakhir = [r["content"] for r in riwayat[-2:] if r.get("role") == "user"]
            konteks = " ".join(terakhir + [tanya])
        potongan = PENCARI.cari(konteks, CONFIG["top_k"]) if PENCARI else []
        ambang = CONFIG["kartu_min"] if len(token(konteks)) > 2 else CONFIG["kartu_min"] * 0.25   # pertanyaan sangat pendek, mis. "Apa itu terrain?"
        kartu = PENCARI_KARTU.cari(konteks, CONFIG["top_kartu"], ambang) if PENCARI_KARTU else []

        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.cors()
        self.end_headers()

        def tulis(obj):
            self.wfile.write((json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8"))
            self.wfile.flush()

        try:
            tulis({"sumber": [] if publik else [{"buku": x["buku"], "bab": x["bab"], "teks": x["teks"][:400]} for x in kartu + potongan]})
            with STATE:
                if MENUNGGU[0] >= CONFIG["maks_antre"]:
                    penuh = True
                else:
                    penuh = False
                    MENUNGGU[0] += 1
            if penuh:
                tulis({"galat": "Terrain sedang melayani beberapa teman sekaligus. Silakan coba lagi sebentar lagi."})
                return
            try:
                while not KUNCI.acquire(timeout=3):
                    tulis({"antre": MENUNGGU[0] - 1})
                try:
                    with ollama_chat(susun_pesan(tanya, riwayat, potongan, kartu)) as resp:
                        for baris in resp:
                            if not baris.strip():
                                continue
                            j = json.loads(baris.decode("utf-8"))
                            t = j.get("message", {}).get("content", "")
                            if t:
                                tulis({"t": t})
                            if j.get("done"):
                                tulis({"selesai": True})
                finally:
                    KUNCI.release()
            finally:
                with STATE:
                    MENUNGGU[0] -= 1
        except urllib.error.URLError as e:
            tulis({"galat": "Terrain sedang beristirahat. Silakan hubungi Ibu Menuk." if publik else "Terrain tidak dapat menghubungi Ollama di %s. Rincian: %s" % (CONFIG["ollama"], e.reason)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            try:
                tulis({"galat": "Terjadi kendala. Silakan coba lagi." if publik else "Terjadi kendala: %s" % e})
            except Exception:
                pass


def main():
    print("=" * 56)
    print(" TERRAIN - prototipe lokal")
    print("=" * 56)
    print("Potongan naskah :", len(KORPUS))
    print("Kartu konsep    :", len(KARTU), "| kerangka inti:", len(INTI.split()), "kata")
    if not INTI:
        print("PERINGATAN      : folder kerangka tidak ditemukan.")
    ok, info = cek_ollama()
    if not ok:
        print("PERINGATAN      : Ollama belum menyala (%s)." % info)
        print("                  Jalankan: D:\\Ollama\\ollama.exe serve")
    elif not any(CONFIG["model"] in n for n in info):
        print("PERINGATAN      : model %s belum terunduh." % CONFIG["model"])
    else:
        print("Model           :", CONFIG["model"], "(siap)")
    alamat = "http://127.0.0.1:%d" % CONFIG["port"]
    srv = ThreadingHTTPServer(("127.0.0.1", CONFIG["port"]), Handler)
    print("Alamat          :", alamat)
    print("Biarkan jendela ini terbuka. Tutup jendela ini untuk berhenti.")
    if "--tanpa-browser" not in sys.argv:
        threading.Timer(1.2, lambda: webbrowser.open(alamat)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
