import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { supabase } from '@/lib/supabaseClient'

export type AuthStore = {
  session: Session | null
  loading: boolean
  error: string | null
  initialized: boolean
  unsubscribe: (() => void) | null
  initialize: () => Promise<void>
  teardown: () => void
  signInWithGoogle: () => Promise<void>
  signInWithPassword: (email: string, password: string) => Promise<void>
  signUpWithPassword: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  clearError: () => void
  signOut: () => Promise<void>
}

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) {
    return error.message
  }

  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') {
      return message
    }
  }

  return 'An unexpected error occurred.'
}

export const useAuthStore = create<AuthStore>()(
  immer((set, get) => ({
    session: null,
    loading: true,
    error: null,
    initialized: false,
    unsubscribe: null,
    initialize: async () => {
      if (get().initialized) {
        return
      }

      set((state) => {
        state.loading = true
        state.initialized = true
      })

      try {
        const { data } = await supabase.auth.getSession()
        set((state) => {
          state.session = data.session
          state.loading = false
          state.error = null
        })
      } catch (error: unknown) {
        set((state) => {
          state.loading = false
          state.error = getErrorMessage(error)
        })
      }

      const existingUnsubscribe = get().unsubscribe
      if (existingUnsubscribe) {
        existingUnsubscribe()
      }

      const { data } = supabase.auth.onAuthStateChange((_event, authSession) => {
        set((state) => {
          state.session = authSession
          state.loading = false
          state.error = null
        })
      })

      set((state) => {
        state.unsubscribe = () => {
          data.subscription.unsubscribe()
        }
      })
    },
    teardown: () => {
      const existingUnsubscribe = get().unsubscribe
      if (existingUnsubscribe) {
        existingUnsubscribe()
      }

      set((state) => {
        state.unsubscribe = null
        state.initialized = false
        state.session = null
        state.loading = true
        state.error = null
      })
    },
    signInWithGoogle: async () => {
      const redirectUrl = new URL(import.meta.env.BASE_URL ?? '/', window.location.origin).toString()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectUrl },
      })

      if (error) {
        set((state) => {
          state.error = error.message
        })
        throw error
      }

      set((state) => {
        state.error = null
      })
    },
    signInWithPassword: async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        set((state) => {
          state.error = error.message
        })
        throw error
      }

      set((state) => {
        state.error = null
      })
    },
    signUpWithPassword: async (email: string, password: string) => {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: new URL(`${import.meta.env.BASE_URL ?? '/'}login`, window.location.origin).toString(),
        },
      })

      if (error) {
        set((state) => {
          state.error = error.message
        })
        throw error
      }

      set((state) => {
        state.error = null
      })
    },
    resetPassword: async (email: string) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: new URL(`${import.meta.env.BASE_URL ?? '/'}login`, window.location.origin).toString(),
      })

      if (error) {
        set((state) => {
          state.error = error.message
        })
        throw error
      }

      set((state) => {
        state.error = null
      })
    },
    clearError: () => {
      set((state) => {
        state.error = null
      })
    },
    signOut: async () => {
      const { error } = await supabase.auth.signOut()

      if (error) {
        set((state) => {
          state.error = error.message
        })
        throw error
      }

      set((state) => {
        state.error = null
      })
    },
  })),
)
