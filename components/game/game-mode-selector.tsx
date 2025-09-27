"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, User, Trophy, Zap } from "lucide-react"
import { GameLobby } from "./game-lobby"
import { SinglePlayerGame } from "./single-player-game"
import { LogoutButton } from "@/components/ui/logout-button"
import type { User as SupabaseUser } from "@supabase/supabase-js"

interface GameModeSelectorProps {
  user: SupabaseUser
  profile: any
}

export function GameModeSelector({ user, profile }: GameModeSelectorProps) {
  const [selectedMode, setSelectedMode] = useState<"select" | "single" | "multiplayer">("select")

  if (selectedMode === "single") {
    return <SinglePlayerGame user={user} profile={profile} onBack={() => setSelectedMode("select")} />
  }

  if (selectedMode === "multiplayer") {
    return <GameLobby user={user} profile={profile} onBack={() => setSelectedMode("select")} />
  }

  return (
    <div className="min-h-screen relative">
      {/* Background particles */}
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

      {/* Header */}
      <div className="relative z-10 p-4 flex justify-between items-center bg-black/30 backdrop-blur-md border-b-2 border-cyan-400">
        <h1 className="text-2xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 bg-clip-text text-transparent">
          TYPING NINJA
        </h1>
        <div className="flex items-center gap-4">
          <span className="text-cyan-400 font-bold">{profile.display_name || profile.username}</span>
          <LogoutButton />
        </div>
      </div>

      {/* Mode Selection */}
      <div className="relative z-10 flex items-center justify-center min-h-[calc(100vh-80px)] p-6">
        <div className="max-w-4xl w-full">
          <div className="text-center mb-12">
            <h2 className="text-5xl md:text-7xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 bg-clip-text text-transparent mb-4">
              CHOOSE YOUR BATTLE
            </h2>
            <p className="text-xl text-gray-300 mb-8">Select your preferred game mode</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Single Player Mode */}
            <Card
              className="bg-gradient-to-br from-cyan-400/10 to-purple-500/10 border-2 border-cyan-400/50 hover:border-cyan-400 transition-all duration-300 hover:scale-105 cursor-pointer group"
              onClick={() => setSelectedMode("single")}
            >
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 p-4 bg-cyan-400/20 rounded-full w-16 h-16 flex items-center justify-center group-hover:bg-cyan-400/30 transition-colors">
                  <User className="w-8 h-8 text-cyan-400" />
                </div>
                <CardTitle className="text-2xl font-bold text-cyan-400">Single Player</CardTitle>
                <CardDescription className="text-gray-300">
                  Classic typing ninja experience with original gameplay
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2 justify-center">
                  <Badge variant="secondary" className="bg-cyan-400/20 text-cyan-400 border-cyan-400/50">
                    <Zap className="w-3 h-3 mr-1" />
                    Power-ups
                  </Badge>
                  <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50">
                    6 Categories
                  </Badge>
                  <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                    4 Difficulties
                  </Badge>
                </div>
                <ul className="text-sm text-gray-300 space-y-2">
                  <li>• Falling words gameplay</li>
                  <li>• Combo system & streaks</li>
                  <li>• Local leaderboards</li>
                  <li>• Power-up abilities</li>
                </ul>
                <Button
                  className="w-full bg-gradient-to-r from-cyan-400 to-purple-500 text-black font-bold hover:scale-105 transition-transform"
                  onClick={() => setSelectedMode("single")}
                >
                  START SOLO BATTLE
                </Button>
              </CardContent>
            </Card>

            {/* Multiplayer Mode */}
            <Card
              className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-2 border-purple-500/50 hover:border-purple-500 transition-all duration-300 hover:scale-105 cursor-pointer group"
              onClick={() => setSelectedMode("multiplayer")}
            >
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 p-4 bg-purple-500/20 rounded-full w-16 h-16 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                  <Users className="w-8 h-8 text-purple-400" />
                </div>
                <CardTitle className="text-2xl font-bold text-purple-400">Multiplayer</CardTitle>
                <CardDescription className="text-gray-300">
                  Battle up to 15 players in real-time tournaments
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2 justify-center">
                  <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50">
                    <Users className="w-3 h-3 mr-1" />
                    Up to 15 Players
                  </Badge>
                  <Badge variant="secondary" className="bg-pink-500/20 text-pink-400 border-pink-500/50">
                    <Trophy className="w-3 h-3 mr-1" />
                    Tournaments
                  </Badge>
                  <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                    Real-time
                  </Badge>
                </div>
                <ul className="text-sm text-gray-300 space-y-2">
                  <li>• Real-time multiplayer battles</li>
                  <li>• Tournament elimination mode</li>
                  <li>• Global leaderboards</li>
                  <li>• Live player rankings</li>
                </ul>
                <Button
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-black font-bold hover:scale-105 transition-transform"
                  onClick={() => setSelectedMode("multiplayer")}
                >
                  JOIN MULTIPLAYER
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center mt-12">
            <p className="text-gray-400 text-sm">Choose your preferred mode and start your typing ninja journey!</p>
          </div>
        </div>
      </div>
    </div>
  )
}
