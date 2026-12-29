import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/cormorant-garamond'
import '@fontsource-variable/cormorant-garamond/wght-italic.css'
import '@fontsource-variable/manrope'
import 'swiper/css'
import 'swiper/css/effect-fade'
import 'swiper/css/zoom'
import './styles.css'
import './editorial.css'
import './exhibition.css'
import { App } from './App'
import { PhotoCatalogProvider } from './photos/PhotoCatalog'

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter basename={import.meta.env.BASE_URL}><PhotoCatalogProvider><App /></PhotoCatalogProvider></BrowserRouter></StrictMode>,
)

