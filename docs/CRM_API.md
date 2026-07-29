# CRM REST API

All routes are customer-scoped. Browser requests authenticate with the supplied
HttpOnly session cookie. Agent tools use a short-lived server-side bearer token issued
by the chat gateway.

Responses never include passwords, session tokens, or API credentials.

| Method | Route | Success |
|---|---|---|
| GET | `/api/crm/me` | Authenticated customer |
| GET | `/api/crm/me/purchases` | `{ purchases: Purchase[] }` |
| GET | `/api/crm/me/purchases/:purchaseId` | Owned purchase |
| GET | `/api/crm/me/complaints` | `{ complaints: Complaint[] }` |
| GET | `/api/crm/me/complaints/:complaintId` | Owned complaint |
| POST | `/api/crm/me/complaints` | Created complaint, HTTP 201 |

## Authentication

```text
Authorization: Bearer <short-lived customer-scoped token>
```

Invalid and expired credentials return `401`. A valid customer requesting another
customer's purchase or complaint receives `404`, avoiding record disclosure.

## Complaint creation

```json
{
  "purchaseId": "pur-nimali-210w",
  "title": "Recurring paper jam",
  "description": "Paper still jams after reloading the tray.",
  "symptoms": ["Paper stops near tray one"],
  "troubleshootingAttempted": ["Reloaded flat paper"],
  "category": "PAPER_FEED"
}
```

Categories: `PAPER_FEED`, `CONNECTIVITY`, `PRINT_QUALITY`, `POWER`, `SAFETY`,
`OTHER`.

The server derives customer, product, serial number, CRM warranty status, status,
identifier, and creation time. Invalid or incomplete input returns `400`. A foreign
purchase returns `404`.

The API validates data and ownership. The agent must separately enforce conversational
confirmation before calling POST.

## Administrator API

The supplied admin portal uses a separate HttpOnly administrator session. Customer
sessions and agent bearer credentials are rejected. Create operations generate their
own identifiers; customer ownership for an admin-created complaint is derived from the
selected purchase.

| Method | Route | Success |
|---|---|---|
| POST | `/api/admin/auth/login` | Creates administrator session |
| POST | `/api/admin/auth/logout` | Clears administrator session |
| GET | `/api/admin/me` | Authenticated administrator |
| GET | `/api/admin/overview` | Dashboard counts and recent complaints |
| GET | `/api/admin/customers` | All fictional customer summaries |
| POST | `/api/admin/customers` | Creates a customer; hashes the supplied password |
| GET | `/api/admin/products` | Product options for purchase registration |
| GET | `/api/admin/purchases` | All registered fictional purchases |
| POST | `/api/admin/purchases` | Registers a purchase and explicit warranty status |
| GET | `/api/admin/complaints` | All fictional complaints |
| POST | `/api/admin/complaints` | Creates a complaint for a selected purchase |

These endpoints are starter infrastructure and are not agent tools.
