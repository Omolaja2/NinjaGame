"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { GameRoom, Profile, GameSession } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Trophy, Medal, Award, Crown, Zap, Target, Clock } from "lucide-react"

interface RealTimeLeaderboardProps {
  room: GameRoom
  profile: Profile
  currentRound?: number
}

interface LeaderboardEntry extends GameSession {
  profiles: {
    username: string
    display_name?: string
  }
  rank: number
}

export function RealTimeLeaderboard({ room, profile, currentRound }: RealTimeLeaderboardProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchLeaderboard()

    // Subscribe to game session changes for real-time updates
    const leaderboardSubscription = supabase
      .channel(`leaderboard_${room.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_sessions", filter: `room_id=eq.${room.id}` },
        () => {
          fetchLeaderboard()
        },
      )
      .subscribe()

    return () => {
      leaderboardSubscription.unsubscribe()
    }
  }, [room.id, currentRound])

  const fetchLeaderboard = async () => {
    try {
      const { data, error } = await supabase
        .from("game_sessions")
        .select(`
          *,
          profiles (username, display_name)
        `)
        .eq("room_id", room.id)
        .order("score", { ascending: false })
        .order("words_per_minute", { ascending: false })
        .order("created_at", { ascending: true })

      if (error) throw error

      // Add ranks
      const rankedData = (data || []).map((entry, index) => ({
        ...entry,
        rank: index + 1,
      }))

      setLeaderboard(rankedData)
    } catch (error) {
      console.error("Error fetching leaderboard:", error)
    } finally {
      setLoading(false)
    }
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-5 h-5 text-yellow-500" />
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />
      case 3:
        return <Award className="w-5 h-5 text-amber-600" />
      default:
        return (
          <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-muted-foreground">
            #{rank}
          </span>
        )
    }
  }

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-yellow-500/20 border-yellow-500/30 text-yellow-400"
      case 2:
        return "bg-gray-400/20 border-gray-400/30 text-gray-300"
      case 3:
        return "bg-amber-600/20 border-amber-600/30 text-amber-500"
      default:
        return "bg-muted/20 border-muted/30"
    }
  }

  if (loading) {
    return (
      <Card className="bg-muted/20 border-primary/20 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Trophy className="w-5 h-5" />
            Live Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/10 animate-pulse">
                <div className="w-8 h-8 bg-muted rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
                <div className="w-16 h-6 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-muted/20 border-primary/20 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <Trophy className="w-5 h-5" />
            Live Leaderboard
            {room.is_tournament && currentRound && (
              <Badge variant="outline" className="border-yellow-500/30 text-yellow-400 ml-2">
                Round {currentRound}
              </Badge>
            )}
          </div>
          <Badge variant="outline" className="border-primary/30 text-primary">
            {leaderboard.length} players
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {leaderboard.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No scores yet. Be the first to play!</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {leaderboard.map((entry) => (
              <div
                key={entry.id}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-all duration-200 ${
                  entry.user_id === profile.id
                    ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20"
                    : getRankColor(entry.rank)
                }`}
              >
                {/* Rank */}
                <div className="flex items-center justify-center w-8 h-8">{getRankIcon(entry.rank)}</div>

                {/* Player Info */}
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">
                    {(entry.profiles.display_name || entry.profiles.username).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{entry.profiles.display_name || entry.profiles.username}</p>
                    {entry.user_id === profile.id && (
                      <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                        You
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Target className="w-3 h-3" />
                      <span>{entry.score.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      <span>{entry.words_per_minute} WPM</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{entry.words_typed} words</span>
                    </div>
                  </div>
                </div>

                {/* Score Badge */}
                <Badge
                  className={
                    entry.rank <= 3 ? getRankColor(entry.rank) : "bg-muted/20 text-muted-foreground border-muted/30"
                  }
                >
                  {entry.score.toLocaleString()}
                </Badge>

                {/* Status Indicator */}
                <div className="w-2 h-2 rounded-full">
                  {entry.is_finished ? (
                    <div className="w-full h-full bg-green-500 rounded-full"></div>
                  ) : (
                    <div className="w-full h-full bg-yellow-500 rounded-full animate-pulse"></div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tournament Elimination Warning */}
        {room.is_tournament && leaderboard.length > 2 && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-red-400 text-sm">
              <Trophy className="w-4 h-4" />
              <span className="font-semibold">Elimination Zone</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Players in the bottom 30% will be eliminated this round
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
