import { useEffect, useRef } from 'react'

export function useNuiEvent<T>(action: string, callback: (data: T) => void) {
  const latest = useRef(callback)
  latest.current = callback

  useEffect(() => {
    const listener = (event: MessageEvent<{ action?: string; data: T }>) => {
      if (event.data?.action === action) latest.current(event.data.data)
    }
    window.addEventListener('message', listener)
    return () => window.removeEventListener('message', listener)
  }, [action])
}
