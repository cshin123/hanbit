import wave, numpy as np
from kokoro_onnx import Kokoro
_k = None
def say(text, out, name='af_heart', speed=1.0):
    global _k
    if _k is None:
        _k = Kokoro('/home/claude/tts/kokoro-v1.0.onnx', '/home/claude/tts/voices-v1.0.bin')
    s, sr = _k.create(text, voice=name, speed=speed, lang='en-us')
    a = (np.clip(s, -1, 1) * 32767).astype(np.int16)
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.tobytes())
    return len(a) / sr
