import fs from 'fs'
import path from 'path'

const root = process.cwd()
const distDir = path.join(root, 'dist')
const chargeDir = path.join(root, 'charge-up')
const chargeAssetsDir = path.join(chargeDir, 'assets')

function exists(p) {
  try {
    fs.accessSync(p)
    return true
  } catch {
    return false
  }
}

if (!exists(distDir)) {
  console.error('dist not found. Run `npm run build` first.')
  process.exit(1)
}

fs.mkdirSync(chargeDir, { recursive: true })
fs.mkdirSync(chargeAssetsDir, { recursive: true })

for (const f of fs.readdirSync(chargeAssetsDir)) {
  fs.rmSync(path.join(chargeAssetsDir, f), { force: true })
}

const distAssets = path.join(distDir, 'assets')
if (exists(distAssets)) {
  for (const f of fs.readdirSync(distAssets)) {
    fs.copyFileSync(path.join(distAssets, f), path.join(chargeAssetsDir, f))
  }
}

const distFavicon = path.join(distDir, 'favicon.svg')
const rootFavicon = path.join(root, 'favicon.svg')
if (exists(distFavicon)) {
  fs.copyFileSync(distFavicon, path.join(chargeDir, 'favicon.svg'))
} else if (exists(rootFavicon)) {
  fs.copyFileSync(rootFavicon, path.join(chargeDir, 'favicon.svg'))
}

const distIndex = path.join(distDir, 'index.html')
if (!exists(distIndex)) {
  console.error('dist/index.html not found.')
  process.exit(1)
}
const html = fs.readFileSync(distIndex, 'utf8')
fs.writeFileSync(path.join(chargeDir, 'index.html'), html)

console.log('HBuilder sync completed.')
