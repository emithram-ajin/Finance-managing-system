import { useState } from 'react'
import { AuthProvider } from './context/AuthContext'
import { AppLayout } from './components/layout/AppLayout'
import { ProductsPage } from './pages/catalog/ProductsPage'
import { ServicesPage } from './pages/catalog/ServicesPage'
import { PlaceholderPage } from './pages/PlaceholderPage'

function renderPage(activePath, onNavigate) {
  switch (activePath) {
    case '/catalog/products':
      return <ProductsPage />
    case '/catalog/services':
      return <ServicesPage />
    default:
      return <PlaceholderPage activePath={activePath} onNavigate={onNavigate} />
  }
}

function App() {
  const [activePath, setActivePath] = useState('/catalog/products')

  return (
    <AuthProvider>
      <AppLayout activePath={activePath} onNavigate={setActivePath}>
        {renderPage(activePath, setActivePath)}
      </AppLayout>
    </AuthProvider>
  )
}

export default App
