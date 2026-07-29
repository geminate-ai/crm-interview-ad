import type {
  Complaint,
  ComplaintCreateInput,
  Customer,
  Purchase,
} from '~/shared/domain'

export type CrmClient = {
  me(): Promise<Customer>
  purchases(): Promise<Purchase[]>
  purchase(id: string): Promise<Purchase>
  complaints(): Promise<Complaint[]>
  complaint(id: string): Promise<Complaint>
  createComplaint(input: ComplaintCreateInput): Promise<Complaint>
}

export function createCrmClient(baseUrl: string, token: string): CrmClient {
  const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        ...init?.headers,
      },
    })
    if (!response.ok) throw new Error(`CRM request failed (${response.status})`)
    return (await response.json()) as T
  }
  return {
    me: () => request('/api/crm/me'),
    purchases: async () =>
      (await request<{ purchases: Purchase[] }>('/api/crm/me/purchases')).purchases,
    purchase: (id) => request(`/api/crm/me/purchases/${encodeURIComponent(id)}`),
    complaints: async () =>
      (await request<{ complaints: Complaint[] }>('/api/crm/me/complaints'))
        .complaints,
    complaint: (id) =>
      request(`/api/crm/me/complaints/${encodeURIComponent(id)}`),
    createComplaint: (input) =>
      request('/api/crm/me/complaints', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  }
}
