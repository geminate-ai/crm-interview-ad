import { readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const root = process.cwd()
const ignoredDirectories = new Set([
  '.git',
  '.output',
  '.tanstack',
  'node_modules',
  'data',
  'coverage',
  '.venv',
])
const textExtensions = new Set([
  '',
  '.css',
  '.example',
  '.html',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.py',
  '.sh',
  '.toml',
  '.ts',
  '.tsx',
  '.txt',
  '.yaml',
  '.yml',
])
const patterns = [
  { name: 'OpenAI-style key', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { name: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g },
  { name: 'private key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  {
    name: 'populated OPENAI_API_KEY',
    regex: /OPENAI_API_KEY[ \t]*=[ \t]*[^\s#]{12,}/g,
  },
]

const findings: string[] = []
function visit(path: string) {
  const stat = statSync(path)
  if (stat.isDirectory()) {
    if (ignoredDirectories.has(path.split('/').at(-1) ?? '')) return
    for (const entry of readdirSync(path)) visit(join(path, entry))
    return
  }
  if (!textExtensions.has(extname(path))) return
  const content = readFileSync(path, 'utf8')
  for (const pattern of patterns) {
    if (pattern.regex.test(content)) {
      findings.push(`${relative(root, path)}: ${pattern.name}`)
    }
    pattern.regex.lastIndex = 0
  }
}

visit(root)
if (findings.length) {
  console.error('Potential secrets found:')
  for (const finding of findings) console.error(`- ${finding}`)
  process.exitCode = 1
} else {
  console.info('Secret scan passed.')
}
