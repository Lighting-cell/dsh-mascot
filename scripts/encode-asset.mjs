/** Encode optimized mascot PNGs into browser-bundle TypeScript data modules. */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const entries = [
  { asset: 'mascot.png', target: 'mascot-data.ts', variable: 'mascotImage' },
  { asset: 'mascot-avatar.png', target: 'mascot-avatar-data.ts', variable: 'mascotAvatar' },
]

for (const entry of entries) {
  const asset = new URL(`../assets/${entry.asset}`, import.meta.url)
  const target = new URL(`../src/client/${entry.target}`, import.meta.url)
  const base64 = (await readFile(asset)).toString('base64')
  const chunks = base64.match(/.{1,100}/g) ?? []
  const lines = [
    `/** Generated data URL for the optimized ${entry.asset}. */`,
    `const ${entry.variable} = 'data:image/png;base64,' + [`,
    ...chunks.map(chunk => `  '${chunk}',`),
    "].join('')",
    '',
    `export default ${entry.variable}`,
    '',
  ]
  await writeFile(target, lines.join('\n'), 'utf8')
  process.stdout.write(`encoded ${fileURLToPath(asset)} -> ${fileURLToPath(target)}\n`)
}
