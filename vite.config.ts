import { defineConfig, type Plugin } from 'vite'

/** Puts the script inside the page, so that the build is one file that works anywhere, even without a server. */
const oneFile: Plugin = {
  name: 'one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = Object.values(bundle).find((file) => file.fileName.endsWith('.html'))
    if (page?.type !== 'asset') return
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type !== 'chunk') continue
      const code = file.code.replaceAll('</script', '<\\/script')
      page.source = String(page.source)
        .replace(/<script type="module"[^>]*><\/script>\s*/, '')
        .replace('</body>', () => `<script type="module">${code}</script>\n</body>`)
      delete bundle[name]
    }
  },
}

/** `vite build` makes the game, and `vite build --mode viewer` makes the page for looking at racers. */
export default defineConfig(({ mode }) => ({
  plugins: [oneFile],
  // The page does not have to be at the top of its site.
  base: './',
  build: { chunkSizeWarningLimit: 2000, emptyOutDir: false, rollupOptions: { input: mode === 'viewer' ? 'viewer.html' : 'index.html' } },
}))
