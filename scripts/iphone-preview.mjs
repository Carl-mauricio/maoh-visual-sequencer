// Serve only the built app to a trusted LAN with a developer-supplied certificate.
import { readFileSync } from 'node:fs'
import { preview } from 'vite'

const [host, cert, key] = process.argv.slice(2)
if (!host || !cert || !key) throw Error('Usage: node scripts/iphone-preview.mjs <LAN IP> <certificate> <key>')
const instance = await preview({
  preview: {
    host,
    port: 4173,
    strictPort: true,
    https: { cert: readFileSync(cert), key: readFileSync(key) },
  },
})
instance.printUrls()
