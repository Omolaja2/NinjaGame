"use client"

import { useState, useEffect, useCallback } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Wifi, WifiOff, Crown, AlertCircle } from "lucide-react"

interface PlayerConnection {
  user_id: string
  username: string
  display_name: string
  is_online: boolean
  last_seen: string
  latency: number
  is_host: boolean
}

interface PlayerConnectionManagerProps {
  roomId: string
  currentUserId: string
  onPlayerDisconnect?: (userId: string) => void
  onPlayerReconnect?: (userId: string) => void
}

export default function PlayerConnectionManager({
  roomId,
  currentUserId,
  onPlayerDisconnect,
  onPlayerReconnect,
}: PlayerConnectionManagerProps) {
  const [players, setPlayers] = useState<PlayerConnection[]>([])
  const [connectionIssues, setConnectionIssues] = useState<string[]>([])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const monitorPlayerConnections = useCallback(async () => {
    try {
      const { data: participants } = await supabase
        .from("room_participants")
        .select(`
          user_id,
          profiles!inner(username, display_name),
          joined_at,
          is_host
        `)
        .eq("room_id", roomId)

      if (participants) {
        const playerConnections: PlayerConnection[] = await Promise.all(
          participants.map(async (participant) => {
            // Test connection to each player
            const start = Date.now()
            try {
              await supabase.from("profiles").select("id").eq("id", participant.user_id).single()

              const latency = Date.now() - start

              return {
                user_id: participant.user_id,
                username: participant.profiles.username,
                display_name: participant.profiles.display_name,
                is_online: true,
                last_seen: new Date().toISOString(),
                latency,
                is_host: participant.is_host,
              }
            } catch (error) {
              return {
                user_id: participant.user_id,
                username: participant.profiles.username,
                display_name: participant.profiles.display_name,
                is_online: false,
                last_seen: participant.joined_at,
                latency: 0,
                is_host: participant.is_host,
              }
            }
          }),
        )

        setPlayers(playerConnections)

        // Check for connection issues
        const issues = playerConnections
          .filter((player) => !player.is_online || player.latency > 2000)
          .map((player) => player.user_id)

        setConnectionIssues(issues)
      }
    } catch (error) {
      console.error("Failed to monitor player connections:", error)
    }
  }, [supabase, roomId])

  const handlePlayerDisconnect = useCallback(
    async (userId: string) => {
      try {
        // Update player status
        await supabase
          .from("room_participants")
          .update({
            last_seen: new Date().toISOString(),
            is_connected: false,
          })
          .eq("room_id", roomId)
          .eq("user_id", userId)

        onPlayerDisconnect?.(userId)
      } catch (error) {
        console.error("Failed to handle player disconnect:", error)
      }
    },
    [supabase, roomId, onPlayerDisconnect],
  )

  const handlePlayerReconnect = useCallback(
    async (userId: string) => {
      try {
        // Update player status
        await supabase
          .from("room_participants")
          .update({
            last_seen: new Date().toISOString(),
            is_connected: true,
          })
          .eq("room_id", roomId)
          .eq("user_id", userId)

        onPlayerReconnect?.(userId)
      } catch (error) {
        console.error("Failed to handle player reconnect:", error)
      }
    },
    [supabase, roomId, onPlayerReconnect],
  )

  const kickPlayer = useCallback(
    async (userId: string) => {
      try {
        await supabase.from("room_participants").delete().eq("room_id", roomId).eq("user_id", userId)
      } catch (error) {
        console.error("Failed to kick player:", error)
      }
    },
    [supabase, roomId],
  )

  useEffect(() => {
    // Initial load
    monitorPlayerConnections()

    // Set up real-time monitoring
    const interval = setInterval(monitorPlayerConnections, 5000) // Every 5 seconds

    // Subscribe to room participant changes
    const subscription = supabase
      .channel(`room-${roomId}-connections`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_participants",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            handlePlayerDisconnect(payload.old.user_id)
          } else if (payload.eventType === "INSERT") {
            handlePlayerReconnect(payload.new.user_id)
          }
          monitorPlayerConnections()
        },
      )
      .subscribe()

    return () => {
      clearInterval(interval)
      subscription.unsubscribe()
    }
  }, [monitorPlayerConnections, handlePlayerDisconnect, handlePlayerReconnect, supabase, roomId])

  const currentPlayer = players.find((p) => p.user_id === currentUserId)
  const isHost = currentPlayer?.is_host || false

  return (
    <Card className="p-4 bg-slate-900 border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Players ({players.length})</h3>

        {connectionIssues.length > 0 && (
          <Badge variant="destructive" className="bg-red-500/20 text-red-400">
            <AlertCircle className="w-3 h-3 mr-1" />
            {connectionIssues.length} Issues
          </Badge>
        )}
      </div>

      <div className="space-y-3">
        {players.map((player) => (
          <div key={player.user_id} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-slate-700 text-slate-300">
                  {player.display_name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{player.display_name}</span>
                  {player.is_host && <Crown className="w-4 h-4 text-yellow-400" />}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <span>@{player.username}</span>
                  {player.is_online && <span>• {player.latency}ms</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {player.is_online ? (
                <Badge variant="secondary" className="bg-green-500/20 text-green-400">
                  <Wifi className="w-3 h-3 mr-1" />
                  Online
                </Badge>
              ) : (
                <Badge variant="secondary" className="bg-red-500/20 text-red-400">
                  <WifiOff className="w-3 h-3 mr-1" />
                  Offline
                </Badge>
              )}

              {isHost && player.user_id !== currentUserId && !player.is_online && (
                <Button
                  onClick={() => kickPlayer(player.user_id)}
                  size="sm"
                  variant="destructive"
                  className="bg-red-600 hover:bg-red-700"
                >
                  Kick
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {connectionIssues.length > 0 && (
        <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
          <div className="flex items-center gap-2 text-yellow-400 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{connectionIssues.length} player(s) experiencing connection issues</span>
          </div>
        </div>
      )}
    </Card>
  )
}
