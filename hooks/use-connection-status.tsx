"use client"

import { useState, useEffect, useCallback } from "react"
import { createBrowserClient } from "@supabase/ssr"

export interface ConnectionStatus {
  isOnline: boolean
  isConnected: boolean
  latency: number
  reconnecting: boolean
  lastSeen: Date | null
}

export function useConnectionStatus() {
  const [status, setStatus] = useState<ConnectionStatus>({
    isOnline: navigator.onLine,
    isConnected: false,
    latency: 0,
    reconnecting: false,
    lastSeen: null,
  })

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const testLatency = useCallback(async () => {
    const start = Date.now()
    try {
      await supabase.from("profiles").select("id").limit(1)
      const latency = Date.now() - start
      setStatus((prev) => ({
        ...prev,
        latency,
        isConnected: true,
        lastSeen: new Date(),
        reconnecting: false,
      }))
      return true
    } catch (error) {
      setStatus((prev) => ({
        ...prev,
        isConnected: false,
        reconnecting: true,
      }))
      return false
    }
  }, [supabase])

  const attemptReconnection = useCallback(async () => {
    setStatus((prev) => ({ ...prev, reconnecting: true }))

    let attempts = 0
    const maxAttempts = 5
    const baseDelay = 1000

    while (attempts < maxAttempts) {
      const connected = await testLatency()
      if (connected) {
        return true
      }

      attempts++
      const delay = baseDelay * Math.pow(2, attempts) // Exponential backoff
      await new Promise((resolve) => setTimeout(resolve, delay))
    }

    setStatus((prev) => ({ ...prev, reconnecting: false }))
    return false
  }, [testLatency])

  useEffect(() => {
    // Initial connection test
    testLatency()

    // Monitor online/offline status
    const handleOnline = () => {
      setStatus((prev) => ({ ...prev, isOnline: true }))
      testLatency()
    }

    const handleOffline = () => {
      setStatus((prev) => ({
        ...prev,
        isOnline: false,
        isConnected: false,
      }))
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    // Regular connection checks
    const connectionInterval = setInterval(testLatency, 30000) // Every 30 seconds

    // Reconnection on visibility change
    const handleVisibilityChange = () => {
      if (!document.hidden && !status.isConnected) {
        attemptReconnection()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      clearInterval(connectionInterval)
    }
  }, [testLatency, attemptReconnection, status.isConnected])

  return {
    ...status,
    reconnect: attemptReconnection,
    testConnection: testLatency,
  }
}
