Scripts used to make the Hanbit demo video.
film.py    - Playwright: clicks through the app (index.html) with a cursor + captions, saves JPEG frames, frames.json and marks.json (caption timing).
narrate.py - The narration script (LINES dict, one line per caption), fits each line to its caption and mixes the voice track. Currently uses tts.py (Flite).
tts.py     - Flite speech via ctypes. Replace say(text, out_path) with a neural TTS (e.g. Kokoro or Piper) for a natural voice.
Encoding: per-scene ffmpeg concat from frames_vo.json, 1920x1080 30fps, then mux with the voice track (loudnorm -16 LUFS).
Note: film.py expects the app at /mnt/user-data/outputs/korean/index.html - change URL to wherever the app files are.
