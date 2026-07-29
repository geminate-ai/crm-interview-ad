import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import type { Admin } from '~/shared/domain'
import type {
  AdminComplaintRow,
  AdminCustomerRow,
  AdminProductRow,
  AdminPurchaseRow,
} from '~/server/admin'

export const Route = createFileRoute('/admin_/dashboard')({
  component: AdminDashboard,
})

type AdminOverview = {
  stats: {
    customers: number
    purchases: number
    complaints: number
    openComplaints: number
    inWarranty: number
  }
  recentComplaints: AdminComplaintRow[]
}

type AdminTab = 'overview' | 'customers' | 'purchases' | 'complaints'
type CreateMode = Exclude<AdminTab, 'overview'>

function AdminDashboard() {
  const navigate = useNavigate()
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([])
  const [products, setProducts] = useState<AdminProductRow[]>([])
  const [purchases, setPurchases] = useState<AdminPurchaseRow[]>([])
  const [complaints, setComplaints] = useState<AdminComplaintRow[]>([])
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')
  const [createMode, setCreateMode] = useState<CreateMode | null>(null)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const loadDashboard = useCallback(async () => {
    const [
      me,
      overviewResponse,
      customerResponse,
      productResponse,
      purchaseResponse,
      complaintResponse,
    ] = await Promise.all([
      fetch('/api/admin/me'),
      fetch('/api/admin/overview'),
      fetch('/api/admin/customers'),
      fetch('/api/admin/products'),
      fetch('/api/admin/purchases'),
      fetch('/api/admin/complaints'),
    ])
    if (me.status === 401) {
      await navigate({ to: '/admin' })
      return
    }
    setAdmin((await me.json()) as Admin)
    setOverview((await overviewResponse.json()) as AdminOverview)
    setCustomers(
      ((await customerResponse.json()) as { customers: AdminCustomerRow[] })
        .customers,
    )
    setProducts(
      ((await productResponse.json()) as { products: AdminProductRow[] })
        .products,
    )
    setPurchases(
      ((await purchaseResponse.json()) as { purchases: AdminPurchaseRow[] })
        .purchases,
    )
    setComplaints(
      ((await complaintResponse.json()) as {
        complaints: AdminComplaintRow[]
      }).complaints,
    )
  }, [navigate])

  useEffect(() => {
    loadDashboard().finally(() => setLoading(false))
  }, [loadDashboard])

  const normalisedQuery = query.trim().toLowerCase()
  const visibleCustomers = useMemo(
    () =>
      customers.filter((customer) =>
        `${customer.name} ${customer.email} ${customer.id}`
          .toLowerCase()
          .includes(normalisedQuery),
      ),
    [customers, normalisedQuery],
  )
  const visiblePurchases = useMemo(
    () =>
      purchases.filter((purchase) =>
        `${purchase.customerName} ${purchase.customerEmail} ${purchase.productModel} ${purchase.serialNumber ?? ''}`
          .toLowerCase()
          .includes(normalisedQuery),
      ),
    [purchases, normalisedQuery],
  )
  const visibleComplaints = useMemo(
    () =>
      complaints.filter((complaint) =>
        `${complaint.customerName} ${complaint.productModel} ${complaint.title} ${complaint.category} ${complaint.status}`
          .toLowerCase()
          .includes(normalisedQuery),
      ),
    [complaints, normalisedQuery],
  )

  async function signOut() {
    await fetch('/api/admin/auth/logout', { method: 'POST' })
    await navigate({ to: '/admin' })
  }

  function changeTab(tab: AdminTab) {
    setActiveTab(tab)
    setQuery('')
    setNotice('')
  }

  async function recordCreated(mode: CreateMode) {
    setCreateMode(null)
    await loadDashboard()
    setNotice(
      `${mode === 'customers' ? 'Customer' : mode === 'purchases' ? 'Purchase' : 'Complaint'} created successfully.`,
    )
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <div className="brand-lockup">
          <div className="brand-mark small">LP</div>
          <div>
            <strong>LankaPrint Operations</strong>
            <span>Assessment administration</span>
          </div>
        </div>
        <div className="account">
          <div className="avatar admin-avatar">
            {admin?.name.slice(0, 1) ?? '·'}
          </div>
          <div>
            <strong>{admin?.name ?? 'Loading…'}</strong>
            <span>{admin?.email}</span>
          </div>
          <button onClick={signOut}>Sign out</button>
        </div>
      </header>

      <section className="admin-page">
        <div className="admin-heading">
          <div>
            <p className="eyebrow">Operations overview</p>
            <h1>Customer support dashboard</h1>
            <p>
              Manage fictional customer, purchase, and complaint records.
            </p>
          </div>
          <span className="admin-readonly">Admin access</span>
        </div>

        <nav className="admin-tabs" aria-label="Admin sections">
          {(
            [
              ['overview', 'Overview'],
              ['customers', `Customers · ${customers.length}`],
              ['purchases', `Purchases · ${purchases.length}`],
              ['complaints', `Complaints · ${complaints.length}`],
            ] as Array<[AdminTab, string]>
          ).map(([tab, label]) => (
            <button
              key={tab}
              className={activeTab === tab ? 'active' : ''}
              onClick={() => changeTab(tab)}
            >
              {label}
            </button>
          ))}
        </nav>

        {loading ? (
          <section className="admin-loading">Loading dashboard…</section>
        ) : (
          <>
            {activeTab === 'overview' && overview && (
              <Overview overview={overview} customers={customers} />
            )}
            {activeTab !== 'overview' && (
              <div className="admin-toolbar">
                <div>
                  <h2>
                    {activeTab[0].toUpperCase() + activeTab.slice(1)}
                  </h2>
                  <span>Search the fictional assessment records</span>
                </div>
                <div className="admin-toolbar-actions">
                  <label>
                    <span className="sr-only">Search {activeTab}</span>
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={`Search ${activeTab}…`}
                    />
                  </label>
                  <button
                    className="admin-create-button"
                    onClick={() => setCreateMode(activeTab)}
                  >
                    + Add {activeTab.slice(0, -1)}
                  </button>
                </div>
              </div>
            )}
            {notice && (
              <p className="admin-success" role="status">
                {notice}
              </p>
            )}
            {activeTab === 'customers' && (
              <CustomerTable customers={visibleCustomers} />
            )}
            {activeTab === 'purchases' && (
              <PurchaseTable purchases={visiblePurchases} />
            )}
            {activeTab === 'complaints' && (
              <ComplaintTable complaints={visibleComplaints} />
            )}
          </>
        )}
      </section>
      {createMode && (
        <CreateRecordDialog
          mode={createMode}
          customers={customers}
          products={products}
          purchases={purchases}
          onClose={() => setCreateMode(null)}
          onCreated={recordCreated}
        />
      )}
    </main>
  )
}

