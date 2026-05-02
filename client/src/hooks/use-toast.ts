import { useState } from "react"

export interface Toast {
  id: string
  title?: string
  description?: string
  action?: React.ReactNode
  variant?: "default" | "destructive"
}

export interface UseToastOptions {
  duration?: number
}

const TOAST_TIMEOUT = 3000

export function useToast({ duration = TOAST_TIMEOUT }: UseToastOptions = {}) {
  const [toasts, setToasts] = useState<Toast[]>([])

  function toast(props: Omit<Toast, "id">) {
    const id = Math.random().toString(36).substring(2, 9)
    const newToast = { id, ...props }

    setToasts((prevToasts) => [...prevToasts, newToast])

    // Auto-dismiss toast after duration
    setTimeout(() => {
      dismiss(id)
    }, duration)

    return id
  }

  function dismiss(id: string) {
    setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id))
  }

  function update(id: string, props: Partial<Omit<Toast, "id">>) {
    setToasts((prevToasts) =>
      prevToasts.map((toast) =>
        toast.id === id ? { ...toast, ...props } : toast
      )
    )
  }

  return {
    toasts,
    toast,
    dismiss,
    update,
  }
}