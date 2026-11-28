# Test sherpa-onnx recognisers on an iPhone Home Screen app

Type: task
Status: open
Blocked by: —

## Question

Do the sherpa-onnx WASM recognisers recommended in [Accurate free in-browser Mandarin speech recognition](15-accurate-in-browser-mandarin-asr.md) work well enough in an iPhone Home Screen app to check speaking Exercises?

The agent builds and deploys a test page, in the style of [Test microphone and speech recognition in an iPhone Home Screen app](11-iphone-mic-test.md), with:
- the keyword spotter `kws-zipformer-wenetspeech-3.3M`, given the expected answer plus distractor keywords
- `zipformer-ctc-small-zh-int8`
- optionally SenseVoice

Each Learner then records, per model: a correct answer, a wrong word, and a wrong tone (e.g. 买 mǎi vs 卖 mài).

Record for each model: load time, latency, whether the page survives without being reloaded by iOS, and accuracy on correct, wrong-word and wrong-tone answers.
