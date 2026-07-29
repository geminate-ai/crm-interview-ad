import { describe, expect, it } from 'vitest'
import { search } from '../src/agent/knowledge'

describe('supplied knowledge retrieval', () => {
  it('finds the physical paper-jam guide over policy terminology', () => {
    const results = search('LP Laser 210W paper jam tray')
    expect(results.length).toBeGreaterThan(0)
    expect([
      'troubleshooting-guide.pdf',
      'printer-manual-excerpts.md',
    ]).toContain(results[0].documentId)
    expect(results[0].documentId).not.toBe('complaint-policy.md')
    expect(results[0].content.toLowerCase()).toContain('paper')
  })

  it('finds safety guidance for a burning smell', () => {
    const results = search('burning smell damaged power cable')
    expect(results[0].documentId).toBe('safety-guidance.md')
  })

  it('returns no passages for an empty query', () => {
    expect(search('   ')).toEqual([])
  })
})
