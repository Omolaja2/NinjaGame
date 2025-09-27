"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"
import type { Profile, GameRoom } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, Trophy, Clock, Zap, Crown, ArrowLeft, AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

interface JoinRoomPageProps {
  code: string
  user: User
  profile: Profile
}

export function JoinRoomPage({ code, user, profile }: JoinRoomPageProps) {
  const [room, setRoom] = useState<(GameRoom & { profiles?: { username: string; display_name?: string } }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    fetchRoom()
  }, [code])

  const fetchRoom = async () => {
    try {
      const { data, error } = await supabase
        .from("game_rooms")
        .select(`
          *,
          profiles:host_id (username, display_name)
        `)
        .eq("room_code", code.toUpperCase())
        .single()

      if (error || !data) {
        setError("Room not found or invalid code")
        return
      }

      setRoom(data)
    } catch (error) {
      console.error("Error fetching room:", error)
      setError("Failed to load room information")
    } finally {
      setLoading(false)
    }
  }

  const joinRoom = async () => {
    if (!room) return

    if (room.status !== "waiting") {
      toast({
        title: "Cannot Join",
        description: "This room is no longer accepting players",
        variant: "destructive",
      })
      return
    }

    if (room.current_players >= room.max_players) {
      toast({
        title: "Room Full",
        description: "This room has reached maximum capacity",
        variant: "destructive",
      })
      return
    }

    setJoining(true)
    try {
      // Check if already in room
      const { data: existing } = await supabase
        .from("room_participants")
        .select("id")
        .eq("room_id", room.id)
        .eq("user_id", profile.id)
        .single()

      if (!existing) {
        // Add participant
        await supabase.from("room_participants").insert({
          room_id: room.id,
          user_id: profile.id,
        })

        // Update room player count
        await supabase
          .from("game_rooms")
          .update({ current_players: room.current_players + 1 })
          .eq("id", room.id)
      }

      // Navigate to room
      router.push(`/game/room/${room.id}`)
    } catch (error) {
      console.error("Error joining room:", error)
      toast({
        title: "Join Failed",
        description: "Failed to join room. Please try again.",
        variant: "destructive",
      })
    } finally {
      setJoining(false)
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "text-green-400"
      case "medium":
        return "text-yellow-400"
      case "hard":
        return "text-orange-400"
      case "expert":
        return "text-red-400"
      default:
        return "text-primary"
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-particles">
          {Array.from({ length: 50 }).map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                width: `${Math.random() * 4 + 2}px`,
                height: `${Math.random() * 4 + 2}px`,
                animationDelay: `${Math.random() * 6}s`,
              }}
            />
          ))}
        </div>
        <div className="relative z-10 text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400 mx-auto mb-4"></div>
          <p className="text-cyan-400 text-lg">Loading room...</p>
        </div>
      </div>
    )
  }

  if (error || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-particles">
          {Array.from({ length: 50 }).map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                width: `${Math.random() * 4 + 2}px`,
                height: `${Math.random() * 4 + 2}px`,
                animationDelay: `${Math.random() * 6}s`,
              }}
            />
          ))}
        </div>
        <div className="relative z-10 text-center">
          <Card className="bg-gradient-to-br from-red-400/10 to-orange-400/10 border-2 border-red-400/50 backdrop-blur-sm max-w-md">
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-red-400 mb-2">Room Not Found</h2>
              <p className="text-gray-300 mb-6">
                {error || "The room code you're looking for doesn't exist or has expired."}
              </p>
              <div className="flex gap-4 justify-center">
                <Button
                  onClick={() => router.push("/game")}
                  className="bg-gradient-to-r from-cyan-400 to-purple-500 text-black font-bold"
                >
                  Browse Rooms
                </Button>
                <Button
                  onClick={() => router.back()}
                  variant="outline"
                  className="border-gray-400 text-gray-400 hover:bg-gray-400 hover:text-black"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-particles">
        {Array.from({ length: 50 }).map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${Math.random() * 4 + 2}px`,
              height: `${Math.random() * 4 + 2}px`,
              animationDelay: `${Math.random() * 6}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-2xl w-full mx-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 bg-clip-text text-transparent mb-4">
            JOIN BATTLE
          </h1>
          <p className="text-gray-300 text-lg">You've been invited to join a typing battle!</p>
        </div>

        <Card className="bg-gradient-to-br from-cyan-400/10 to-purple-500/10 border-2 border-cyan-400/50 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl text-cyan-400 flex items-center gap-2">
                  {room.is_tournament && <Trophy className="w-6 h-6 text-yellow-500" />}
                  {room.name}
                </CardTitle>
                <div className="flex items-center gap-2 mt-2 text-gray-300">
                  <Crown className="w-4 h-4" />
                  <span>Hosted by {room.profiles?.display_name || room.profiles?.username || "Unknown"}</span>
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-yellow-400 mb-1 tracking-wider">{room.room_code}</div>
                <p className="text-xs text-gray-400">Room Code</p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-black/30 rounded-lg border border-cyan-400/20">
                <Users className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                <div className="text-lg font-bold text-cyan-400">
                  {room.current_players}/{room.max_players}
                </div>
                <div className="text-xs text-gray-400">Players</div>
              </div>

              <div className="text-center p-3 bg-black/30 rounded-lg border border-purple-500/20">
                <div className="text-lg font-bold text-purple-400 capitalize mb-2">{room.category}</div>
                <div className="text-xs text-gray-400">Category</div>
              </div>

              <div className="text-center p-3 bg-black/30 rounded-lg border border-yellow-500/20">
                <Zap className={`w-6 h-6 mx-auto mb-2 ${getDifficultyColor(room.difficulty)}`} />
                <div className={`text-lg font-bold capitalize ${getDifficultyColor(room.difficulty)}`}>
                  {room.difficulty}
                </div>
                <div className="text-xs text-gray-400">Difficulty</div>
              </div>

              <div className="text-center p-3 bg-black/30 rounded-lg border border-green-500/20">
                <Clock className="w-6 h-6 text-green-400 mx-auto mb-2" />
                <div className="text-lg font-bold text-green-400">{new Date(room.created_at).toLocaleTimeString()}</div>
                <div className="text-xs text-gray-400">Created</div>
              </div>
            </div>

            {room.is_tournament && (
              <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 text-yellow-400 mb-2">
                  <Trophy className="w-5 h-5" />
                  <span className="font-bold">Tournament Mode</span>
                </div>
                <p className="text-sm text-gray-300">
                  This is an elimination tournament. Only the fastest typists will advance to the next round!
                </p>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <Button
                onClick={() => router.push("/game")}
                variant="outline"
                className="flex-1 border-gray-400 text-gray-400 hover:bg-gray-400 hover:text-black"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Browse Other Rooms
              </Button>
              <Button
                onClick={joinRoom}
                disabled={joining || room.status !== "waiting" || room.current_players >= room.max_players}
                className="flex-1 bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 text-black font-bold hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {joining
                  ? "Joining..."
                  : room.status !== "waiting"
                    ? "Room Started"
                    : room.current_players >= room.max_players
                      ? "Room Full"
                      : "Join Battle"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
