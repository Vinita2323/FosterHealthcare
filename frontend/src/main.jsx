import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Safari on iPhone ignores "user-scalable=no", so block its pinch gesture and multi-finger zoom directly.
const blockZoom = (event) => event.preventDefault()
;['gesturestart', 'gesturechange', 'gestureend'].forEach((name) => document.addEventListener(name, blockZoom))
document.addEventListener('touchmove', (event) => { if (event.touches.length > 1) event.preventDefault() }, { passive: false })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
