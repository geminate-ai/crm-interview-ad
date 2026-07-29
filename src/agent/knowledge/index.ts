import { readFileSync, readdirSync } from 'node:fs'
import { basename, extname, resolve } from 'node:path'

export type Passage = {
  documentId: string
  section: string
  content: string
  score: number
}

type IndexedPassage = Omit<Passage, 'score'> & { terms: string[] }
let cached: IndexedPassage[] | undefined

const tokenize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((term) => term.length > 1)

function splitMarkdown(documentId: string, source: string): IndexedPassage[] {
  const sections = source.split(/(?=^##?\s+)/m)
  return sections
    .map((section) => {
      const [heading = documentId, ...lines] = section.trim().split('\n')
      const content = lines.join('\n').trim()
      return {
        documentId,
        section: heading.replace(/^#+\s*/, ''),
        content,
        terms: tokenize(`${heading} ${content}`),
      }
    })
    .filter((passage) => passage.content)
}

function extractSimplePdf(source: Buffer) {
  const text = source.toString('latin1')
  return [...text.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)]
    .map((match) =>
      match[1]
        .replaceAll('\\(', '(')
        .replaceAll('\\)', ')')
        .replaceAll('\\\\', '\\'),
    )
    .join('\n')
}

function loadPassages(): IndexedPassage[] {
  const directory = resolve(process.cwd(), 'knowledge')
  return readdirSync(directory)
    .sort()
    .flatMap((file) => {
      const path = resolve(directory, file)
      const extension = extname(file)
      const documentId = basename(file)
      if (extension === '.md') {
        return splitMarkdown(documentId, readFileSync(path, 'utf8'))
      }
      if (extension === '.json') {
        const products = JSON.parse(readFileSync(path, 'utf8')) as Array<{
          model: string
          family: string
          features: string[]
          supportedMedia: string[]
        }>
        return products.map((product) => {
          const content = `${product.model}. Family: ${product.family}. Features: ${product.features.join(', ')}. Supported media: ${product.supportedMedia.join(', ')}.`
          return {
            documentId,
            section: product.model,
            content,
            terms: tokenize(`${product.model} ${content}`),
          }
        })
      }
      if (extension === '.pdf') {
        return splitMarkdown(documentId, extractSimplePdf(readFileSync(path)))
      }
      return []
    })
}

export function search(query: string, limit = 5): Passage[] {
  cached ??= loadPassages()
  const queryTerms = tokenize(query)
  if (!queryTerms.length) return []
  const documentFrequency = new Map<string, number>()
  for (const term of new Set(queryTerms)) {
    documentFrequency.set(
      term,
      cached.filter((passage) => passage.terms.includes(term)).length,
    )
  }
  return cached
    .map((passage) => {
      const lengthNormaliser = 1 + passage.terms.length / 120
      const score = queryTerms.reduce((total, term) => {
        const occurrences = passage.terms.filter((value) => value === term).length
        if (!occurrences) return total
        const idf = Math.log((cached!.length + 1) / ((documentFrequency.get(term) ?? 0) + 1)) + 1
        return total + (occurrences * idf) / lengthNormaliser
      }, 0)
      return {
        documentId: passage.documentId,
        section: passage.section,
        content: passage.content,
        score: Number(score.toFixed(4)),
      }
    })
    .filter((passage) => passage.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
}

export function clearKnowledgeCacheForTests() {
  cached = undefined
}
