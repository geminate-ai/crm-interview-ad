import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { FormEvent, useEffect, useRef, useState } from 'react'
import type { Complaint, Customer, Purchase } from '~/shared/domain'

export const Route = createFileRoute('/dashboard')({ component: Dashboard })

type Message = { role: 'user' | 'assistant'; content: string }

function Dashboard() {
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Hello! Tell me what is happening with your printer, and I’ll help you work through it.',
    },
  ])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const conversationId = useRef(`conversation-${crypto.randomUUID()}`)

  useEffect(() => {
    Promise.all([
      fetch('/api/crm/me'),
      fetch('/api/crm/me/purchases'),
      fetch('/api/crm/me/complaints'),
    ]).then(async ([me, purchaseResponse, complaintResponse]) => {
      if (me.status === 401) {
        await navigate({ to: '/' })
        return
      }
      setCustomer((await me.json()) as Customer)
      setPurchases(
        ((await purchaseResponse.json()) as { purchases: Purchase[] }).purchases,
      )
      setComplaints(
        ((await complaintResponse.json()) as { complaints: Complaint[] })
          .complaints,
      )
    })
  }, [navigate])

  async function send(event: FormEvent) {
    event.preventDefault()
    const outgoing = message.trim()
    if (!outgoing || busy) return
    setMessage('')
    setBusy(true)
    setMessages((current) => [
      ...current,
      { role: 'user', content: outgoing },
      { role: 'assistant', content: '' },
    ])
    const response = await fetch('/api/agent/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        conversationId: conversationId.current,
        message: outgoing,
      }),
    })
    if (!response.ok || !response.body) {
      setMessages((current) => {
        const copy = [...current]
        copy[copy.length - 1] = {
          role: 'assistant',
          content: 'I’m unable to connect right now. Please try again shortly.',
        }
        return copy
      })
      setBusy(false)
      return
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      setMessages((current) => {
        const copy = [...current]
        const last = copy[copy.length - 1]
        copy[copy.length - 1] = { ...last, content: last.content + chunk }
        return copy
      })
    }
    setBusy(false)
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' })
    await navigate({ to: '/' })
  }

  return (
    <main className="dashboard-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark small">LP</div>
          <div>
            <strong>LankaPrint Care</strong>
            <span>Customer support portal</span>
          </div>
        </div>
        <div className="account">
          <div className="avatar">{customer?.name.slice(0, 1) ?? '·'}</div>
          <div>
            <strong>{customer?.name ?? 'Loading…'}</strong>
            <span>{customer?.email}</span>
          </div>
          <button onClick={signOut}>Sign out</button>
        </div>
      </header>

      <section className="dashboard-heading">
        <div>
          <p className="eyebrow">Support overview</p>
          <h1>Good day, {customer?.name.split(' ')[0] ?? 'customer'}.</h1>
          <p>Everything registered to your account, at a glance.</p>
        </div>
        <div className="reference-chip">
          Customer ID <strong>{customer?.id ?? '—'}</strong>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="records-column">
          <section className="panel">
            <div className="panel-title">
              <div>
                <p className="eyebrow">Registered devices</p>
                <h2>Your printers</h2>
              </div>
              <span className="count">{purchases.length}</span>
            </div>
            <div className="device-list">
              {purchases.map((purchase) => (
                <article className="device-card" key={purchase.id}>
                  <div className="printer-glyph">▰</div>
                  <div className="device-main">
                    <h3>{purchase.productModel}</h3>
                    <p>Serial {purchase.serialNumber ?? 'Not recorded'}</p>
                    <div className="device-meta">
                      <span>Purchased {purchase.purchasedAt}</span>
                      <span
                        className={
                          purchase.warrantyStatus === 'IN_WARRANTY'
                            ? 'warranty active'
                            : 'warranty expired'
                        }
                      >
                        {purchase.warrantyStatus === 'IN_WARRANTY'
                          ? 'In warranty'
                          : 'Out of warranty'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-title">
              <div>
                <p className="eyebrow">Service history</p>
                <h2>Previous complaints</h2>
              </div>
              <span className="count">{complaints.length}</span>
            </div>
            {complaints.length ? (
              complaints.map((complaint) => (
                <article className="complaint-row" key={complaint.id}>
                  <div>
                    <strong>{complaint.title}</strong>
                    <span>
                      {complaint.productModel} · {complaint.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <span className={`case-status ${complaint.status.toLowerCase()}`}>
                    {complaint.status}
                  </span>
                </article>
              ))
            ) : (
              <p className="empty-state">No previous complaints on this account.</p>
            )}
          </section>
        </div>

        <section className="chat-panel">
          <div className="chat-header">
            <div className="agent-avatar">✦</div>
            <div>
              <h2>Printer support</h2>
              <span><i /> Assistant online</span>
            </div>
          </div>
          <div className="messages" aria-live="polite">
            {messages.map((item, index) => (
              <div className={`message ${item.role}`} key={index}>
                <span>{item.content || '…'}</span>
              </div>
            ))}
          </div>
          <form className="chat-form" onSubmit={send}>
            <label htmlFor="support-message">Describe the issue</label>
            <div>
              <textarea
                id="support-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="For example: My printer keeps jamming near tray 1…"
                rows={2}
                disabled={busy}
              />
              <button disabled={busy || !message.trim()} aria-label="Send message">
                ↑
              </button>
            </div>
            <p>For smoke, burning smells, shocks or liquid: disconnect power safely.</p>
          </form>
        </section>
      </section>
    </main>
  )
}