function Overview({
  overview,
  customers,
}: {
  overview: AdminOverview
  customers: AdminCustomerRow[]
}) {
  const stats = [
    ['Customers', overview.stats.customers, 'Fictional accounts'],
    ['Purchases', overview.stats.purchases, `${overview.stats.inWarranty} in warranty`],
    ['Complaints', overview.stats.complaints, `${overview.stats.openComplaints} currently open`],
  ] as const
  return (
    <>
      <section className="admin-stat-grid">
        {stats.map(([label, value, note]) => (
          <article className="admin-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{note}</small>
          </article>
        ))}
      </section>
      <section className="admin-overview-grid">
        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="eyebrow">Latest activity</p>
              <h2>Recent complaints</h2>
            </div>
          </div>
          {overview.recentComplaints.length ? (
            overview.recentComplaints.map((complaint) => (
              <article className="admin-activity-row" key={complaint.id}>
                <div>
                  <strong>{complaint.title}</strong>
                  <span>
                    {complaint.customerName} · {complaint.productModel}
                  </span>
                </div>
                <span className={`case-status ${complaint.status.toLowerCase()}`}>
                  {complaint.status}
                </span>
              </article>
            ))
          ) : (
            <p className="empty-state">No complaint activity.</p>
          )}
        </div>
        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="eyebrow">Account coverage</p>
              <h2>Customers</h2>
            </div>
          </div>
          {customers.map((customer) => (
            <article className="admin-customer-summary" key={customer.id}>
              <div className="avatar">{customer.name.slice(0, 1)}</div>
              <div>
                <strong>{customer.name}</strong>
                <span>{customer.email}</span>
              </div>
              <small>
                {customer.purchaseCount}{' '}
                {customer.purchaseCount === 1 ? 'printer' : 'printers'}
              </small>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

function CustomerTable({ customers }: { customers: AdminCustomerRow[] }) {
  return (
    <AdminTable
      headings={['Customer', 'Customer ID', 'Purchases', 'Complaints']}
      rows={customers.map((customer) => [
        <div className="table-primary" key="customer">
          <strong>{customer.name}</strong>
          <span>{customer.email}</span>
        </div>,
        customer.id,
        String(customer.purchaseCount),
        String(customer.complaintCount),
      ])}
    />
  )
}

function PurchaseTable({ purchases }: { purchases: AdminPurchaseRow[] }) {
  return (
    <AdminTable
      headings={['Product', 'Customer', 'Serial number', 'Purchased', 'Warranty']}
      rows={purchases.map((purchase) => [
        <div className="table-primary" key="product">
          <strong>{purchase.productModel}</strong>
          <span>{purchase.id}</span>
        </div>,
        <div className="table-primary" key="customer">
          <strong>{purchase.customerName}</strong>
          <span>{purchase.customerEmail}</span>
        </div>,
        purchase.serialNumber ?? 'Not recorded',
        purchase.purchasedAt,
        <span
          className={
            purchase.warrantyStatus === 'IN_WARRANTY'
              ? 'warranty active'
              : 'warranty expired'
          }
          key="warranty"
        >
          {purchase.warrantyStatus === 'IN_WARRANTY'
            ? 'In warranty'
            : 'Out of warranty'}
        </span>,
      ])}
    />
  )
}

function ComplaintTable({
  complaints,
}: {
  complaints: AdminComplaintRow[]
}) {
  return (
    <AdminTable
      headings={['Complaint', 'Customer', 'Product', 'Category', 'Status', 'Created']}
      rows={complaints.map((complaint) => [
        <div className="table-primary" key="complaint">
          <strong>{complaint.title}</strong>
          <span>{complaint.id}</span>
        </div>,
        complaint.customerName,
        complaint.productModel,
        complaint.category.replaceAll('_', ' '),
        <span className={`case-status ${complaint.status.toLowerCase()}`} key="status">
          {complaint.status}
        </span>,
        complaint.createdAt.slice(0, 10),
      ])}
    />
  )
}

function CreateRecordDialog({
  mode,
  customers,
  products,
  purchases,
  onClose,
  onCreated,
}: {
  mode: CreateMode
  customers: AdminCustomerRow[]
  products: AdminProductRow[]
  purchases: AdminPurchaseRow[]
  onClose: () => void
  onCreated: (mode: CreateMode) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const singular =
    mode === 'customers'
      ? 'customer'
      : mode === 'purchases'
        ? 'purchase'
        : 'complaint'

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose, saving])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const data = new FormData(event.currentTarget)
    const lines = (name: string) =>
      String(data.get(name) ?? '')
        .split('\n')
        .map((value) => value.trim())
        .filter(Boolean)

    let body: Record<string, unknown>
    if (mode === 'customers') {
      body = {
        name: data.get('name'),
        email: data.get('email'),
        password: data.get('password'),
      }
    } else if (mode === 'purchases') {
      body = {
        customerId: data.get('customerId'),
        productId: data.get('productId'),
        serialNumber: data.get('serialNumber'),
        purchasedAt: data.get('purchasedAt'),
        warrantyStatus: data.get('warrantyStatus'),
      }
    } else {
      body = {
        purchaseId: data.get('purchaseId'),
        title: data.get('title'),
        description: data.get('description'),
        symptoms: lines('symptoms'),
        troubleshootingAttempted: lines('troubleshootingAttempted'),
        category: data.get('category'),
        status: data.get('status'),
      }
    }

    try {
      const response = await fetch(`/api/admin/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = (await response.json().catch(() => ({}))) as {
        error?: string
      }
      if (!response.ok) {
        setError(result.error ?? `Unable to create ${singular}.`)
        return
      }
      await onCreated(mode)
    } catch {
      setError(`Unable to create ${singular}. Please try again.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-dialog-title"
      >
        <div className="admin-modal-heading">
          <div>
            <p className="eyebrow">New record</p>
            <h2 id="admin-dialog-title">Add {singular}</h2>
          </div>
          <button
            type="button"
            className="admin-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <form className="admin-create-form" onSubmit={submit}>
          {mode === 'customers' && <CustomerFields />}
          {mode === 'purchases' && (
            <PurchaseFields customers={customers} products={products} />
          )}
          {mode === 'complaints' && (
            <ComplaintFields purchases={purchases} />
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="admin-modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={
                saving ||
                (mode === 'purchases' &&
                  (!customers.length || !products.length)) ||
                (mode === 'complaints' && !purchases.length)
              }
            >
              {saving ? 'Saving…' : `Create ${singular}`}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function CustomerFields() {
  return (
    <>
      <label>
        Full name
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          autoFocus
          placeholder="e.g. Tharushi Jayasinghe"
        />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          placeholder="customer@example.test"
        />
      </label>
      <label>
        Temporary password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />
      </label>
      <p className="admin-field-note">
        The password is hashed before storage and is never returned by the API.
      </p>
    </>
  )
}

function PurchaseFields({
  customers,
  products,
}: {
  customers: AdminCustomerRow[]
  products: AdminProductRow[]
}) {
  return (
    <>
      <div className="admin-form-grid">
        <label>
          Customer
          <select name="customerId" required autoFocus>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name} · {customer.email}
              </option>
            ))}
          </select>
        </label>
        <label>
          Product
          <select name="productId" required>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.model}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Serial number
        <input
          name="serialNumber"
          maxLength={100}
          placeholder="Optional"
        />
      </label>
      <div className="admin-form-grid">
        <label>
          Purchase date
          <input
            name="purchasedAt"
            type="date"
            required
            defaultValue={new Date().toISOString().slice(0, 10)}
          />
        </label>
        <label>
          CRM warranty status
          <select name="warrantyStatus" required defaultValue="IN_WARRANTY">
            <option value="IN_WARRANTY">In warranty</option>
            <option value="OUT_OF_WARRANTY">Out of warranty</option>
          </select>
        </label>
      </div>
      <p className="admin-field-note">
        Warranty status is recorded explicitly. It is not calculated from the
        purchase date.
      </p>
    </>
  )
}

function ComplaintFields({
  purchases,
}: {
  purchases: AdminPurchaseRow[]
}) {
  return (
    <>
      <label>
        Purchased product
        <select name="purchaseId" required autoFocus>
          {purchases.map((purchase) => (
            <option key={purchase.id} value={purchase.id}>
              {purchase.customerName} · {purchase.productModel} ·{' '}
              {purchase.serialNumber ?? 'No serial'}
            </option>
          ))}
        </select>
      </label>
      <label>
        Complaint title
        <input name="title" required minLength={5} maxLength={120} />
      </label>
      <label>
        Description
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={4000}
          rows={4}
        />
      </label>
      <div className="admin-form-grid">
        <label>
          Symptoms
          <textarea
            name="symptoms"
            required
            rows={3}
            placeholder={'One symptom per line'}
          />
        </label>
        <label>
          Troubleshooting attempted
          <textarea
            name="troubleshootingAttempted"
            rows={3}
            placeholder={'One action per line (optional)'}
          />
        </label>
      </div>
      <div className="admin-form-grid">
        <label>
          Category
          <select name="category" required defaultValue="OTHER">
            <option value="PAPER_FEED">Paper feed</option>
            <option value="CONNECTIVITY">Connectivity</option>
            <option value="PRINT_QUALITY">Print quality</option>
            <option value="POWER">Power</option>
            <option value="SAFETY">Safety</option>
            <option value="OTHER">Other</option>
          </select>
        </label>
        <label>
          Status
          <select name="status" required defaultValue="OPEN">
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </label>
      </div>
      <p className="admin-field-note">
        Customer ownership is derived from the selected purchase on the server.
      </p>
    </>
  )
}

function AdminTable({
  headings,
  rows,
}: {
  headings: string[]
  rows: Array<Array<React.ReactNode>>
}) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="admin-no-results">No matching records.</p>}
    </div>
  )
}
