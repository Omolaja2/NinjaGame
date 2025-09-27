"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { GameRoom as GameRoomType, Profile, RoomParticipant, TournamentRound } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { TournamentBracket } from "./tournament-bracket"
import { GamePlay } from "./game-play"
import ConnectionStatus from "./connection-status"
import PlayerConnectionManager from "./player-connection-manager"
import { Users, Crown, Trophy, Settings, Play, UserX } from "lucide-react"
import { useRouter } from "next/navigation"

interface GameRoomProps {
  room: GameRoomType & { profiles?: { username: string; display_name?: string } }
  profile: Profile
  participant: RoomParticipant
}

interface ParticipantWithProfile extends RoomParticipant {
  profiles: {
    username: string
    display_name?: string
    high_score: number
    best_wpm: number
  }
}

export function GameRoom({ room: initialRoom, profile, participant }: GameRoomProps) {
  const [room, setRoom] = useState(initialRoom)
  const [participants, setParticipants] = useState<ParticipantWithProfile[]>([])
  const [currentRound, setCurrentRound] = useState<TournamentRound | null>(null)
  const [loading, setLoading] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [disconnectedPlayers, setDisconnectedPlayers] = useState<string[]>([])
  const supabase = createClient()
  const router = useRouter()

  const isHost = room.host_id === profile.id
  const canStart = isHost && room.status === "waiting" && participants.length >= 2

  useEffect(() => {
    fetchParticipants()
    fetchCurrentRound()

    const roomSubscription = supabase
      .channel(`room_${room.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_rooms", filter: `id=eq.${room.id}` },
        (payload) => {
          if (payload.new) {
            setRoom(payload.new as any)
            if (payload.new.status === "playing") {
              setGameStarted(true)
            }
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_participants", filter: `room_id=eq.${room.id}` },
        () => {
          fetchParticipants()
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournament_rounds", filter: `room_id=eq.${room.id}` },
        () => {
          fetchCurrentRound()
        },
      )
      .subscribe()

    return () => {
      roomSubscription.unsubscribe()
    }
  }, [room.id])

  const fetchParticipants = async () => {
    try {
      const { data, error } = await supabase
        .from("room_participants")
        .select(`
          *,
          profiles (username, display_name, high_score, best_wpm)
        `)
        .eq("room_id", room.id)
        .order("joined_at")

      if (error) throw error
      setParticipants(data || [])
    } catch (error) {
      console.error("Error fetching participants:", error)
    }
  }

  const fetchCurrentRound = async () => {
    if (!room.is_tournament) return

    try {
      const { data, error } = await supabase
        .from("tournament_rounds")
        .select("*")
        .eq("room_id", room.id)
        .eq("round_number", room.tournament_round)
        .single()

      if (error && error.code !== "PGRST116") throw error
      setCurrentRound(data)
    } catch (error) {
      console.error("Error fetching current round:", error)
    }
  }

  const handleStartGame = async () => {
    if (!canStart) return

    setLoading(true)
    try {
      if (room.is_tournament) {
        const { data: tournamentRound, error: roundError } = await supabase
          .from("tournament_rounds")
          .insert({
            room_id: room.id,
            round_number: 1,
            participants_count: participants.length,
            status: "playing",
            started_at: new Date().toISOString(),
          })
          .select()
          .single()

        if (roundError) throw roundError
        setCurrentRound(tournamentRound)
      }

      await supabase
        .from("game_rooms")
        .update({
          status: "playing",
          started_at: new Date().toISOString(),
        })
        .eq("id", room.id)

      setGameStarted(true)
    } catch (error) {
      console.error("Error starting game:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleLeaveRoom = async () => {
    try {
      await supabase.from("room_participants").delete().eq("room_id", room.id).eq("user_id", profile.id)

      await supabase
        .from("game_rooms")
        .update({ current_players: Math.max(0, room.current_players - 1) })
        .eq("id", room.id)

      router.push("/game")
    } catch (error) {
      console.error("Error leaving room:", error)
    }
  }

  const activeParticipants = participants.filter((p) => !p.is_eliminated)
  const eliminatedParticipants = participants.filter((p) => p.is_eliminated)

  const handlePlayerDisconnect = (userId: string) => {
    setDisconnectedPlayers((prev) => [...prev.filter((id) => id !== userId), userId])
  }

  const handlePlayerReconnect = (userId: string) => {
    setDisconnectedPlayers((prev) => prev.filter((id) => id !== userId))
  }

  if (gameStarted && room.status === "playing") {
    return (
      <GamePlay
        room={room}
        profile={profile}
        participant={participant}
        participants={participants}
        currentRound={currentRound}
      />
    )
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
        <header className="border-b border-primary/20 bg-muted/10 backdrop-blur-lg">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => router.push("/game")}
                  className="border-primary/30 text-primary hover:bg-primary hover:text-black"
                >
                  ← Back to Lobby
                </Button>
                <div>
                  <h1 className="text-2xl font-black text-primary flex items-center gap-2">
                    {room.is_tournament && <Trophy className="w-6 h-6 text-yellow-500" />}
                    {room.name}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Hosted by {room.profiles?.display_name || room.profiles?.username}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Badge className="bg-primary/20 text-primary border-primary/30">
                  {room.category} • {room.difficulty}
                </Badge>
                <Badge
                  className={
                    room.status === "waiting"
                      ? "bg-green-500/20 text-green-400 border-green-500/30"
                      : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                  }
                >
                  {room.status}
                </Badge>
                <ConnectionStatus />
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
              <Card className="bg-muted/20 border-primary/20 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <Settings className="w-5 h-5" />
                    Room Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Category:</span>
                      <p className="font-medium text-primary">{room.category}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Difficulty:</span>
                      <p className="font-medium text-secondary">{room.difficulty}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Max Players:</span>
                      <p className="font-medium">{room.max_players}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Mode:</span>
                      <p className="font-medium">{room.is_tournament ? "Tournament" : "Casual"}</p>
                    </div>
                  </div>

                  {room.is_tournament && (
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-yellow-400 mb-2">
                        <Trophy className="w-4 h-4" />
                        <span className="font-semibold">Tournament Mode</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Players with the lowest scores each round will be eliminated until only one remains!
                      </p>
                      {currentRound && (
                        <div className="mt-2 text-sm">
                          <span className="text-muted-foreground">Current Round:</span>
                          <span className="font-medium text-yellow-400 ml-2">{currentRound.round_number}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-4 border-t border-primary/20 space-y-2">
                    {isHost && canStart && (
                      <Button
                        onClick={handleStartGame}
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-primary to-secondary text-black font-bold hover:scale-105 transition-transform"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        {loading ? "Starting..." : "Start Game"}
                      </Button>
                    )}

                    <Button
                      onClick={handleLeaveRoom}
                      variant="outline"
                      className="w-full border-destructive text-destructive hover:bg-destructive hover:text-white bg-transparent"
                    >
                      <UserX className="w-4 h-4 mr-2" />
                      Leave Room
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {room.is_tournament && currentRound && (
                <TournamentBracket room={room} participants={participants} currentRound={currentRound} />
              )}

              <PlayerConnectionManager
                roomId={room.id}
                currentUserId={profile.id}
                onPlayerDisconnect={handlePlayerDisconnect}
                onPlayerReconnect={handlePlayerReconnect}
              />
            </div>

            <div className="lg:col-span-2">
              <Card className="bg-muted/20 border-primary/20 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-primary">
                      <Users className="w-5 h-5" />
                      Players ({participants.length}/{room.max_players})
                    </div>
                    {room.status === "waiting" && (
                      <Badge variant="outline" className="border-green-500/30 text-green-400">
                        Waiting for players...
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-primary">Active Players</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeParticipants.map((p) => (
                        <div
                          key={p.id}
                          className={`flex items-center gap-3 p-3 rounded-lg border ${
                            p.user_id === profile.id ? "bg-primary/10 border-primary/30" : "bg-muted/10 border-muted/30"
                          }`}
                        >
                          <Avatar className="w-10 h-10">
                            <AvatarFallback className="bg-primary/20 text-primary">
                              {(p.profiles.display_name || p.profiles.username).charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{p.profiles.display_name || p.profiles.username}</p>
                              {p.user_id === room.host_id && <Crown className="w-4 h-4 text-yellow-500" />}
                              {p.user_id === profile.id && (
                                <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                                  You
                                </Badge>
                              )}
                            </div>
                            <div className="flex gap-4 text-xs text-muted-foreground">
                              <span>High Score: {p.profiles.high_score.toLocaleString()}</span>
                              <span>Best WPM: {p.profiles.best_wpm}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {eliminatedParticipants.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-muted/30">
                      <h4 className="font-semibold text-muted-foreground mb-3">Eliminated Players</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {eliminatedParticipants.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center gap-3 p-3 rounded-lg bg-muted/5 border border-muted/20 opacity-60"
                          >
                            <Avatar className="w-10 h-10">
                              <AvatarFallback className="bg-muted/20 text-muted-foreground">
                                {(p.profiles.display_name || p.profiles.username).charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <p className="font-medium text-muted-foreground">
                                {p.profiles.display_name || p.profiles.username}
                              </p>
                              <p className="text-xs text-muted-foreground">Eliminated in Round {p.elimination_round}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {participants.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No players in this room yet.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
