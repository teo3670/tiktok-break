import { useEffect, useState } from 'react'

/** Ξανασχεδιάζει την οθόνη κάθε ms χιλιοστά, για τους χρόνους που κυλούν. Η επιστροφή ξανασχεδιάζει αμέσως. */
export function useTick(ms: number): () => void {
  const [, setCount] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setCount((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms])
  return () => setCount((n) => n + 1)
}
