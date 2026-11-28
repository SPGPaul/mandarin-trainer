import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import { App } from './App.tsx'
import { createDefaultBackend } from './backend/index.ts'

const backend = createDefaultBackend()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App backend={backend} />
    </BrowserRouter>
  </StrictMode>,
)
