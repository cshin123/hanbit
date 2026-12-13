import ctypes, sys
L='/usr/lib/x86_64-linux-gnu/'
for n in ['libflite.so.1','libflite_usenglish.so.1','libflite_cmulex.so.1']:
    ctypes.CDLL(L+n, mode=ctypes.RTLD_GLOBAL)
fl=ctypes.CDLL(L+'libflite.so.1')
fl.flite_init()
def voice(name):
    v=ctypes.CDLL(L+f'libflite_cmu_us_{name}.so.1', mode=ctypes.RTLD_GLOBAL)
    f=getattr(v,f'register_cmu_us_{name}'); f.restype=ctypes.c_void_p; f.argtypes=[ctypes.c_char_p]
    return f(None)
fl.flite_text_to_speech.restype=ctypes.c_float
fl.flite_text_to_speech.argtypes=[ctypes.c_char_p,ctypes.c_void_p,ctypes.c_char_p]
fl.flite_feat_set_float.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_float]
_v={}
def say(text,out,name='slt',stretch=1.0):
    if name not in _v: _v[name]=voice(name)
    vv=_v[name]
    feats=ctypes.c_void_p.from_address(vv+0).value  # cst_voice: name ptr first, then features
    return fl.flite_text_to_speech(text.encode(),vv,out.encode())
if __name__=='__main__':
    for n in ['slt','rms','awb']:
        print(n, say('Welcome to Hanbit, your complete Korean learning system. Double-click index dot H T M L to get started.', f'/tmp/v_{n}.wav', n))
