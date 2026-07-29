import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { FormEvent, useState } from 'react'

export const Route = createFileRoute('/')({ component: LoginPage })

const demoAccounts = [
  ['nimali@example.test', 'Nimali!210', 'Single printer'],
  ['kasun@example.test', 'Kasun!420', 'Similar InkPro models'],
  ['amara@example.test', 'Amara!900', 'Mixed warranty'],
] as const

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState<string>(demoAccounts[0][0])
  const [password, setPassword] = useState<string>(demoAccounts[0][1])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    setBusy(false)
    if (!response.ok) {
      const body = (await response.json()) as { error?: string }
      setError(body.error ?? 'Unable to sign in.')
      return
    }
    await navigate({ to: '/dashboard' })
  }

  return (
    <main className="login-shell">
      <section className="brand-panel">
        <div className="brand-mark">LP</div>
        <p className="eyebrow">LankaPrint Solutions</p>
        <h1>Printer care, without the runaround.</h1>
        <p className="lead">
          View your registered printers, check service history, and get guided
          support from one secure place.
        </p>
        <div className="service-note">
          <span className="status-dot" />
          Support portal online
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <p className="eyebrow">Customer portal</p>
          <h2>Welcome back</h2>
          <p className="muted">Sign in with a seeded assessment account.</p>
          <form onSubmit={submit}>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in securely'}
            </button>
          </form>

          <div className="demo-accounts">
            <p>Assessment accounts</p>
            {demoAccounts.map(([accountEmail, accountPassword, note]) => (
              <button
                type="button"
                key={accountEmail}
                onClick={() => {
                  setEmail(accountEmail)
                  setPassword(accountPassword)
                }}
              >
                <span>{accountEmail.split('@')[0]}</span>
                <small>{note}</small>
              </button>
            ))}
          </div>
          <a className="portal-switch" href="/admin">
            Administrator portal →
          </a>
        </div>
      </section>
    </main>
  )
}
