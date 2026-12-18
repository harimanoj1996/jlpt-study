"""Downloads the Kokoro model and every voice the app uses, and checks each one works."""
import os, sys, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server

print('Downloading the Kokoro model and voices (first time only, ~350 MB)…', flush=True)
k = server.Kokoro()
for voice, text in [('jf_alpha', 'こんにちは。'), ('jm_kumo', 'こんにちは。'), ('jf_gongitsune', 'いちばん'), ('af_heart', 'Hello!')]:
    k.mp3(voice, text)
    print('  ok', voice, flush=True)
print('Voices ready.')
