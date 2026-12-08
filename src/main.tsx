import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Bundled fonts (no third-party requests): titles and body text. Latin only to keep it small.
import '@fontsource/alegreya-sc/latin-700.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './index.css'
import { Root } from './Root'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
