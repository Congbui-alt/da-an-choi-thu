# Tạo giọng dẫn truyện (file mp3) cho một vụ án bằng edge-tts (không cần khóa), Google Cloud TTS hoặc Azure TTS.
# File ra: audio/<vụ>/<nhóm>-<số>.mp3 + manifest.json (game tự dùng, không cần sửa code).
#
# Khóa API đặt qua biến môi trường, KHÔNG ghi vào file:
#   Google: GOOGLE_TTS_KEY            Azure: AZURE_TTS_KEY + AZURE_TTS_REGION (vd. southeastasia)
#
# edge-tts: dùng dịch vụ "Đọc to" của Edge, giọng vi-VN-NamMinhNeural, không cần tài khoản:
#   python -m pip install --user edge-tts
#   python tools/tao_giong.py --ncc edge --thu 5
#
# Ví dụ:
#   python tools/tao_giong.py --ncc google --liet-ke                 # xem các giọng tiếng Việt
#   python tools/tao_giong.py --ncc google --thu 5                   # tạo thử 5 câu đầu để nghe
#   python tools/tao_giong.py --ncc google                           # tạo hết (câu đã tạo và không đổi thì bỏ qua)
#   python tools/tao_giong.py --ncc azure --chi intro-8,intro-9 --lam-lai
import argparse, hashlib, json, os, re, sys, urllib.request, urllib.error
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
try: sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")  # cửa sổ lệnh Windows mặc định không in được chữ Việt
except Exception: pass

# sắc thái trong kịch bản -> (tốc độ, độ trầm theo nửa cung). Giọng nam trầm, chậm hơn bình thường một chút.
MOOD = {
    None: (0.92, -2.0),
    "calm": (0.92, -2.0),
    "slow": (0.85, -3.0),     # trầm, chậm rãi
    "tense": (0.97, -1.5),    # căng, dồn nhịp
    "shock": (1.00, 0.0),     # bất ngờ
    "whisper": (0.86, -3.5),  # thì thầm, gấp gáp
    "old": (0.82, -5.0),      # giọng "V." qua loa trần (game tự thêm hiệu ứng loa)
}


def doc_loi_dan(case_id):
    """Đọc khối `const N = {…}` trong cases/<vụ>.js: mỗi lời dẫn một dòng `{ say: "…", mood: "…" }`."""
    L = open(os.path.join(ROOT, "cases", case_id + ".js"), encoding="utf8").read().split("\n")
    try:
        s = L.index("  const N = {"); e = next(i for i in range(s, len(L)) if L[i] == "  };")
    except (ValueError, StopIteration):
        sys.exit("Không thấy khối lời dẫn `const N = {` trong cases/%s.js" % case_id)
    out, group, i = [], None, 0
    for line in L[s + 1:e]:
        m = re.match(r'^\s{4}"?([\w-]+)"?: \[', line)
        if m: group, i = m.group(1), 0; continue
        if not re.match(r"^\s{6}\{", line): continue
        say = re.search(r'say: "((?:[^"\\]|\\.)*)"', line)
        if say:
            g = lambda k: (re.search(k + r': "(\w+)"', line) or [None, None])[1]
            out.append({"id": "%s-%d" % (group, i), "text": json.loads('"' + say.group(1) + '"'), "mood": g("mood"), "voice": g("voice")})
        i += 1  # số thứ tự tính cả dòng chỉ có hiệu ứng, khớp với cách game đặt mã (case: k + "-" + i)
    return out


