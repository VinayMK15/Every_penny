import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

// Add global error handling
window.addEventListener('error', (e) => {
  console.error('Global error caught:', e.error)
})

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason)
})

// Ensure the root element exists
const container = document.getElementById('root')
if (!container) {
  console.error('Failed to find the root element')
} else {
  const root = createRoot(container)
  
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  )
}