import { createContext } from 'react'

export type AuthUser = {
  id: string
  email: string
}

export type AuthContextValue = {
  user: AuthUser | null
  initialized: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
