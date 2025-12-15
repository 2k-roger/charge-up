import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AppProvider } from './context/AppContext'
import { ToastProvider } from './context/ToastContext'
import './index.css'

if (typeof window !== 'undefined') {
  const setStatusBar = () => {
    const p = (window as any).plus
    if (!p) return
    try {
      p.navigator.setStatusBarBackground('#FFFFFF')
      p.navigator.setStatusBarStyle('dark')
    } catch {}
  }
  if ((window as any).plus) {
    setStatusBar()
  } else {
    document.addEventListener('plusready', setStatusBar, { once: true })
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AppProvider>
        <App />
      </AppProvider>
    </ToastProvider>
  </StrictMode>,
)
