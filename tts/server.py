"""
Local Kokoro voice server for JLPT Study.

  Japanese: jf_alpha    English (Hoshi-sensei): af_heart

Serves the app itself and speech at /tts?v=<voice>&t=<text>.
Every clip is saved once to ../audio/<key>.mp3 and reused, so the app (and an
iPhone, if you copy the audio folder) can play it later without this server.

Run:  tts/.venv/bin/python tts/server.py            (this Mac only)
      tts/.venv/bin/python tts/server.py --lan      (also phones on your Wi-Fi)
"""
import argparse, io, json, os, sys, threading, warnings
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

warnings.filterwarnings('ignore')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, 'audio')
os.makedirs(AUDIO, exist_ok=True)
VOICES = {'jf_alpha': 'j', 'jm_kumo': 'j', 'jf_gongitsune': 'j', 'af_heart': 'a'}  # women / men / exam narrator / Sensei


def clip_key(voice, text):
    """FNV-1a 32-bit over UTF-8 of 'voice|text'. Must match voiceKey() in src/voice.js."""
    h = 0x811c9dc5
    for b in (voice + '|' + text).encode('utf-8'):
        h ^= b
        h = (h * 0x01000193) & 0xffffffff
    return f'{voice}-{h:08x}'


class Kokoro:
    def __init__(self):
        import numpy as np
        import soundfile as sf
        from kokoro import KModel, KPipeline
        self.np, self.sf = np, sf
        model = KModel(repo_id='hexgrad/Kokoro-82M').eval()
        self.pipes = {lang: KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M', model=model) for lang in set(VOICES.values())}
        self.lock = threading.Lock()

    def mp3(self, voice, text):
        path = os.path.join(AUDIO, clip_key(voice, text) + '.mp3')
        if os.path.exists(path):
            return path
        with self.lock:
            if os.path.exists(path):
                return path
            parts = [r.audio.numpy() for r in self.pipes[VOICES[voice]](text, voice=voice) if r.audio is not None]
            if not parts:
                raise ValueError('no audio produced')
            audio = self.np.concatenate(parts)
            tmp = path + '.tmp'
            self.sf.write(tmp, audio, 24000, format='MP3')
            os.replace(tmp, path)
        return path


ENGINE = None


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, fmt, *args):
        if args and '/tts' in str(args[0]):
            sys.stderr.write('%s\n' % (fmt % args))

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache' if not self.path.startswith('/audio/') else 'max-age=31536000')
        super().end_headers()

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == '/tts/health':
            body = json.dumps({'ok': True, 'voices': list(VOICES)}).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        if u.path == '/tts':
            q = parse_qs(u.query)
            voice, text = q.get('v', [''])[0], q.get('t', [''])[0].strip()
            if voice not in VOICES or not text or len(text) > 600:
                self.send_error(400, 'bad voice or text'); return
            try:
                path = ENGINE.mp3(voice, text)
            except Exception as e:  # keep the server alive; the app falls back to browser voices
                self.send_error(500, str(e)[:200]); return
            with open(path, 'rb') as f:
                data = f.read()
            self.send_response(200); self.send_header('Content-Type', 'audio/mpeg')
            self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data); return
        return super().do_GET()


def main():
    global ENGINE
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=8765)
    ap.add_argument('--lan', action='store_true', help='listen on the local network (for a phone on the same Wi-Fi)')
    a = ap.parse_args()
    print('Loading Kokoro voices (jf_alpha, af_heart)…', flush=True)
    ENGINE = Kokoro()
    host = '0.0.0.0' if a.lan else '127.0.0.1'
    print(f'JLPT Study ready: http://localhost:{a.port}/', flush=True)
    class Server(ThreadingHTTPServer):
        request_queue_size = 128   # the page loads ~20 files at once; the default backlog of 5 drops some
        daemon_threads = True
    Server((host, a.port), Handler).serve_forever()


if __name__ == '__main__':
    main()
