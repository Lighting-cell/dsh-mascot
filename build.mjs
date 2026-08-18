// Build dsh-mascot as a DSH client module plus two plain-ESM host entries.
import { readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const HERE = dirname(fileURLToPath(import.meta.url))
const PLUGIN_ID = 'dsh-mascot'
const PLATFORM_MODULES = [
  'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-runtime/client',
  '@deepseek-ai/dsh-client-ui-layout/client',
  '@deepseek-ai/dsh-client-ui-slots',
]
const define = {
  'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
  'import.meta.env.MODE': JSON.stringify(process.env.NODE_ENV ?? 'production'),
  'import.meta.env': JSON.stringify({ MODE: process.env.NODE_ENV ?? 'production' }),
}
const cssModulesInline = {
  name: 'dsh-css-modules-inline',
  setup(context) {
    context.onLoad({ filter: /\.module\.css$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8')
      const names = [...source.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map(match => match[1])
      const classMap = Object.fromEntries([...new Set(names)].map(name => [name, `dshMascot_${name}`]))
      const css = source.replace(/\.([A-Za-z_][A-Za-z0-9_-]*)/g, (whole, name) => `.${classMap[name] ?? name}`)
      const tagId = `${PLUGIN_ID}/${basename(path)}`
      return {
        loader: 'js',
        contents: [
          `const css = ${JSON.stringify(css)};`,
          `const tagId = ${JSON.stringify(tagId)};`,
          "if (typeof document !== 'undefined' && document.querySelector('style[data-plugin-css=' + JSON.stringify(tagId) + ']') === null) {",
          "  const tag = document.createElement('style');",
          `  tag.dataset.plugin = ${JSON.stringify(PLUGIN_ID)};`,
          '  tag.dataset.pluginCss = tagId;',
          '  tag.textContent = css;',
          '  document.head.appendChild(tag);',
          '}',
          `export default ${JSON.stringify(classMap)};`,
        ].join('\n'),
      }
    })
  },
}

await build({
  entryPoints: [join(HERE, 'src', 'client', 'index.ts')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2020',
  jsx: 'automatic',
  outfile: join(HERE, 'lib', 'client.js'),
  external: PLATFORM_MODULES,
  define,
  plugins: [cssModulesInline],
  sourcemap: true,
  banner: {
    js: `window.__ModuleLoader__.load({ id: ${JSON.stringify(PLUGIN_ID)}, factory: (require) => {\n`
      + 'var module = { exports: {} }; var exports = module.exports;',
  },
  footer: { js: 'return module.exports; } });' },
})

for (const entry of ['index', 'invariant']) {
  await build({
    entryPoints: [join(HERE, 'src', `${entry}.ts`)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    outfile: join(HERE, 'lib', `${entry}.js`),
    external: ['@deepseek-ai/*'],
  })
}

console.log('dsh-mascot: built lib/client.js, lib/index.js, and lib/invariant.js')
