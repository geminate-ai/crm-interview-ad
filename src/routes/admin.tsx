import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { FormEvent, useState } from 'react'

export const Route = createFileRoute('/admin')({ component: AdminLoginPage })

function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@lankaprint.test')
  const [password, setPassword] = useState('Admin!2026')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const response = await fetch('/api/admin/auth/login', {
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
    await navigate({ to: '/admin/dashboard' })
  }

  return (
    <main className="admin-login-shell">
      <section className="admin-login-card">
        <div className="brand-mark small">LP</div>
        <p className="eyebrow">Internal operations</p>
        <h1>Support administration</h1>
        <p className="muted">
          Review fictional customers, registered purchases, warranty records,
          and complaint activity.
        </p>
        <form onSubmit={submit}>
          <label>
            Administrator email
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
            {busy ? 'Signing in…' : 'Open admin dashboard'}
          </button>
        </form>
        <div className="admin-access-note">
          <strong>Seeded assessment access</strong>
          <span>admin@lankaprint.test · Admin!2026</span>
        </div>
        <a className="portal-switch" href="/">
          ← Customer portal
        </a>
      </section>
    </main>
  )
}
