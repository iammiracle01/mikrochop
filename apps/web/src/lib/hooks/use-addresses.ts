/**
 * Addresses — lightweight resource hook backed by `/user/addresses`.
 * Pattern is simpler than favorites because addresses are only consumed by
 * the profile page (no cross-page lookups). useState + useEffect is enough.
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import {
  addressApi,
  type CreateAddressPayload,
  type UpdateAddressPayload,
} from "../api/user-api"
import type { Address } from "@mikrochop/shared"
import { useAuthStore } from "../stores/auth-store"

export function useAddresses() {
  const isSignedIn = useAuthStore((s) => s.isAuthenticated)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading,   setLoading]   = useState(false)
  const [loaded,    setLoaded]    = useState(false)
  const [error,     setError]     = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isSignedIn) return
    setLoading(true)
    setError(null)
    try {
      const data = await addressApi.list()
      setAddresses(data.addresses)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not load addresses")
    } finally {
      // Mark loaded even on error so useEffect doesn't refetch in a loop.
      setLoaded(true)
      setLoading(false)
    }
  }, [isSignedIn])

  useEffect(() => {
    if (!isSignedIn) {
      setAddresses([])
      setLoaded(false)
      return
    }
    if (!loaded && !loading) refresh()
  }, [isSignedIn, loaded, loading, refresh])

  const add = useCallback(
    async (payload: CreateAddressPayload) => {
      const { address } = await addressApi.add(payload)
      // If new one is default, mark old ones non-default locally
      setAddresses((curr) => {
        const next = address.isDefault
          ? curr.map((a) => ({ ...a, isDefault: false }))
          : curr
        return [address, ...next]
      })
      return address
    },
    [],
  )

  const update = useCallback(
    async (id: string, payload: UpdateAddressPayload) => {
      const { address } = await addressApi.update(id, payload)
      setAddresses((curr) =>
        curr.map((a) =>
          a.id === id ? address : address.isDefault ? { ...a, isDefault: false } : a,
        ),
      )
      return address
    },
    [],
  )

  const remove = useCallback(
    async (id: string) => {
      const previous = addresses
      // Optimistic
      setAddresses((curr) => curr.filter((a) => a.id !== id))
      try {
        await addressApi.remove(id)
      } catch (err) {
        setAddresses(previous) // rollback
        throw err
      }
    },
    [addresses],
  )

  const setDefault = useCallback(
    async (id: string) => {
      return update(id, { isDefault: true })
    },
    [update],
  )

  return {
    addresses,
    loading,
    loaded,
    error,
    refresh,
    add,
    update,
    remove,
    setDefault,
  }
}
