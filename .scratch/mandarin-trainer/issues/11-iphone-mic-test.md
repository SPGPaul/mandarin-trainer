# Test microphone and speech recognition in an iPhone Home Screen app

Type: task
Status: claimed
Blocked by: —

## Question

Does an iPhone Home Screen web app get microphone access, and what can it do with it? On a real iPhone, run a tiny test page added to the Home Screen and check: (a) `getUserMedia` microphone permission, (b) whether the Web Speech API recognises zh-CN there, (c) whether a WASM recogniser (Vosk small Chinese model) loads and transcribes. Also run (b) on one Android phone. HITL: the agent builds the test page, and a Learner runs the checklist on their phone. Background: [PWA capabilities on iPhone and Android](03-pwa-capabilities.md).
