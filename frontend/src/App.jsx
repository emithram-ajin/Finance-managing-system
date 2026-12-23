import { useState } from 'react'
import { AuthProvider } from './context/AuthContext'
import { AppLayout } from './components/layout/AppLayout'

function App() {
  const [activePath, setActivePath] = useState('/overview')

  return (
    <AuthProvider>
      <AppLayout activePath={activePath} onNavigate={setActivePath}>
        {/* Render your router / page components here */}
      </AppLayout>
    </AuthProvider>
  )
}

export default App
