import { useEffect, useRef, type PropsWithChildren } from 'react'

import { useAuthStore, type AuthStore } from '@/stores/authStore'

export function AuthProvider({ children }: PropsWithChildren) {
  const hasInitialized = useRef(false)
  const initialize = useAuthStore((state) => state.initialize)
  const teardown = useAuthStore((state) => state.teardown)

  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true
      void initialize()
    }

    return () => {
      teardown()
      hasInitialized.current = false
    }
  }, [initialize, teardown])

  return children
}

export function useAuth(): AuthStore {
  return useAuthStore()
}

export function useAuthSelector<T>(selector: (state: AuthStore) => T): T {
  return useAuthStore(selector)
}
