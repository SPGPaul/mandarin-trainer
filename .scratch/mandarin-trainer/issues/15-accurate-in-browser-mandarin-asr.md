# Accurate free in-browser Mandarin speech recognition

Type: research
Status: open
Blocked by: —

## Question

Which free speech recogniser can run **inside the browser (WASM or WebGPU) on an iPhone Home Screen app** and recognise short Mandarin answers (2–8 characters, e.g. 你好，我要茶) accurately enough to check a speaking Exercise? Whisper-tiny was tested and is too inaccurate (see [Test microphone and speech recognition in an iPhone Home Screen app](11-iphone-mic-test.md)).

Compare at least:
- Whisper base and small (transformers.js, quantised)
- sherpa-onnx WASM with Chinese models (e.g. Paraformer-zh, Zipformer zh)
- Vosk small-cn

For each, cover model download size, iPhone memory limits, recognition latency, licence, and where the model can be hosted at €0 (Cloudflare Pages allows 25 MiB per file; Hugging Face serves with CORS). Also: can any of them score **tones**, or constrain recognition to the expected answer (keyword or grammar mode), which makes checking a known answer much easier?
