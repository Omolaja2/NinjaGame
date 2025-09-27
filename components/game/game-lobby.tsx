"use client"
import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"
import type { Profile, GameRoom } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LogoutButton } from "@/components/ui/logout-button"
import { CreateRoomDialog } from "./create-room-dialog"
import { RoomCard } from "./room-card"
import { GlobalLeaderboard } from "./global-leaderboard"
import { Users, Trophy, Clock, Settings, ArrowLeft, Search } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

interface GameLobbyProps {
  user: User
  profile: Profile
  onBack?: () => void
}

export function GameLobby({ user, profile, onBack }: GameLobbyProps) {
  const [rooms, setRooms] = useState<GameRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "waiting" | "playing" | "tournament">("all")
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [joinCode, setJoinCode] = useState("")
  const [joiningByCode, setJoiningByCode] = useState(false)
  const supabase = createClient()
  const { toast } = useToast()
  const router = useRouter()

  useEffect(() => {
    fetchRooms()

    const roomsSubscription = supabase
      .channel("game_rooms")
      .on("postgres_changes", { event: "*", schema: "public", table: "game_rooms" }, () => {
        fetchRooms()
      })
      .subscribe()

    return () => {
      roomsSubscription.unsubscribe()
    }
  }, [])

  const fetchRooms = async () => {
    try {
      const { data, error } = await supabase
        .from("game_rooms")
        .select(`
          *,
          profiles:host_id (username, display_name)
        `)
        .order("created_at", { ascending: false })

      if (error) throw error
      setRooms(data || [])
    } catch (error) {
      console.error("Error fetching rooms:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredRooms = rooms.filter((room) => {
    if (filter === "all") return true
    if (filter === "tournament") return room.is_tournament
    return room.status === filter
  })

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

  const joinRoomByCode = async () => {
    if (!joinCode.trim()) {
      toast({
        title: "Invalid Code",
        description: "Please enter a room code",
        variant: "destructive",
      })
      return
    }

    setJoiningByCode(true)
    try {
      const { data: room, error } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("room_code", joinCode.toUpperCase())
        .eq("status", "waiting")
        .single()

      if (error || !room) {
        toast({
          title: "Room Not Found",
          description: "Invalid room code or room is not available",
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

      const { data: existing } = await supabase
        .from("room_participants")
        .select("id")
        .eq("room_id", room.id)
        .eq("user_id", profile.id)
        .single()

      if (!existing) {
        await supabase.from("room_participants").insert({
          room_id: room.id,
          user_id: profile.id,
        })

        await supabase
          .from("game_rooms")
          .update({ current_players: room.current_players + 1 })
          .eq("id", room.id)
      }

      router.push(`/game/room/${room.id}`)
    } catch (error) {
      console.error("Error joining room by code:", error)
      toast({
        title: "Join Failed",
        description: "Failed to join room. Please try again.",
        variant: "destructive",
      })
    } finally {
      setJoiningByCode(false)
      setJoinCode("")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <div className="bg-particles">
        {Array.from({ length: 30 }).map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${Math.random() * 3 + 1}px`,
              height: `${Math.random() * 3 + 1}px`,
              animationDelay: `${Math.random() * 6}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10">
        <header className="border-b-2 border-cyan-400 bg-black/30 backdrop-blur-lg">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              {onBack && (
                <Button
                  variant="outline"
                  onClick={onBack}
                  className="border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black bg-transparent"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              )}
              <h1 className="text-2xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 bg-clip-text text-transparent">
                TYPING NINJA
              </h1>
              <Badge variant="outline" className="border-purple-500 text-purple-400 bg-purple-500/10">
                Multiplayer
              </Badge>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-400">Welcome back,</p>
                <p className="font-bold text-cyan-400">{profile.display_name || profile.username}</p>
              </div>
              <LogoutButton />
            </div>
          </div>
        </header>

        <div className="border-b border-cyan-400/20 bg-black/20 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-center gap-8 text-sm">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-400" />
                <span className="text-gray-300">High Score:</span>
                <span className="font-bold text-cyan-400">{profile.high_score.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                <span className="text-gray-300">Best WPM:</span>
                <span className="font-bold text-cyan-400">{profile.best_wpm}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-green-400" />
                <span className="text-gray-300">Games Played:</span>
                <span className="font-bold text-cyan-400">{profile.total_games}</span>
              </div>
            </div>
          </div>
        </div>

        <main className="container mx-auto px-4 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-80">
              <Card className="bg-gradient-to-br from-cyan-400/10 to-purple-500/10 border-2 border-cyan-400/50 backdrop-blur-sm mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-cyan-400">
                    <Settings className="w-5 h-5" />
                    Game Controls
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <CreateRoomDialog profile={profile} onRoomCreated={fetchRooms} />

                  <div className="space-y-2 pt-4 border-t border-cyan-400/30">
                    <Label className="text-cyan-400 font-bold">Join by Room Code</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter room code"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        className="bg-black/70 border-2 border-cyan-400 text-white font-mono text-center"
                        maxLength={8}
                      />
                      <Button
                        onClick={joinRoomByCode}
                        disabled={joiningByCode || !joinCode.trim()}
                        size="sm"
                        className="bg-gradient-to-r from-purple-500 to-pink-500 text-black font-bold hover:scale-105 transition-transform"
                      >
                        {joiningByCode ? "..." : <Search className="w-4 h-4" />}
                      </Button>
                    </div>
                    <p className="text-xs text-gray-400">Enter an 8-character room code to join directly</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-cyan-400 font-bold">Filter Rooms</Label>
                    <Select value={filter} onValueChange={(value: any) => setFilter(value)}>
                      <SelectTrigger className="bg-black/70 border-2 border-cyan-400 text-white focus:border-purple-500">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-black/90 border-cyan-400">
                        <SelectItem value="all">All Rooms</SelectItem>
                        <SelectItem value="waiting">Waiting</SelectItem>
                        <SelectItem value="playing">In Progress</SelectItem>
                        <SelectItem value="tournament">Tournaments</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="pt-4 border-t border-cyan-400/30">
                    <button
                      onClick={() => setShowLeaderboard(!showLeaderboard)}
                      className="w-full p-3 text-sm font-bold text-cyan-400 hover:bg-cyan-400/20 rounded-lg transition-all duration-300 border border-cyan-400/50 hover:border-cyan-400"
                    >
                      {showLeaderboard ? "Hide" : "Show"} Global Leaderboard
                    </button>
                  </div>

                  <div className="pt-4 border-t border-cyan-400/30">
                    <h4 className="font-bold text-cyan-400 mb-3">Quick Stats</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between p-2 bg-black/30 rounded border border-cyan-400/20">
                        <span className="text-gray-300">Active Rooms:</span>
                        <span className="font-bold text-yellow-400">
                          {rooms.filter((r) => r.status !== "finished").length}
                        </span>
                      </div>
                      <div className="flex justify-between p-2 bg-black/30 rounded border border-purple-500/20">
                        <span className="text-gray-300">Tournaments:</span>
                        <span className="font-bold text-purple-400">{rooms.filter((r) => r.is_tournament).length}</span>
                      </div>
                      <div className="flex justify-between p-2 bg-black/30 rounded border border-green-400/20">
                        <span className="text-gray-300">Players Online:</span>
                        <span className="font-bold text-green-400">
                          {rooms.reduce((acc, r) => acc + r.current_players, 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {showLeaderboard && <GlobalLeaderboard currentProfile={profile} />}
            </aside>

            <div className="flex-1">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                  MULTIPLAYER BATTLES
                </h2>
                <Badge variant="outline" className="border-cyan-400/50 text-cyan-400 bg-cyan-400/10 px-3 py-1">
                  {filteredRooms.length} rooms
                </Badge>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Card
                      key={i}
                      className="bg-gradient-to-br from-cyan-400/10 to-purple-500/10 border border-cyan-400/30 animate-pulse"
                    >
                      <CardHeader>
                        <div className="h-4 bg-cyan-400/20 rounded w-3/4"></div>
                        <div className="h-3 bg-purple-500/20 rounded w-1/2"></div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="h-3 bg-gray-600/20 rounded"></div>
                          <div className="h-3 bg-gray-600/20 rounded w-2/3"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : filteredRooms.length === 0 ? (
                <Card className="bg-gradient-to-br from-cyan-400/10 to-purple-500/10 border-2 border-cyan-400/50 backdrop-blur-sm">
                  <CardContent className="py-12 text-center">
                    <Users className="w-16 h-16 text-cyan-400/50 mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-cyan-400 mb-2">No Battles Found</h3>
                    <p className="text-gray-300 mb-6 text-lg">
                      {filter === "all"
                        ? "No multiplayer battles available. Create one to get started!"
                        : `No ${filter} battles available.`}
                    </p>
                    <CreateRoomDialog profile={profile} onRoomCreated={fetchRooms} />
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredRooms.map((room) => (
                    <RoomCard key={room.id} room={room} profile={profile} onUpdate={fetchRooms} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
