import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles.css'
import App from './App'

if (typeof window.invokeNative !== "function") document.body.classList.add("preview")

createRoot(document.getElementById('root')!).render(<App />)
