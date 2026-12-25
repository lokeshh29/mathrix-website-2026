import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import sharp from 'sharp'
import { statSync } from 'node:fs'

const source = 'src/assets/gallery'
const output = 'src/generated-gallery'
await mkdir(output, { recursive: true })
const scriptTime = (await stat(import.meta.filename)).mtimeMs
const photos = new Map()
for (const file of (await readdir(source)).sort()) {
  const ext = extname(file)
  if (!/^\.(webp|jpe?g|png)$/i.test(ext)) continue
  const name = basename(file, ext)
  // Prefer the existing web export when a camera original is also present.
  if (!photos.has(name) || ext.toLowerCase() === '.webp') photos.set(name, file)
}

const gallery = []
for (const [name, file] of photos) {
  const input = join(source, file)
  const modified = Math.max(scriptTime, (await stat(input)).mtimeMs)
  const variants = []
  for (const width of [360, 720, 1600]) {
    if (width === 1600 && extname(file).toLowerCase() === '.webp') {
      const metadata = await sharp(input).metadata()
      if (metadata.width <= width) {
        variants.push('new URL(' + JSON.stringify('../assets/gallery/' + file) + ', import.meta.url).href')
        continue
      }
    }
    const filename = name + '-' + width + '.webp'
    const target = join(output, filename)
    const cached = statSync(target, { throwIfNoEntry: false })
    if (!cached || cached.mtimeMs < modified) {
      await sharp(input).rotate().resize({ width, withoutEnlargement: true })
        .webp({ quality: width === 1600 ? 84 : 76 }).toFile(target)
    }
    variants.push('new URL(' + JSON.stringify('./' + filename) + ', import.meta.url).href')
  }
  gallery.push('  [' + variants.join(', ') + ']')
}
await writeFile(join(output, 'index.js'), 'export default [\n' + gallery.join(',\n') + '\n]\n')
