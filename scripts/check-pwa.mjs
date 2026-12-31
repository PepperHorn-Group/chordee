import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createContext, runInContext, runInNewContext } from 'node:vm'

const dist = process.argv[2] ?? 'dist'
const read = (file) => readFile(join(dist, file), 'utf8')

const html = await read('index.html')
const manifests = html.match(/<link\b[^>]*\srel=["']manifest["'][^>]*>/gi) ?? []
assert.equal(manifests.length, 1, 'Expected one manifest link in index.html')
assert.match(manifests[0], /\shref=["']\/manifest\.webmanifest["']/, 'Expected the generated manifest URL')

const manifest = JSON.parse(await read('manifest.webmanifest'))
assert.equal(manifest.start_url, '/', 'Manifest should launch the editor')
assert.equal(manifest.scope, '/', 'Manifest should keep the root scope')

const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
const registers = scripts.filter(([, attrs]) => /\ssrc=["']\/registerSW\.js["']/.test(attrs))
assert.equal(registers.length, 1, 'Expected one registration script in index.html')
const registerCall = /\bserviceWorker\s*\.\s*register\s*\(/g
assert.ok(scripts.every(([, , body]) => !body.match(registerCall)), 'Unexpected inline registration')

const register = await read('registerSW.js')
assert.equal((register.match(registerCall) ?? []).length, 1, 'Expected one service worker registration')
const registrations = []
runInNewContext(register, {
  navigator: { serviceWorker: { register: (url, options) => registrations.push([url, options.scope]) } },
}, { filename: 'registerSW.js', timeout: 1000 })
assert.deepEqual(registrations, [['/sw.js', '/']], 'Expected one generated worker registration at root scope')

const worker = await read('sw.js')
const workbox = worker.match(/\bimportScripts\(["'`]\.\/(workbox-[\w-]+\.js)["'`]\)/)?.[1]
assert.ok(workbox, 'Expected the generated Workbox module reference')
const workboxSource = await read(workbox)

const chunks = await readdir(join(dist, '_astro'))
const pdfChunks = chunks.filter((file) => /^PdfExportDialog\.[\w-]+\.js$/.test(file))
assert.equal(pdfChunks.length, 1, 'Expected one on-demand PDF chunk')
assert.equal(chunks.filter((file) => /^chordl-smplr\.[\w-]+\.js$/.test(file)).length, 1,
  'Expected one chordl-smplr chunk so the worker can exclude it from precache')
const precachedUrls = [...worker.matchAll(/\burl:\s*["'`]([^"'`]+)["'`]/g)]
  .map(([, url]) => new URL(url, 'https://chordee.invalid/').pathname)
const editorModules = [...html.matchAll(/\b(?:component|renderer)-url="([^"]+\.js)"/g)]
  .map(([, url]) => url)
assert.equal(editorModules.length, 2, 'Expected the editor component and renderer in index.html')
for (const url of editorModules) {
  assert.ok(precachedUrls.includes(url), `Expected the editor shell to precache ${url}`)
}
assert.ok(!precachedUrls.includes(`/_astro/${pdfChunks[0]}`), 'The first worker install must not fetch PDF code')
for (const name of ['Petaluma', 'PetalumaScript', 'PetalumaText', 'Bravura', 'BravuraText']) {
  const font = `/fonts/${name}.woff2`
  assert.ok(!precachedUrls.includes(font), `The first worker install must not fetch ${font}`)
}
for (const pattern of [/^\/_astro\/GuitarFrameStrip\./, /^\/_astro\/guitarFrames\./, /^\/_astro\/GuitarChordImpl-/]) {
  assert.ok(precachedUrls.some((url) => pattern.test(url)), `Missing offline guitar frames asset ${pattern}`)
}
assert.ok(!precachedUrls.some((url) => /^\/_astro\/(GuitarChord(?:Panel|Strip)Impl-|chordl-smplr\.|SoundFont2\.|jszip\.min\.)/.test(url)),
  'The first worker install must skip unused chordl code')

// Return the cache key's pathname so the real worker shows which page it would serve.
const location = new URL('https://chordee.invalid/sw.js')
const fetchListeners = []
const context = createContext({
  URL, Response, location,
  Request: class extends Request {
    constructor(input, init) {
      super(typeof input === 'string' ? new URL(input, location) : input, init)
    }
  },
  FetchEvent: class {},
  skipWaiting() {},
  addEventListener(type, listener) {
    if (type === 'fetch') fetchListeners.push(listener)
  },
  caches: { match: async (key) => new Response(new URL(key.url).pathname) },
  importScripts(url) {
    assert.equal(url, `./${workbox}`)
    runInContext(workboxSource, context, { filename: workbox, timeout: 1000 })
  },
})
context.self = context
runInContext(worker, context, { filename: 'sw.js', timeout: 1000 })

async function navigate(path) {
  const event = {
    request: { url: new URL(path, location).href, method: 'GET', mode: 'navigate' },
    /** @type {Promise<Response> | undefined} */
    response: undefined,
    respondWith(value) { this.response = value },
    waitUntil() {},
  }
  for (const listener of fetchListeners) listener(event)
  return (await event.response)?.text()
}

assert.equal(await navigate('/'), '/', 'Expected the root page in the Workbox precache')
assert.equal(await navigate('/c/artifact-check'), '/', 'Expected chart links to use the precached editor')
assert.equal(await navigate('/docs'), '/docs', 'Expected the precached docs index, not the editor')
assert.equal(await navigate('/docs/using-the-docs-site'), '/docs/using-the-docs-site', 'Expected the precached article')
const bypassPaths = [
  '/docs?from=artifact-check',
  '/docs/',
  '/docs/using-the-docs-site/',
  '/docs/missing/nested',
  '/api/check',
  '/_astro/check',
]
for (const path of bypassPaths) {
  assert.equal(await navigate(path), undefined, `Expected navigation to bypass the editor fallback: ${path}`)
}

console.log('PWA artifacts OK: root worker, editor and docs fallbacks, offline guitar frames, and optional precache exclusions')
