"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trophy, Medal, Award, Crown, Zap, Target, Clock, Users } from "lucide-react"

interface GlobalLeaderboardProps {
  currentProfile: Profile
}

export function GlobalLeaderboard({ currentProfile }: GlobalLeaderboardProps) {
  const [topScores, setTopScores] = useState<Profile[]>([])
  const [topWPM, setTopWPM] = useState<Profile[]>([])
  const [topStreaks, setTopStreaks] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchLeaderboards()
  }, [])

  const fetchLeaderboards = async () => {
    try {
      // Top Scores
      const { data: scoresData, error: scoresError } = await supabase
        .from("profiles")
        .select("*")
        .order("high_score", { ascending: false })
        .limit(10)

      if (scoresError) throw scoresError

      // Top WPM
      const { data: wpmData, error: wpmError } = await supabase
        .from("profiles")
        .select("*")
        .order("best_wpm", { ascending: false })
        .limit(10)

      if (wpmError) throw wpmError

      // Top Streaks
      const { data: streaksData, error: streaksError } = await supabase
        .from("profiles")
        .select("*")
        .order("best_streak", { ascending: false })
        .limit(10)

      if (streaksError) throw streaksError

      setTopScores(scoresData || [])
      setTopWPM(wpmData || [])
      setTopStreaks(streaksData || [])
    } catch (error) {
      console.error("Error fetching global leaderboards:", error)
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
        return "bg-yellow-500/20 border-yellow-500/30"
      case 2:
        return "bg-gray-400/20 border-gray-400/30"
      case 3:
        return "bg-amber-600/20 border-amber-600/30"
      default:
        return "bg-muted/20 border-muted/30"
    }
  }

  const renderLeaderboard = (data: Profile[], valueKey: keyof Profile, icon: React.ReactNode, suffix = "") => {
    if (loading) {
      return (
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
      )
    }

    return (
      <div className="space-y-2">
        {data.map((profile, index) => {
          const rank = index + 1
          const value = profile[valueKey]
          const isCurrentUser = profile.id === currentProfile.id

          return (
            <div
              key={profile.id}
              className={`flex items-center gap-3 p-3 rounded-lg border transition-all duration-200 ${
                isCurrentUser ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20" : getRankColor(rank)
              }`}
            >
              {/* Rank */}
              <div className="flex items-center justify-center w-8 h-8">{getRankIcon(rank)}</div>

              {/* Player Info */}
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-primary/20 text-primary text-xs">
                  {(profile.display_name || profile.username).charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium truncate">{profile.display_name || profile.username}</p>
                  {isCurrentUser && (
                    <Badge variant="outline" className="text-xs border-primary/30 text-primary">
                      You
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    <span>{profile.total_games} games</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{profile.total_words_typed.toLocaleString()} words</span>
                  </div>
                </div>
              </div>

              {/* Value */}
              <div className="flex items-center gap-1">
                {icon}
                <Badge className={rank <= 3 ? getRankColor(rank) : "bg-muted/20 text-muted-foreground border-muted/30"}>
                  {typeof value === "number" ? value.toLocaleString() : value}
                  {suffix}
                </Badge>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <Card className="bg-muted/20 border-primary/20 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <Trophy className="w-5 h-5" />
          Global Leaderboards
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="scores" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-muted/30">
            <TabsTrigger value="scores" className="data-[state=active]:bg-primary/20">
              High Scores
            </TabsTrigger>
            <TabsTrigger value="wpm" className="data-[state=active]:bg-secondary/20">
              Best WPM
            </TabsTrigger>
            <TabsTrigger value="streaks" className="data-[state=active]:bg-accent/20">
              Best Streaks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scores" className="mt-4">
            {renderLeaderboard(topScores, "high_score", <Target className="w-4 h-4 text-primary" />)}
          </TabsContent>

          <TabsContent value="wpm" className="mt-4">
            {renderLeaderboard(topWPM, "best_wpm", <Zap className="w-4 h-4 text-secondary" />, " WPM")}
          </TabsContent>

          <TabsContent value="streaks" className="mt-4">
            {renderLeaderboard(topStreaks, "best_streak", <Trophy className="w-4 h-4 text-accent" />)}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
