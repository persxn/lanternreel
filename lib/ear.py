"""Listens to files and prints what it heard, with times: {file: [[word, start], ...]}. Needs: pip install faster-whisper soundfile"""
import json
import sys

import numpy as np
import soundfile
from faster_whisper import WhisperModel

language, *files = sys.argv[1:]
model = WhisperModel("small", device="cpu", compute_type="int8")
heard = {}
for path in files:
    sound, rate = soundfile.read(path, dtype="float32")
    sound = np.interp(np.arange(0, len(sound), rate / 16000), np.arange(len(sound)), sound).astype("float32")
    segments, _ = model.transcribe(sound, language=language, word_timestamps=True)
    heard[path] = [[w.word.strip(), round(float(w.start), 3)] for s in segments for w in s.words]
print(json.dumps(heard))
