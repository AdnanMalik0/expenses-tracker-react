#!/usr/bin/env node
/**
 * Generates public/icon-192.png and public/icon-512.png from public/favicon.svg
 * Run: npm run icons
 */
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

const svgPath = resolve(root, 'public/favicon.svg')
const svg = readFileSync(svgPath)

const sizes = [
  { size: 192, name: 'icon-192.png' },
  { size: 512, name: 'icon-512.png' },
]

for (const { size, name } of sizes) {
  const out = resolve(root, 'public', name)
  await sharp(svg, { density: Math.ceil((size / 48) * 72) })
    .resize(size, size, { fit: 'contain', background: { r: 15, g: 17, b: 23, alpha: 1 } })
    .png()
    .toFile(out)
  console.log(`✓  public/${name}  (${size}×${size})`)
}

console.log('\nDone. Icons are ready in public/')
