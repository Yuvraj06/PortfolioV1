import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Bundled fonts (no third-party requests): titles and body text. Latin only to keep it small.
import '@fontsource/alegreya-sc/latin-700.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './index.css'
import { loadContent } from './content/loadContent'
import { Root } from './Root'

// Latest content first (falls back to the bundled copy within a few seconds), then the page.
loadContent().finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  ),
)
