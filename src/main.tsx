
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ThemeProvider } from './components/ThemeProvider'
import { TranslationProvider } from './components/TranslationContext'

createRoot(document.getElementById("root")!).render(
  <ThemeProvider defaultTheme="light" storageKey="cinfobot-theme">
    <TranslationProvider>
      <App />
    </TranslationProvider>
  </ThemeProvider>
);
