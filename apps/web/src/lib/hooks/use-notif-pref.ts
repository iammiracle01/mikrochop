/**
 * Notification preferences — single-row resource backed by
 * `/user/notification-preferences`. Always returns a valid pref (lazy-created
 * by the backend with sensible defaults).
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import { notifPrefApi, type UpdateNotifPrefPayload } from "../api/user-api"
import type { NotificationPreference } from "@mikrochop/shared"
import { useAuthStore } from "../stores/auth-store"

const DEFAULT_PREF: NotificationPreference = {
  topics: {
    orders:     { push: true,  email: true,  sms: true },
    pickup:     { push: true,  email: false, sms: true },
    promotions: { push: false, email: true,  sms: false },
    news:       { push: false, email: false, sms: false },
  },
  quietHoursEnabled: false,
  quietHoursStart:   null,
  quietHoursEnd:     null,
  quietHoursTz:      null,
}

export function useNotifPref() {
  const isSignedIn = useAuthStore((s) => s.isAuthenticated)
  const [pref,    setPref]    = useState<NotificationPreference>(DEFAULT_PREF)
  const [loading, setLoading] = useState(false)
  const [loaded,  setLoaded]  = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isSignedIn) return
    setLoading(true)
    setError(null)
    try {
      const data = await notifPrefApi.get()
      setPref(data)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not load preferences")
    } finally {
      // Mark loaded even on error so useEffect doesn't refetch in a loop.
      setLoaded(true)
      setLoading(false)
    }
  }, [isSignedIn])

  useEffect(() => {
    if (!isSignedIn) {
      setPref(DEFAULT_PREF)
      setLoaded(false)
      return
    }
    if (!loaded && !loading) refresh()
  }, [isSignedIn, loaded, loading, refresh])

  /**
   * Optimistic patch — updates UI immediately, rolls back on failure.
   */
  const update = useCallback(
    async (patch: UpdateNotifPrefPayload) => {
      const previous = pref
      // Optimistic merge
      const optimistic: NotificationPreference = {
        ...pref,
        ...(patch.topics !== undefined && {
          topics: { ...pref.topics, ...patch.topics },
        }),
        ...(patch.quietHoursEnabled !== undefined && {
          quietHoursEnabled: patch.quietHoursEnabled,
        }),
        ...(patch.quietHoursStart !== undefined && {
          quietHoursStart: patch.quietHoursStart,
        }),
        ...(patch.quietHoursEnd !== undefined && {
          quietHoursEnd: patch.quietHoursEnd,
        }),
        ...(patch.quietHoursTz !== undefined && {
          quietHoursTz: patch.quietHoursTz,
        }),
      }
      setPref(optimistic)
      try {
        const { preferences } = await notifPrefApi.update(patch)
        setPref(preferences)
        return preferences
      } catch (err) {
        setPref(previous)
        throw err
      }
    },
    [pref],
  )

  const setTopicChannel = useCallback(
    async (
      topic: string,
      channel: "push" | "email" | "sms",
      on: boolean,
    ) => {
      const current = pref.topics[topic] ?? {
        push: false,
        email: false,
        sms: false,
      }
      return update({
        topics: {
          [topic]: { ...current, [channel]: on },
        },
      })
    },
    [pref.topics, update],
  )

  return {
    pref,
    loading,
    loaded,
    error,
    refresh,
    update,
    setTopicChannel,
  }
}
