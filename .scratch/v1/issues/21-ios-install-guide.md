# 21: iPhone "Add to Home Screen" guide

**What to build:** User story 6 of the spec: iOS shows no install prompt for a web app, so an iPhone or iPad Learner who opens the app in the browser gets a short German guide to "Zum Home-Bildschirm". Found missing in the audit after Unit 6; ticket 01 made the app installable but added no guide.

**Blocked by:** 01 Scaffold and deploy

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] On iPhone and iPad (including iPadOS, which reports itself as a Mac with touch), Home shows the three steps: Teilen → Zum Home-Bildschirm → Hinzufügen
- [x] "Später" hides it on Home for good on that device; Settings keeps showing it while the app is not installed
- [x] Not shown when the app already runs from the Home Screen (`navigator.standalone` or `display-mode: standalone`), nor on Android and desktop, which offer their own install button

## Comments

- 2026-11-29: Done. `src/pages/InstallGuide.tsx`, shown in `HomePage` (dismissible) and `SettingsPage`; tests in `src/pages/install.test.tsx`.
