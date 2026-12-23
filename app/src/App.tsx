import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/useAuth'
import { AuthForm } from './components/AuthForm'
import { ConfigMissing } from './components/ConfigMissing'
import { Home } from './components/Home'
import { isNeonConfigured } from './lib/neonClient'

function AppContent() {
  const { user, initialized } = useAuth()

  if (!initialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-brand-50 text-sm text-ink-500">
        Carregando...
      </div>
    )
  }

  return user ? <Home /> : <AuthForm />
}

function App() {
  if (!isNeonConfigured) {
    return <ConfigMissing />
  }

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
