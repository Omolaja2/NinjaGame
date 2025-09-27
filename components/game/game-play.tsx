"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import type { GameRoom, Profile, RoomParticipant, TournamentRound } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { RealTimeLeaderboard } from "./real-time-leaderboard"
import ConnectionStatus from "./connection-status"
import { useConnectionStatus } from "@/hooks/use-connection-status"
import { Trophy, Clock, Zap, Heart, Target, Pause, Play, WifiOff, AlertTriangle } from "lucide-react"

interface GamePlayProps {
  room: GameRoom
  profile: Profile
  participant: RoomParticipant
  participants: (RoomParticipant & {
    profiles: {
      username: string
      display_name?: string
      high_score: number
      best_wpm: number
    }
  })[]
  currentRound: TournamentRound | null
}

const wordCategories = {
  programming: [
    "function",
    "variable",
    "array",
    "object",
    "string",
    "boolean",
    "integer",
    "loop",
    "condition",
    "class",
    "method",
    "parameter",
    "return",
    "import",
    "export",
    "async",
    "await",
    "promise",
    "callback",
    "closure",
  ],
  technology: [
    "artificial",
    "intelligence",
    "machine",
    "learning",
    "neural",
    "network",
    "algorithm",
    "blockchain",
    "cryptocurrency",
    "quantum",
    "computing",
    "virtual",
    "reality",
    "augmented",
    "cloud",
    "cybersecurity",
    "encryption",
    "database",
    "server",
    "client",
  ],
  gaming: [
    "player",
    "character",
    "avatar",
    "level",
    "quest",
    "mission",
    "achievement",
    "leaderboard",
    "multiplayer",
    "campaign",
    "storyline",
    "graphics",
    "rendering",
    "texture",
    "polygon",
    "frame",
    "loading",
    "checkpoint",
    "upgrade",
    "powerup",
  ],
  science: [
    "hypothesis",
    "theory",
    "experiment",
    "observation",
    "analysis",
    "conclusion",
    "variable",
    "control",
    "sample",
    "population",
    "statistics",
    "correlation",
    "causation",
    "molecule",
    "atom",
    "electron",
    "proton",
    "neutron",
    "element",
    "compound",
  ],
  business: [
    "strategy",
    "marketing",
    "revenue",
    "profit",
    "investment",
    "capital",
    "equity",
    "stakeholder",
    "shareholder",
    "dividend",
    "portfolio",
    "budget",
    "forecast",
    "analysis",
    "metrics",
    "performance",
    "productivity",
    "efficiency",
    "optimization",
    "automation",
  ],
  random: [
    "challenge",
    "adventure",
    "journey",
    "destination",
    "exploration",
    "discovery",
    "creativity",
    "imagination",
    "inspiration",
    "motivation",
    "determination",
    "persistence",
    "resilience",
    "courage",
    "confidence",
    "success",
    "achievement",
    "excellence",
    "mastery",
    "expertise",
  ],
}

interface FallingWord {
  id: string
  text: string
  x: number
  y: number
  speed: number
  element?: HTMLDivElement
}

