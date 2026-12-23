import { QRCodeSVG } from 'qrcode.react'
import { ArrowRight, Wordmark } from './icons'
import { appleMobile } from './ios'
import './install-ios.css'

export default function InstallIOS() {
  const installURL = new URL('?ios', location.href).href
  return (
    <main className="ios-install">
      <header>
        <a href="./" aria-label="Luup home">
          <Wordmark />
        </a>
        <a href="?app">
          Open planner <ArrowRight size={17} />
        </a>
      </header>
      <div className="ios-stage">
        <div className="ios-title">
          <img width="80" height="80" alt="" src="./apple-touch-icon.png" />
          <h1>
            Luup for <em>iPhone.</em>
          </h1>
          <p>Install from Safari. After the first launch, Luup works offline.</p>
        </div>
        <section className="ios-card" aria-label="Install Luup">
          {!appleMobile && (
            <div className="ios-transfer">
              <QRCodeSVG
                value={installURL}
                title="Open these steps on iPhone"
                size={126}
                marginSize={3}
              />
              <div>
                <strong>Scan with your iPhone</strong>
                <p>Open this page in Safari to install Luup.</p>
              </div>
            </div>
          )}
          <ol>
            <li>
              <div>
                In Safari, tap <strong>Share</strong>{' '}
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 15V2m-4 4 4-4 4 4M7 10H4v12h16V10h-3" />
                </svg>
                .<p>Look under the ••• menu if needed.</p>
              </div>
            </li>
            <li>
              <div>
                Choose <strong>Add to Home Screen</strong>.
                <p>
                  Enable <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.
                </p>
              </div>
            </li>
            <li>
              <div>
                Tap <strong>Luup</strong> on your Home Screen.
                <p>
                  Already using Luup? Choose <strong>Sync a device</strong> inside the installed app.
                </p>
              </div>
            </li>
          </ol>
          <a href="?app" className="ios-open">
            Continue in browser <ArrowRight size={18} />
          </a>
        </section>
      </div>
    </main>
  )
}
