import { useState } from 'react'

// iOS shows no install prompt, so iPhone and iPad Learners get a short "Add to Home Screen" guide.
// Android and desktop browsers offer their own install button for the web manifest.

/** True in an iPhone or iPad browser, when the app is not already running from the Home Screen. */
function needsInstallGuide(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  const standalone = (navigator as { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true
  return ios && !standalone
}

// Dismissing on Home is kept per device. Storage can be missing or blocked (private mode); then the guide shows again, which is harmless.
const DISMISSED = 'hint.install-guide'

function dismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED) !== null
  } catch {
    return false
  }
}

function markDismissed() {
  try {
    localStorage.setItem(DISMISSED, '1')
  } catch {
    // Storage blocked: the guide comes back next time.
  }
}

/** The steps. On Home it can be put off with "Später"; Settings always shows it while it is needed. */
export function InstallGuide({ dismissible = false }: { dismissible?: boolean }) {
  const [hidden, setHidden] = useState(() => !needsInstallGuide() || (dismissible && dismissed()))
  if (hidden) return null
  return (
    <section aria-labelledby="install-guide-title" className="mt-4 rounded-2xl border border-accent bg-card p-4">
      <h2 id="install-guide-title" className="font-bold">
        App installieren
      </h2>
      <p className="mt-1 text-sm text-mute">So öffnet sich Lǚtú wie eine normale App, ohne Safari-Leiste:</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
        <li>
          Tippe in Safari auf <strong>Teilen</strong> <span aria-hidden>(□ mit Pfeil nach oben)</span>.
        </li>
        <li>
          Wähle <strong>Zum Home-Bildschirm</strong>. Wenn du es nicht siehst, scrolle in der Liste nach unten.
        </li>
        <li>
          Tippe auf <strong>Hinzufügen</strong> und öffne Lǚtú ab jetzt über das Symbol.
        </li>
      </ol>
      {dismissible && (
        <button
          type="button"
          onClick={() => {
            markDismissed()
            setHidden(true)
          }}
          className="mt-3 rounded-xl border-2 border-line px-4 py-2 text-sm font-bold"
        >
          Später
        </button>
      )}
    </section>
  )
}
