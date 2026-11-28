# Accurate free in-browser Mandarin ASR on an iPhone Home Screen PWA

Research for ticket `15-accurate-in-browser-mandarin-asr`. Researched 2026-11-28.

**Question:** which free recogniser can run in the browser (WASM or WebGPU) in an iPhone Home Screen PWA and check short, known Mandarin answers (2–8 characters, e.g. 你好，我要茶) accurately enough? Whisper-tiny was tested on the device and is too inaccurate (ticket 11).

## TL;DR

- **Recommended: sherpa-onnx WebAssembly (Apache-2.0) with a small Chinese Zipformer model.** Whisper is the wrong model family for this. Whisper-small, the smallest Whisper that is passable in Mandarin, still has 3–4× the error rate of the Chinese-specific models, and its quantised files are about 190–290 MiB.
- Use two sherpa-onnx models, both small enough for iOS memory:
  1. **Check the answer:** the keyword spotter `sherpa-onnx-kws-zipformer-wenetspeech-3.3M` (about 13 MB). You give it the *expected answer* as a keyword spelled in **toned** pinyin initials and finals (`n ǐ h ǎo …`), and it fires only if that sequence is heard above a threshold. This constrains decoding to the known answer. It is also the only option here whose units carry tones, so it is somewhat sensitive to tone (not verified, see below).
  2. **Show what was heard:** the offline `sherpa-onnx-zipformer-ctc-small-zh-int8-2025-07-16` (59.8 MiB, Apache-2.0) transcribes freely. Convert its output to pinyin (`pinyin-pro`) and compare it with the expected answer, both without tones (to pass) and with tones (for feedback).
- **SenseVoice-Small int8** (226 MiB) is the most accurate model that fits in sherpa-onnx WASM (AISHELL-1 CER 2.96 % vs Whisper-small 10.04 %). It is a fallback only: its size is close to the memory iOS reliably gives WASM pages, and its weights use the custom FunASR licence.
- **Vosk small-cn** (42 MB, Apache-2.0) has a real grammar mode. But vosk-browser was last released in Dec 2022 and its free-decoding CER is 17–38 %. Keep it as a backup only.
- **No option scores tones directly.** To check tones you would build it yourself: sherpa-onnx forced alignment (zh pinyin model, about 31 MB) gives syllable boundaries, then a JS pitch (F0) tracker classifies each syllable's contour.
- **WebGPU is not available** on the test device. Safari ships WebGPU only from Safari 26 / iOS 26, and the test iPhone runs iOS 18.7. iOS 26 also has an open WebKit bug that makes ONNX models crash from WASM memory growth. Plan on **WASM (CPU) only**.
- **No accuracy figures exist for German-accented learner speech.** All the CER numbers below are for native speakers. Before building the feature, run an on-device test like ticket 11 (see "Next step").

## Constraints that apply to every option

### iOS memory

- Apple publishes no per-tab memory limit. WebKit bug 269777 ("Only ~300 MB of RAM is reliably available to WebAssembly pages", iOS 17, closed as a duplicate of 269937) reports that a page could allocate only "~300MB – ~500MB" on reload, and in one case on an iPhone Xs only 28 MB. https://bugs.webkit.org/show_bug.cgi?id=269777
- Safari does not fail a `memory.grow()` that is too large. It kills and reloads the tab instead. https://bugs.webkit.org/show_bug.cgi?id=221530
- iOS 26 regression: "High memory usage in WASM compilation thread" (status NEW). A commenter says it "causes many AI models loaded through ONNX runtime to fail on iOS 26, when it was perfect on iOS 18". The reports include jetsam kills on an iPhone 16 Pro running iOS 26.6.2. https://bugs.webkit.org/show_bug.cgi?id=304810
- **Practical budget (inference, not measured):** keep model file plus runtime well under about 300 MB. In Emscripten the model file is held twice, once in MEMFS (JS memory) and once inside ONNX Runtime's session, so plan on roughly 2× the file size. A 25–60 MiB model is comfortable, about 230 MiB (SenseVoice / Whisper-small) is risky.
- sherpa-onnx's own WASM build flags set `-s INITIAL_MEMORY=512MB -s ALLOW_MEMORY_GROWTH=1` (`wasm/vad-asr/CMakeLists.txt`, `wasm/kws/CMakeLists.txt`). For iOS, **lower `INITIAL_MEMORY`** (e.g. 64–128 MB) in your own build, otherwise reserving 512 MB up front may itself go over the limit. https://github.com/k2-fsa/sherpa-onnx/blob/master/wasm/vad-asr/CMakeLists.txt

