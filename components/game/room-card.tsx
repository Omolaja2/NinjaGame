"use client"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { GameRoom, Profile } from "@/lib/types/game"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, Crown, Trophy, Clock, Zap, Share2, Check } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

interface RoomCardProps {
  room: GameRoom & { profiles?: { username: string; display_name?: string } }
  profile: Profile
  onUpdate: () => void
}

export function RoomCard({ room, profile, onUpdate }: RoomCardProps) {
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const supabase = createClient()
  const router = useRouter()
  const { toast } = useToast()

  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-green-500/20 text-green-400 border-green-500/30"
      case "playing":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      case "finished":
        return "bg-gray-500/20 text-gray-400 border-gray-500/30"
      default:
        return "bg-primary/20 text-primary border-primary/30"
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

  const handleJoinRoom = async () => {
    if (room.current_players >= room.max_players) return

    setLoading(true)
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
    } finally {
      setLoading(false)
    }
  }

  const copyRoomInfo = async () => {
    const roomLink = room.room_code ? `${window.location.origin}/join/${room.room_code}` : `Room ID: ${room.id}`

    try {
      await navigator.clipboard.writeText(roomLink)
      setCopied(true)
      toast({
        title: "Copied!",
        description: room.room_code ? "Room link copied to clipboard" : "Room ID copied to clipboard",
      })
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Please copy manually",
        variant: "destructive",
      })
    }
  }

  const canJoin = room.status === "waiting" && room.current_players < room.max_players

  return (
    <Card className="bg-muted/20 border-primary/20 backdrop-blur-sm hover:border-primary/40 transition-all duration-200 hover:scale-[1.02]">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg text-primary flex items-center gap-2">
              {room.is_tournament && <Trophy className="w-4 h-4 text-yellow-500" />}
              {room.name}
              {room.room_code && (
                <Badge
                  variant="outline"
                  className="border-yellow-400/50 text-yellow-400 bg-yellow-400/10 text-xs font-mono"
                >
                  {room.room_code}
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <Crown className="w-3 h-3" />
              {room.profiles?.display_name || room.profiles?.username || "Unknown Host"}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={getStatusColor(room.status)} variant="outline">
              {room.status}
            </Badge>
            <Button
              onClick={copyRoomInfo}
              size="sm"
              variant="outline"
              className="border-cyan-400/30 text-cyan-400 hover:bg-cyan-400 hover:text-black p-2 bg-transparent"
            >
              {copied ? <Check className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">
                {room.current_players}/{room.max_players}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Zap className={`w-4 h-4 ${getDifficultyColor(room.difficulty)}`} />
              <span className={getDifficultyColor(room.difficulty)}>{room.difficulty}</span>
            </div>
          </div>
          <Badge variant="outline" className="border-secondary/30 text-secondary">
            {room.category}
          </Badge>
        </div>

        {room.is_tournament && (
          <div className="flex items-center gap-2 text-xs text-yellow-400 bg-yellow-500/10 rounded p-2">
            <Trophy className="w-3 h-3" />
            <span>Tournament Mode - Round {room.tournament_round}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-muted-foreground">
            <Clock className="w-3 h-3 inline mr-1" />
            {new Date(room.created_at).toLocaleTimeString()}
          </div>

          <Button
            onClick={handleJoinRoom}
            disabled={!canJoin || loading}
            size="sm"
            className={
              canJoin
                ? "bg-gradient-to-r from-primary to-secondary text-black font-bold hover:scale-105 transition-transform"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }
          >
            {loading ? "Joining..." : canJoin ? "Join" : room.status === "playing" ? "In Progress" : "Full"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
