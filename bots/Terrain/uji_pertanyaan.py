"""Menjalankan pertanyaan uji ke Terrain dan menyimpan jawabannya untuk dinilai.
Pemakaian: nyalakan Terrain (jalankan.bat) lebih dulu, lalu klik dua kali uji.bat
Hasil: berkas hasil_uji_TANGGAL.txt di folder ini. Beri nilai roso pada baris 'Nilai'.
"""
import json, os, sys, time, urllib.request
FOLDER = os.path.dirname(os.path.abspath(__file__))
PORT = 8766
try:
    PORT = json.load(open(os.path.join(FOLDER, "config.json"), encoding="utf-8")).get("port", 8766)
except Exception:
    pass

uji = json.load(open(os.path.join(FOLDER, "kerangka", "uji.json"), encoding="utf-8"))
tambahan = os.path.join(FOLDER, "kerangka", "uji_perilaku.json")
if os.path.exists(tambahan):
    uji += json.load(open(tambahan, encoding="utf-8"))

def tanya(q):
    req = urllib.request.Request("http://127.0.0.1:%d/api/chat" % PORT,
        data=json.dumps({"pesan": q, "riwayat": []}).encode("utf-8"),
        headers={"Content-Type": "application/json"})
    jawab, kartu = "", []
    with urllib.request.urlopen(req, timeout=900) as r:
        for b in r:
            if not b.strip():
                continue
            j = json.loads(b.decode("utf-8"))
            if "sumber" in j:
                kartu = [s["bab"] for s in j["sumber"] if s["buku"] == "Kerangka"]
            if "t" in j:
                jawab += j["t"]
            if "galat" in j:
                jawab += "[GALAT] " + j["galat"]
    return jawab.strip(), kartu

nama = os.path.join(FOLDER, "hasil_uji_%s.txt" % time.strftime("%Y%m%d_%H%M"))
with open(nama, "w", encoding="utf-8") as f:
    for u in uji:
        print("Pertanyaan %s ..." % u["no"], flush=True)
        try:
            j, k = tanya(u["tanya"])
        except Exception as e:
            j, k = "[GALAT] %s" % e, []
        f.write("=" * 60 + "\nPERTANYAAN %s  (%s)\n%s\n\n" % (u["no"], u.get("kelompok", ""), u["tanya"]))
        f.write("ARAH JAWABAN (dari Kerangka):\n%s\n\n" % u.get("arah", ""))
        f.write("KARTU YANG DIBACA: %s\n\nJAWABAN TERRAIN:\n%s\n\n" % (", ".join(k) or "-", j))
        f.write("Nilai (1-5)  Kerangka: _  Konsep: _  Kedalaman: _  Bahasa: _  ROSO: _\nCatatan:\n\n")
        f.flush()
print("\nSelesai. Hasil tersimpan di:", nama)
