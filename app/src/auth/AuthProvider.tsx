import { useEffect, type ReactNode } from 'react'
import { neon } from '../lib/neonClient'
import { AuthContext, type AuthContextValue } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending } = neon.auth.useSession()
  const user = data?.user

  // Garante uma linha em public.profiles para o usuário autenticado. Não dá
  // para usar um trigger em neon_auth."user" (o Neon Auth não permite), e o
  // cadastro pode não ter sessão imediata (confirmação de e-mail pendente),
  // então isso roda sempre que uma sessão aparece, não só no cadastro.
  useEffect(() => {
    if (!user) return
    neon
      .from('profiles')
      .upsert({ id: user.id, full_name: user.name }, { onConflict: 'id', ignoreDuplicates: true })
      .then(({ error }) => {
        if (error) console.error('Erro ao garantir o perfil do usuário:', error)
      })
  }, [user])

  const signOut = async () => {
    await neon.auth.signOut()
  }

  const value: AuthContextValue = {
    user: data?.user ? { id: data.user.id, email: data.user.email } : null,
    initialized: !isPending,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