def http(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    try:
        return urllib.request.urlopen(req, timeout=60).read()
    except urllib.error.HTTPError as e:
        sys.exit("Lỗi %s từ %s: %s" % (e.code, url.split("?")[0], e.read()[:400].decode("utf8", "ignore")))


# ---------- Google Cloud Text-to-Speech ----------
def google_voices(key):
    r = json.loads(http("https://texttospeech.googleapis.com/v1/voices?languageCode=vi-VN&key=" + key))
    return [{"name": v["name"], "gender": v.get("ssmlGender", "")} for v in r.get("voices", [])]


def google_pick(voices):
    rank = lambda n: next((i for i, k in enumerate(["Neural2", "Wavenet", "Chirp", "Standard"]) if k in n), 9)
    males = sorted([v["name"] for v in voices if v["gender"] == "MALE"], key=lambda n: (rank(n), n))
    return males[0] if males else None


def google_tts(key, voice, line):
    rate, pitch = MOOD.get(line["mood"], MOOD[None])
    cfg = {"audioEncoding": "MP3", "sampleRateHertz": 24000}
    if "Chirp" not in voice: cfg.update(speakingRate=rate, pitch=pitch)  # giọng Chirp không chỉnh được độ trầm
    body = {"input": {"text": line["text"]}, "voice": {"languageCode": "vi-VN", "name": voice}, "audioConfig": cfg}
    r = json.loads(http("https://texttospeech.googleapis.com/v1/text:synthesize?key=" + key, json.dumps(body).encode(), {"Content-Type": "application/json"}))
    import base64
    return base64.b64decode(r["audioContent"])


# ---------- Azure AI Speech ----------
def azure_voices(key, region):
    r = json.loads(http("https://%s.tts.speech.microsoft.com/cognitiveservices/voices/list" % region, None, {"Ocp-Apim-Subscription-Key": key}))
    return [{"name": v["ShortName"], "gender": v.get("Gender", "").upper()} for v in r if v.get("Locale") == "vi-VN"]


def azure_tts(key, region, voice, line):
    rate, pitch = MOOD.get(line["mood"], MOOD[None])
    text = escape(line["text"]).replace("…", "…<break time=\"450ms\"/>").replace(" — ", ", <break time=\"250ms\"/>")
    ssml = ('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="vi-VN"><voice name="%s">'
            '<prosody rate="%+d%%" pitch="%+.1fst">%s</prosody></voice></speak>') % (voice, round((rate - 1) * 100), pitch, text)
    return http("https://%s.tts.speech.microsoft.com/cognitiveservices/v1" % region, ssml.encode("utf8"), {
        "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3", "User-Agent": "kbs-tao-giong"})


# ---------- edge-tts (dịch vụ "Đọc to" của Edge) ----------
def edge_tts_line(voice, line):
    import edge_tts
    rate, pitch = MOOD.get(line["mood"], MOOD[None])
    hz = round(120 * (2 ** (pitch / 12) - 1))  # đổi nửa cung sang Hz quanh giọng nam ~120 Hz
    import time
    for lan in range(8):  # dịch vụ đôi khi đóng kết nối giữa chừng: chờ rồi thử lại
        try:
            c = edge_tts.Communicate(line["text"], voice, rate="%+d%%" % round((rate - 1) * 100), pitch="%+dHz" % hz)
            mp3 = b"".join(ch["data"] for ch in c.stream_sync() if ch["type"] == "audio")
            if mp3: return mp3
        except Exception as e:
            if lan == 7: raise
        time.sleep(2 + lan * 2)


def main():
    ap = argparse.ArgumentParser(description="Tạo giọng dẫn truyện cho vụ án")
    ap.add_argument("--vu", default="di-chuc-duoi-day-ly", help="mã vụ án (tên file trong cases/)")
    ap.add_argument("--ncc", choices=["edge", "google", "azure"], required=True, help="nhà cung cấp giọng")
    ap.add_argument("--giong", help="tên giọng; bỏ trống thì tự chọn giọng nam tốt nhất")
    ap.add_argument("--liet-ke", action="store_true", help="chỉ liệt kê giọng tiếng Việt rồi thoát")
    ap.add_argument("--thu", type=int, help="chỉ tạo N câu đầu để nghe thử")
    ap.add_argument("--chi", help="chỉ tạo các mã câu này, cách nhau dấu phẩy (vd. intro-0,intro-8)")
    ap.add_argument("--lam-lai", action="store_true", help="tạo lại cả câu đã có")
    a = ap.parse_args()

    if a.ncc == "edge":
        voices = [{"name": "vi-VN-NamMinhNeural", "gender": "MALE"}, {"name": "vi-VN-HoaiMyNeural", "gender": "FEMALE"}]
        voice = a.giong or "vi-VN-NamMinhNeural"
        tts = lambda line: edge_tts_line(voice, line)
    elif a.ncc == "google":
        key = os.environ.get("GOOGLE_TTS_KEY") or sys.exit("Chưa đặt biến môi trường GOOGLE_TTS_KEY")
        voices = google_voices(key)
        voice = a.giong or google_pick(voices)
        tts = lambda line: google_tts(key, voice, line)
    else:
        key = os.environ.get("AZURE_TTS_KEY") or sys.exit("Chưa đặt biến môi trường AZURE_TTS_KEY")
        region = os.environ.get("AZURE_TTS_REGION") or sys.exit("Chưa đặt biến môi trường AZURE_TTS_REGION")
        voices = azure_voices(key, region)
        voice = a.giong or "vi-VN-NamMinhNeural"
        tts = lambda line: azure_tts(key, region, voice, line)
    if a.liet_ke:
        for v in voices: print("%-34s %s" % (v["name"], v["gender"]))
        return
    if not voice: sys.exit("Không tìm thấy giọng nam tiếng Việt; dùng --liet-ke rồi chọn bằng --giong")
    print("Giọng:", voice)

    lines = doc_loi_dan(a.vu)
    if a.chi: want = set(a.chi.split(",")); lines = [l for l in lines if l["id"] in want]
    if a.thu: lines = lines[: a.thu]
    out_dir = os.path.join(ROOT, "audio", a.vu); os.makedirs(out_dir, exist_ok=True)
    man_p, src_p = os.path.join(out_dir, "manifest.json"), os.path.join(out_dir, "giong.json")
    man = json.load(open(man_p, encoding="utf8")) if os.path.exists(man_p) else {}
    src = json.load(open(src_p, encoding="utf8")) if os.path.exists(src_p) else {}  # dấu vân tay nội dung đã tạo, để bỏ qua câu không đổi
    chars = 0
    for n, line in enumerate(lines, 1):
        sig = hashlib.md5(json.dumps([a.ncc, voice, line["text"], line["mood"], MOOD.get(line["mood"])], ensure_ascii=False).encode()).hexdigest()[:12]
        path = os.path.join(out_dir, line["id"] + ".mp3")
        if not a.lam_lai and src.get(line["id"]) == sig and os.path.exists(path):
            continue
        mp3 = tts(line); chars += len(line["text"])
        open(path, "wb").write(mp3)
        man[line["id"]] = hashlib.md5(mp3).hexdigest()[:12]; src[line["id"]] = sig
        json.dump(dict(sorted(man.items())), open(man_p, "w", encoding="utf8"), indent=0)
        json.dump(dict(sorted(src.items())), open(src_p, "w", encoding="utf8"), indent=0)
        print("[%d/%d] %s (%s) %s" % (n, len(lines), line["id"], line["mood"] or "-", line["text"][:60]))
    print("Xong. Đã gửi %d ký tự." % chars)


if __name__ == "__main__":
    main()