export function GamePlay({ room, profile, participant, participants, currentRound }: GamePlayProps) {
  const [gameState, setGameState] = useState({
    score: 0,
    level: 1,
    lives: 5,
    wordsTyped: 0,
    streak: 0,
    wpm: 0,
    timeElapsed: 0,
    isPaused: false,
    isFinished: false,
  })

  const [fallingWords, setFallingWords] = useState<FallingWord[]>([])
  const [currentInput, setCurrentInput] = useState("")
  const [gameStartTime] = useState(Date.now())
  const gameAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const animationRef = useRef<number>()
  const spawnIntervalRef = useRef<NodeJS.Timeout>()

  const { isConnected, reconnecting, latency } = useConnectionStatus()
  const [connectionWarningShown, setConnectionWarningShown] = useState(false)

  const supabase = createClient()
  const words = wordCategories[room.category as keyof typeof wordCategories] || wordCategories.random

  const difficultySettings = {
    easy: { spawnRate: 2500, fallSpeed: 2, lives: 5 },
    medium: { spawnRate: 2000, fallSpeed: 2.5, lives: 4 },
    hard: { spawnRate: 1500, fallSpeed: 3, lives: 3 },
    expert: { spawnRate: 1000, fallSpeed: 4, lives: 2 },
  }

  const settings = difficultySettings[room.difficulty as keyof typeof difficultySettings]

  useEffect(() => {
    startGame()
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      if (spawnIntervalRef.current) clearInterval(spawnIntervalRef.current)
    }
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      if (!gameState.isPaused && !gameState.isFinished) {
        setGameState((prev) => ({
          ...prev,
          timeElapsed: Math.floor((Date.now() - gameStartTime) / 1000),
          wpm: Math.round(prev.wordsTyped / ((Date.now() - gameStartTime) / 60000) || 0),
        }))
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [gameState.isPaused, gameState.isFinished, gameStartTime])

  useEffect(() => {
    if (!isConnected && !connectionWarningShown && !gameState.isFinished) {
      setConnectionWarningShown(true)
      setGameState((prev) => ({ ...prev, isPaused: true }))
    } else if (isConnected && connectionWarningShown) {
      setConnectionWarningShown(false)
    }
  }, [isConnected, connectionWarningShown, gameState.isFinished])

  const startGame = () => {
    setGameState((prev) => ({ ...prev, lives: settings.lives }))
    spawnWord()
    gameLoop()
    startWordSpawning()
    inputRef.current?.focus()
  }

  const startWordSpawning = () => {
    spawnIntervalRef.current = setInterval(() => {
      if (!gameState.isPaused && !gameState.isFinished) {
        spawnWord()
      }
    }, settings.spawnRate / gameState.level)
  }

  const spawnWord = () => {
    if (!gameAreaRef.current) return

    const word = words[Math.floor(Math.random() * words.length)]
    const gameArea = gameAreaRef.current.getBoundingClientRect()

    const newWord: FallingWord = {
      id: Math.random().toString(36).substr(2, 9),
      text: word,
      x: Math.random() * (gameArea.width - 200),
      y: -50,
      speed: settings.fallSpeed,
    }

    setFallingWords((prev) => [...prev, newWord])
  }

  const gameLoop = () => {
    if (!gameState.isPaused && !gameState.isFinished) {
      setFallingWords((prev) =>
        prev
          .map((word) => ({
            ...word,
            y: word.y + word.speed,
          }))
          .filter((word) => {
            if (word.y > window.innerHeight) {
              setGameState((prevState) => {
                const newLives = prevState.lives - 1
                const newStreak = 0
                if (newLives <= 0) {
                  finishGame()
                }
                return { ...prevState, lives: newLives, streak: newStreak }
              })
              return false
            }
            return true
          }),
      )
    }

    animationRef.current = requestAnimationFrame(gameLoop)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentInput(e.target.value)
  }

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    checkWord()
  }

  const checkWord = () => {
    const input = currentInput.trim().toLowerCase()
    const matchingWordIndex = fallingWords.findIndex((word) => word.text.toLowerCase() === input)

    if (matchingWordIndex !== -1) {
      setFallingWords((prev) => prev.filter((_, index) => index !== matchingWordIndex))
      setGameState((prev) => {
        const newScore = prev.score + 10 * prev.level + prev.streak * 2
        const newWordsTyped = prev.wordsTyped + 1
        const newStreak = prev.streak + 1
        const newLevel = Math.floor(newWordsTyped / 10) + 1

        return {
          ...prev,
          score: newScore,
          wordsTyped: newWordsTyped,
          streak: newStreak,
          level: newLevel,
        }
      })
      setCurrentInput("")
    } else if (input !== "") {
      setGameState((prev) => ({ ...prev, streak: 0 }))
      setCurrentInput("")
    }
  }

  const togglePause = () => {
    setGameState((prev) => ({ ...prev, isPaused: !prev.isPaused }))
  }

  const finishGame = async () => {
    setGameState((prev) => ({ ...prev, isFinished: true }))

    if (animationRef.current) cancelAnimationFrame(animationRef.current)
    if (spawnIntervalRef.current) clearInterval(spawnIntervalRef.current)

    let retries = 3
    while (retries > 0) {
      try {
        await supabase.from("game_sessions").insert({
          room_id: room.id,
          user_id: profile.id,
          score: gameState.score,
          level: gameState.level,
          words_per_minute: gameState.wpm,
          words_typed: gameState.wordsTyped,
          best_streak: gameState.streak,
          lives_remaining: gameState.lives,
          is_finished: true,
          finished_at: new Date().toISOString(),
        })

        await supabase
          .from("profiles")
          .update({
            high_score: Math.max(profile.high_score, gameState.score),
            best_wpm: Math.max(profile.best_wpm, gameState.wpm),
            best_streak: Math.max(profile.best_streak, gameState.streak),
            total_games: profile.total_games + 1,
            total_score: profile.total_score + gameState.score,
            total_words_typed: profile.total_words_typed + gameState.wordsTyped,
          })
          .eq("id", profile.id)

        break
      } catch (error) {
        console.error("Error saving game session:", error)
        retries--
        if (retries > 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000))
        }
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background relative overflow-hidden">
      <div className="bg-particles">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${Math.random() * 2 + 1}px`,
              height: `${Math.random() * 2 + 1}px`,
              animationDelay: `${Math.random() * 6}s`,
            }}
          />
        ))}
      </div>

      <header className="relative z-20 border-b border-primary/20 bg-muted/10 backdrop-blur-lg">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <h1 className="text-xl font-black text-primary">{room.name}</h1>
              {room.is_tournament && currentRound && (
                <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                  <Trophy className="w-3 h-3 mr-1" />
                  Round {currentRound.round_number}
                </Badge>
              )}
              <ConnectionStatus />
            </div>

            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-1">
                <Target className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Score:</span>
                <span className="font-bold text-primary">{gameState.score.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="w-4 h-4 text-secondary" />
                <span className="text-muted-foreground">Level:</span>
                <span className="font-bold text-secondary">{gameState.level}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-accent" />
                <span className="text-muted-foreground">WPM:</span>
                <span className="font-bold text-accent">{gameState.wpm}</span>
              </div>
              <div className="flex items-center gap-1">
                <Heart className="w-4 h-4 text-red-400" />
                <span className="text-muted-foreground">Lives:</span>
                <span className="font-bold text-red-400">{gameState.lives}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-120px)]">
        <div className="flex-1 relative">
          <div ref={gameAreaRef} className="relative z-10 h-full overflow-hidden">
            {fallingWords.map((word) => (
              <div
                key={word.id}
                className="absolute px-4 py-2 bg-gradient-to-r from-primary/20 to-secondary/20 border border-primary/30 rounded-full text-primary font-bold backdrop-blur-sm"
                style={{
                  left: `${word.x}px`,
                  top: `${word.y}px`,
                  transform: currentInput.toLowerCase() === word.text.toLowerCase() ? "scale(1.1)" : "scale(1)",
                  boxShadow:
                    currentInput.toLowerCase() === word.text.toLowerCase()
                      ? "0 0 20px rgba(var(--color-primary), 0.5)"
                      : "none",
                }}
              >
                {word.text}
              </div>
            ))}

            {!isConnected && (
              <div className="absolute inset-0 bg-background/90 backdrop-blur-sm flex items-center justify-center z-40">
                <Card className="bg-muted/90 border-red-500/30">
                  <CardContent className="p-8 text-center">
                    <WifiOff className="w-12 h-12 text-red-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-red-400 mb-4">Connection Lost</h2>
                    <p className="text-muted-foreground mb-4">
                      {reconnecting ? "Attempting to reconnect..." : "Please check your internet connection"}
                    </p>
                    {reconnecting && (
                      <div className="flex items-center justify-center gap-2 text-yellow-400">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-400"></div>
                        <span>Reconnecting...</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {isConnected && latency > 1000 && (
              <div className="absolute top-4 right-4 z-30">
                <Card className="bg-yellow-500/10 border-yellow-500/30">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 text-yellow-400 text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      <span>High latency: {latency}ms</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {gameState.isPaused && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-30">
                <Card className="bg-muted/90 border-primary/30">
                  <CardContent className="p-8 text-center">
                    <h2 className="text-2xl font-bold text-primary mb-4">Game Paused</h2>
                    <Button onClick={togglePause} className="bg-gradient-to-r from-primary to-secondary text-black">
                      <Play className="w-4 h-4 mr-2" />
                      Resume
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {gameState.isFinished && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-30">
                <Card className="bg-muted/90 border-primary/30 max-w-md">
                  <CardHeader>
                    <CardTitle className="text-center text-primary">Game Over!</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="text-center">
                        <p className="text-muted-foreground">Final Score</p>
                        <p className="text-xl font-bold text-primary">{gameState.score.toLocaleString()}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground">Words Typed</p>
                        <p className="text-xl font-bold text-secondary">{gameState.wordsTyped}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground">Best WPM</p>
                        <p className="text-xl font-bold text-accent">{gameState.wpm}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground">Best Streak</p>
                        <p className="text-xl font-bold text-yellow-400">{gameState.streak}</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => window.location.reload()}
                      className="w-full bg-gradient-to-r from-primary to-secondary text-black"
                    >
                      Play Again
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-primary/20 bg-muted/10 backdrop-blur-lg">
            <div className="px-4 py-4">
              <div className="flex items-center gap-4">
                <form onSubmit={handleInputSubmit} className="flex-1">
                  <input
                    ref={inputRef}
                    type="text"
                    value={currentInput}
                    onChange={handleInputChange}
                    placeholder="Type the falling words..."
                    className="w-full px-6 py-3 text-lg font-mono bg-input border-2 border-primary/30 rounded-full text-foreground placeholder-muted-foreground focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                    disabled={gameState.isPaused || gameState.isFinished}
                  />
                </form>
                <Button
                  onClick={togglePause}
                  variant="outline"
                  size="lg"
                  className="border-primary/30 text-primary hover:bg-primary hover:text-black bg-transparent"
                  disabled={gameState.isFinished}
                >
                  {gameState.isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                </Button>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span>Streak: {gameState.streak}</span>
                  <span>
                    Time: {Math.floor(gameState.timeElapsed / 60)}:
                    {(gameState.timeElapsed % 60).toString().padStart(2, "0")}
                  </span>
                </div>
                <Progress value={(gameState.streak % 10) * 10} className="h-2" />
              </div>
            </div>
          </div>
        </div>

        <div className="w-80 border-l border-primary/20 bg-muted/5 p-4 overflow-y-auto">
          <RealTimeLeaderboard room={room} profile={profile} currentRound={currentRound?.round_number} />
        </div>
      </div>
    </div>
  )
}