### WebGPU on iOS

- "WebGPU … is now shipping in Safari 26.0 for macOS, iOS, iPadOS, and visionOS." https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- The test device runs iOS 18.7, so it has no WebGPU, and transformers.js falls back to WASM. On iOS 26, bug 304810 above applies.

### €0 hosting

- Cloudflare Pages allows 25 MiB per file and 20,000 files (as stated in the ticket; https://developers.cloudflare.com/pages/platform/limits/).
- Hugging Face `resolve/main/...` URLs send CORS headers. Verified 2026-11-28 with `curl -I -H "Origin: https://example.pages.dev"`: the response echoed `Access-Control-Allow-Origin: https://example.pages.dev` and redirected 307 to a CORS-enabled cache. Any public HF model repo, including the upstream `csukuangfj/*` repos, can therefore be fetched directly from the PWA at €0.
- A file over 25 MiB has to be served from HF, or split into ≤25 MiB chunks on Pages and joined in JS before `FS.writeFile`.
- Cache downloaded models in Cache Storage / IndexedDB so the download happens only once per device.

## Option comparison

Sizes come from the Hugging Face tree API (`/api/models/<repo>/tree/main`) and the GitHub release asset API, queried 2026-11-28. 1 MiB = 1,048,576 bytes.

| Option | Files to download (int8 / q8 unless noted) | Mandarin accuracy (native speech) | Fits iOS memory? | Constrain to expected answer? | Licence | Hosting |
|---|---|---|---|---|---|---|
| Whisper-tiny (tested) | ~40 MiB | failed on device (ticket 11) | yes | no | Apache-2.0 / MIT | HF |
| **Whisper-base** (transformers.js) | encoder 22.1 + merged decoder 51.2 = **~73 MiB** (q4f16 13.5 + 65.4) | worse than small; no Chinese figure in a primary source; tiny already fails | yes | no grammar/KWS | Apache-2.0 | HF (decoder >25 MiB) |
| **Whisper-small** (transformers.js) | encoder 88.0 + merged decoder 149.5 = **~238 MiB**; q4f16 51.9 + 139.1 = ~191 MiB (WebGPU only) | AISHELL-1 CER **10.04 %**, CommonVoice zh 19.6 % | risky | no | Apache-2.0 | HF only |
| **sherpa-onnx + SenseVoice-Small** | `model.int8.onnx` **226.1 MiB** + tokens 0.3 MiB | AISHELL-1 CER **2.96 %**, CommonVoice zh 10.78 % | risky | no (no hotwords) | FunASR model licence (custom) | HF only |
| **sherpa-onnx + Paraformer-zh-small** | `model.int8.onnx` **78.0 MiB** | not published for small; Paraformer-zh large: AISHELL-1 1.95 % | yes | no ("only transducer models support hotwords") | FunASR model licence (ModelScope origin) | HF (>25 MiB) |
| **sherpa-onnx + Zipformer-CTC-small-zh (offline, 2025-07-16)** | `model.int8.onnx` **59.8 MiB** + bbpe 0.24 MiB | not published | yes | via own HLG/TLG graph (`ctcFstDecoderConfig`) only; hard | Apache-2.0 | HF (>25 MiB) |
| **sherpa-onnx + streaming Zipformer-CTC-small-zh (2025-04-01)** | `model.int8.onnx` **25.12 MiB** (26,342,340 B, just over the Pages limit) | not published | yes | same as above | Apache-2.0 | HF or 2 chunks |
| **sherpa-onnx KWS zipformer-wenetspeech-3.3M** | encoder 12 MB + decoder 0.66 MB + joiner 0.25 MB + tokens (~13 MB) | n/a (yes/no detector) | yes | **yes, the keyword *is* the expected answer**, toned pinyin units | Apache-2.0 (sherpa-onnx model release) | Pages (each file <25 MiB) |
| **Vosk small-cn 0.22** (vosk-browser) | **42 MB** tar.gz | CER 23.54 (SpeechIO-02), 38.29 (SpeechIO-06), 17.15 (THCHS) | yes | **yes, grammar** (`new KaldiRecognizer(sampleRate, grammar)`) | Apache-2.0 | Pages (42 MB → split) or HF |

Sources for the table:
- Whisper ONNX files: https://huggingface.co/onnx-community/whisper-base/tree/main/onnx, https://huggingface.co/onnx-community/whisper-small/tree/main/onnx, https://huggingface.co/Xenova/whisper-small/tree/main/onnx. Per-module dtype (`dtype: {encoder_model: ..., decoder_model_merged: ...}`), and the note that Whisper is "extremely sensitive to quantization settings: especially of the encoder": https://huggingface.co/docs/transformers.js/guides/dtypes. Licence tag `license:apache-2.0`: https://huggingface.co/openai/whisper-small
- CER figures for Whisper-S, SenseVoice-S and Paraformer-zh are from FunAudioLLM paper Table 6 (AISHELL-1 test: Whisper-S 10.04, Whisper-L-V3 5.14, SenseVoice-S 2.96, Paraformer-zh 1.95; CommonVoice zh-CN: 19.60 / 12.55 / 10.78 / 10.30). Table 7 lists params (Whisper-S 224M, SenseVoice-S 234M, Paraformer-zh 220M) and 10 s latency on an A800 GPU (518 / 70 / 100 ms). https://arxiv.org/html/2407.04051
- SenseVoice int8: https://huggingface.co/csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2025-09-09 (226.13 MiB), https://huggingface.co/csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17 (228.15 MiB; its LICENSE points to the FunASR licence). The FunASR licence grants "use, copy, modify, and share" and requires attributing the source and author and keeping model names (§2.2). The SenseVoice README says commercial use is permitted when the licence is followed (GitHub issue #334). https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE, https://github.com/FunAudioLLM/SenseVoice
- Paraformer-zh-small: https://huggingface.co/csukuangfj/sherpa-onnx-paraformer-zh-small-2024-03-09 (from ModelScope `crazyant/speech_paraformer_asr_nat-zh-cn-16k-common-vocab8358-onnx`)
- Zipformer CTC small: https://huggingface.co/csukuangfj/sherpa-onnx-zipformer-ctc-small-zh-int8-2025-07-16 and https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-small-ctc-zh-int8-2025-04-01 (both `license: apache-2.0`)
- KWS model release (`sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01.tar.bz2`, 31.1 MiB including test files; the extracted files needed are listed in `wasm/kws/assets/README.md` at 12M / 660K / 247K): https://github.com/k2-fsa/sherpa-onnx/releases/tag/kws-models, https://github.com/k2-fsa/sherpa-onnx/blob/master/wasm/kws/assets/README.md
- Hotwords only for transducers: "Only transducer models support hotwords in sherpa-onnx", which needs `modified_beam_search`. https://k2-fsa.github.io/sherpa/onnx/hotwords/index.html
- Vosk models table (sizes, CER, Apache 2.0; "most small models support changing the vocabulary at runtime"): https://alphacephei.com/vosk/models. vosk-browser 0.0.8, Apache-2.0, published 2022-12-25 (npm registry). Typings `new (sampleRate: number, grammar?: string)`: https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/model.d.ts
- sherpa-onnx is Apache-2.0, latest release v2.0.3 (2026-11-22): https://github.com/k2-fsa/sherpa-onnx/releases

### Latency

No primary source measures any of these models on an iPhone in WASM. The estimates below are scaled from the on-device Whisper-tiny result (about 1.5 s for 3 s of audio, 39M params) and are **not measured**:

- Whisper-base (74M, autoregressive) takes about 2–4 s; Whisper-small (244M) about 6–12 s. Both are too slow for a quiz loop.
- SenseVoice (234M) and Paraformer are non-autoregressive, roughly 5× faster than Whisper-small per the FunAudioLLM paper. Even so, SenseVoice probably takes about 1–3 s per clip on one WASM thread.
- Zipformer-CTC-small (about 60 MiB int8) and the 3.3M KWS model should take well under 1 s for a 3 s clip.
- sherpa-onnx WASM runs single-threaded by default (`numThreads: 1` in `sherpa-onnx-asr.js`; no `-pthread` in the build flags), so it needs no COOP/COEP headers or SharedArrayBuffer.

## Constraining decoding to the expected answer

- **sherpa-onnx keyword spotting:** this is the most direct fit. You configure keywords as token sequences. For the Chinese model the token type is `ppinyin` ("partial pinyin, it splits pinyin into initial and final"), with tone marks on the finals, e.g. `x iǎo ài tóng x ué :2.0 #0.6 @小爱同学`. Each keyword can have its own boosting score `:` and trigger threshold `#` (0–1, "minimum acoustic probability"). The browser API takes the keywords string at construction (`createKws(Module, {keywords: 'n ǐ h ǎo … @你好…', keywordsThreshold, keywordsScore, …})`), and `getResult(stream).keyword` is non-empty when the keyword fires. https://k2-fsa.github.io/sherpa/onnx/kws/index.html, https://github.com/k2-fsa/sherpa-onnx/blob/master/wasm/kws/sherpa-onnx-kws.js
  - The JS wrapper exposes `createStream()` without per-stream keywords. Either **build one `Kws` instance per exercise** (the model is about 13 MB, so this is cheap) or register all phrases of a lesson at once and check that the *expected* one fired.
  - Include a few **distractor keywords** (common wrong answers) so that a near miss reports which phrase was heard instead of only "nothing".
  - The KWS docs mention only a CLI and Android, but the repo does include `wasm/kws/` (index.html, app.js, sherpa-onnx-kws.js). https://github.com/k2-fsa/sherpa-onnx/tree/master/wasm/kws
  - The keyword tokens come from `sherpa-onnx-cli text2token` (Python). The app's content pipeline can generate them ahead of time, so no pinyin conversion runs on the phone.
- **Vosk grammar:** `new model.KaldiRecognizer(16000, JSON.stringify(["你好 我 要 茶", "[unk]"]))`. The words must exist in the model's lexicon. Grammar mode always outputs one of the listed phrases (or `[unk]`), so it also needs distractors.
- **sherpa-onnx CTC + FST graph** (`ctcFstDecoderConfig.graph`, an HLG/TLG): a real grammar for CTC models. Building the graphs needs the k2/icefall toolchain, so it is too heavy for this project.
- **Free transcription, then compare pinyin:** works with any recogniser. Convert both the hypothesis and the expected answer to pinyin with `pinyin-pro` (MIT, v3.29.5) and compare them toneless (to pass) and toned (for feedback). This tolerates homophone-character errors such as 要/药, which is what matters for a speaking check. https://www.npmjs.com/package/pinyin-pro
- **Whisper:** no grammar or keyword mode in transformers.js. Free decoding only.

## Tone scoring

- **No candidate outputs a tone score.** A Chinese recogniser with a language model will often "correct" a wrong tone into the right character, so getting the right characters back does not prove the tones were right.
- **KWS with toned `ppinyin` units:** each final carries its tone (`iǎo`, `óng`), so a wrong tone should lower the acoustic probability under the threshold. This is plausible but **not verified**, and the threshold needs tuning per learner.
- **DIY tone check:** sherpa-onnx's 2026 WASM forced aligner (`wasm/forced-alignment/`) uses the Chinese models `zh-aishell3-pinyin` / `zh-biaobei-pinyin` / `zh-large-pinyin` (about 31 MB each, from lars76/forced-alignment-chinese; licence follows upstream). `aligner.compute(stream, text)` returns tiers of intervals with start/end times. From those syllable boundaries, an F0 tracker (YIN/autocorrelation in JS) can classify each syllable's contour (flat-high / rising / dip / falling). It gives timings only, with no goodness score. https://github.com/k2-fsa/sherpa-onnx/releases/tag/fa-models, https://github.com/k2-fsa/sherpa-onnx/blob/master/scripts/mfa/README.md, https://github.com/k2-fsa/sherpa-onnx/tree/master/wasm/forced-alignment
- The "ToneCtc" model type that appears in `sherpa-onnx-asr.js` is **T-one, a Russian telephony model**, not Mandarin tones. https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-ctc/index.html

## Recommendation

1. **Runtime:** sherpa-onnx WASM (SIMD, single-thread), from your own Emscripten build of `wasm/kws` and `wasm/vad-asr` with an **empty `assets/`** and **`INITIAL_MEMORY` lowered**. Build it in a free GitHub Actions job, as upstream's `.github/workflows/wasm-simd-hf-space-*.yaml` workflows do. Host the `.js` and `.wasm` (about 11 MB) on Cloudflare Pages.
2. **Check (pass/fail):** KWS 3.3M (about 13 MB, Pages-hostable) with the expected answer plus 2–3 distractors as toned-ppinyin keywords, generated by the content pipeline.
3. **Feedback ("we heard: …"):** offline Zipformer-CTC-small-zh int8 (59.8 MiB, loaded from HF with CORS and cached), then compare with the expected answer via pinyin-pro. If its accuracy disappoints on learners, swap in Paraformer-zh-small (78 MiB) or, if memory allows on the phones, SenseVoice-int8 (226 MiB). It is the same API, and only `modelConfig` changes.
4. **Tones:** report toned-pinyin differences from step 3 as advice only. A real tone checker (forced alignment + F0) is a separate later ticket.
5. **Drop** the Whisper path, and keep Vosk only as a fallback if sherpa-onnx WASM misbehaves on iOS.

### Minimal integration sketch

Built `sherpa-onnx-wasm-main-*.js` plus `sherpa-onnx-asr.js` / `sherpa-onnx-kws.js` from the repo. The models are written into the Emscripten FS at runtime instead of using `--preload-file`.

```js
// worker.js  (importScripts works in a classic worker)
importScripts('sherpa-onnx-asr.js', 'sherpa-onnx-kws.js', 'sherpa-onnx-wasm-main-asr.js'); // defines Module

const HF = 'https://huggingface.co/csukuangfj/sherpa-onnx-zipformer-ctc-small-zh-int8-2025-07-16/resolve/main/';

async function cachedBytes(url) {               // fetch once, then serve from Cache Storage
  const cache = await caches.open('asr-models-v1');
  let res = await cache.match(url);
  if (!res) { res = await fetch(url); await cache.put(url, res.clone()); }
  return new Uint8Array(await res.arrayBuffer());
}

let asr;
Module.onRuntimeInitialized = async () => {
  Module.FS.writeFile('/zipformer-ctc.onnx', await cachedBytes(HF + 'model.int8.onnx'));
  Module.FS.writeFile('/tokens.txt',        await cachedBytes(HF + 'tokens.txt'));
  asr = new OfflineRecognizer({
    modelConfig: { zipformerCtc: { model: '/zipformer-ctc.onnx' }, tokens: '/tokens.txt', numThreads: 1 },
  }, Module);
  // KWS: write encoder/decoder/joiner/tokens from /models/kws/ on Pages the same way, then:
  // kws = createKws(Module, { ...modelConfig, keywords: exercise.kwsLine, keywordsThreshold: 0.25 });
  postMessage({ ready: true });
};

onmessage = ({ data: { samples /* Float32Array, 16 kHz mono */ } }) => {
  const s = asr.createStream();
  s.acceptWaveform(16000, samples);
  asr.decode(s);
  const text = asr.getResult(s).text;
  s.free();
  postMessage({ text });
};
```

```js
// main thread: record → 16 kHz Float32 → worker → compare
import { pinyin } from 'pinyin-pro';
const norm = (h, toned) =>
  pinyin(h.replace(/[^一-鿿]/g, ''), { toneType: toned ? 'symbol' : 'none', type: 'array' }).join(' ');
function grade(heard, expected) {
  if (norm(heard, true) === norm(expected, true)) return 'correct';
  if (norm(heard, false) === norm(expected, false)) return 'check-tones';
  return 'try-again';
}
// resample: new OfflineAudioContext(1, Math.ceil(buf.duration*16000), 16000) as in wasm/forced-alignment/app-fa.js
```

The KWS line for an exercise, precomputed by `sherpa-onnx-cli text2token --tokens-type ppinyin`, looks like `n ǐ h ǎo w ǒ y ào ch á @你好我要茶` (format per the KWS docs; exact tokens must be produced by the tool against the model's `tokens.txt`).

## Next step (needed before committing)

Run a ticket-11-style on-device test on the iOS 18.7 iPhone with one page that loads the KWS 3.3M model, Zipformer-CTC-small and (optionally) SenseVoice-int8. Record about 10 answers per colleague: correct, wrong word, and wrong tone. Measure load time, latency, peak survival (no reload) and pass/fail agreement. This is the only way to get learner-accent accuracy and real iOS memory behaviour. No primary source covers either.

## Unverified / gaps

- No CER is published for Zipformer-CTC-small-zh, Paraformer-zh-small or the KWS model.
- Whether KWS rejects wrong tones has not been tested.
- The latency figures are estimates.
- The k2-fsa Hugging Face WASM demo Spaces for SenseVoice / Paraformer (`k2-fsa/web-assembly-vad-asr-sherpa-onnx-zh-en-*`) returned 401 on 2026-11-28 (private or removed). Only `k2-fsa/web-assembly-vad-asr-sherpa-onnx-zh-zipformer-ctc` is public, with a 350.7 MiB `.data` file (model packed in) and an 11.18 MiB `.wasm`. Prebuilt WASM ASR tarballs were last attached to releases at v1.13.7. Plan on building your own.
- Whether GitHub release downloads send CORS headers was not verified. Use HF instead.
