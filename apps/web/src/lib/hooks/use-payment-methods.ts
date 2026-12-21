/**
 * Payment methods — resource hook backed by `/user/payment-methods`.
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import {
  paymentMethodApi,
  type AddPaymentMethodPayload,
  type UpdatePaymentMethodPayload,
} from "../api/user-api"
import type { PaymentMethod } from "@mikrochop/shared"
import { useAuthStore } from "../stores/auth-store"

export function usePaymentMethods() {
  const isSignedIn = useAuthStore((s) => s.isAuthenticated)
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded,  setLoaded]  = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isSignedIn) return
    setLoading(true)
    setError(null)
    try {
      const data = await paymentMethodApi.list()
      setMethods(data.paymentMethods)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not load payment methods")
    } finally {
      // Mark loaded even on error so the useEffect doesn't refetch in a tight
      // loop. Caller can use `refresh()` explicitly to retry.
      setLoaded(true)
      setLoading(false)
    }
  }, [isSignedIn])

  useEffect(() => {
    if (!isSignedIn) {
      setMethods([])
      setLoaded(false)
      return
    }
    if (!loaded && !loading) refresh()
  }, [isSignedIn, loaded, loading, refresh])

  const add = useCallback(async (payload: AddPaymentMethodPayload) => {
    const { paymentMethod } = await paymentMethodApi.add(payload)
    setMethods((curr) => {
      const next = paymentMethod.isDefault
        ? curr.map((m) => ({ ...m, isDefault: false }))
        : curr
      return [paymentMethod, ...next]
    })
    return paymentMethod
  }, [])

  const update = useCallback(
    async (id: string, payload: UpdatePaymentMethodPayload) => {
      const { paymentMethod } = await paymentMethodApi.update(id, payload)
      setMethods((curr) =>
        curr.map((m) =>
          m.id === id
            ? paymentMethod
            : paymentMethod.isDefault
              ? { ...m, isDefault: false }
              : m,
        ),
      )
      return paymentMethod
    },
    [],
  )

  const setDefault = useCallback(async (id: string) => {
    const { paymentMethod } = await paymentMethodApi.setDefault(id)
    setMethods((curr) =>
      curr.map((m) => (m.id === id ? paymentMethod : { ...m, isDefault: false })),
    )
    return paymentMethod
  }, [])

  const remove = useCallback(
    async (id: string) => {
      const previous = methods
      setMethods((curr) => curr.filter((m) => m.id !== id))
      try {
        await paymentMethodApi.remove(id)
      } catch (err) {
        setMethods(previous)
        throw err
      }
    },
    [methods],
  )

  return {
    methods,
    loading,
    loaded,
    error,
    refresh,
    add,
    update,
    setDefault,
    remove,
  }
}
