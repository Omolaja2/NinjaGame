"use client"

import type React from "react"

import { useState, useEffect, useRef, useCallback } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Pause, Play, RotateCcw } from "lucide-react"

interface Word {
  id: string
  text: string
  x: number
  y: number
  speed: number
  category: string
  difficulty: number
}

interface PowerUp {
  id: string
  type: "freeze" | "slow" | "double_points" | "shield"
  x: number
  y: number
  speed: number
}

interface GameState {
  words: Word[]
  powerUps: PowerUp[]
  score: number
  lives: number
  combo: number
  wpm: number
  accuracy: number
  level: number
  isPaused: boolean
  gameStarted: boolean
  gameEnded: boolean
  timeRemaining: number
}

interface MultiplayerGameEngineProps {
  roomId: string
  userId: string
  category: string
  difficulty: string
  gameDuration: number
  onGameEnd: (finalScore: number, wpm: number, accuracy: number) => void
  onScoreUpdate: (score: number, wpm: number, accuracy: number) => void
}

const WORD_CATEGORIES = {
  programming: [
    "function",
    "variable",
    "array",
    "object",
    "class",
    "method",
    "loop",
    "condition",
    "algorithm",
    "database",
  ],
  technology: [
    "computer",
    "internet",
    "software",
    "hardware",
    "network",
    "server",
    "cloud",
    "mobile",
    "digital",
    "innovation",
  ],
  gaming: ["player", "level", "quest", "character", "weapon", "armor", "magic", "battle", "victory", "adventure"],
  science: [
    "experiment",
    "hypothesis",
    "theory",
    "research",
    "discovery",
    "analysis",
    "molecule",
    "element",
    "physics",
    "chemistry",
  ],
  business: [
    "strategy",
    "marketing",
    "revenue",
    "profit",
    "customer",
    "service",
    "quality",
    "management",
    "leadership",
    "innovation",
  ],
}

const DIFFICULTY_SETTINGS = {
  easy: { wordSpeed: 1, spawnRate: 2000, maxWords: 3 },
  medium: { wordSpeed: 1.5, spawnRate: 1500, maxWords: 5 },
  hard: { wordSpeed: 2, spawnRate: 1000, maxWords: 7 },
  expert: { wordSpeed: 2.5, spawnRate: 800, maxWords: 10 },
}

export default function MultiplayerGameEngine({
  roomId,
  userId,
  category,
  difficulty,
  gameDuration,
  onGameEnd,
  onScoreUpdate,
}: MultiplayerGameEngineProps) {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const [gameState, setGameState] = useState<GameState>({
    words: [],
    powerUps: [],
    score: 0,
    lives: 5,
    combo: 0,
    wpm: 0,
    accuracy: 0,
    level: 1,
    isPaused: false,
    gameStarted: false,
    gameEnded: false,
    timeRemaining: gameDuration,
  })

  const [currentInput, setCurrentInput] = useState("")
  const [typedWords, setTypedWords] = useState(0)
  const [correctWords, setCorrectWords] = useState(0)
  const [activePowerUps, setActivePowerUps] = useState<string[]>([])

  const gameAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const gameLoopRef = useRef<NodeJS.Timeout>()
  const wordSpawnRef = useRef<NodeJS.Timeout>()
  const powerUpSpawnRef = useRef<NodeJS.Timeout>()
  const gameTimerRef = useRef<NodeJS.Timeout>()
  const startTimeRef = useRef<number>(0)

  const settings = DIFFICULTY_SETTINGS[difficulty as keyof typeof DIFFICULTY_SETTINGS]
  const wordList = WORD_CATEGORIES[category as keyof typeof WORD_CATEGORIES]

  const syncGameState = useCallback(
    async (updates: Partial<GameState>) => {
      try {
        await supabase.from("game_sessions").upsert({
          room_id: roomId,
          user_id: userId,
          score: updates.score || gameState.score,
          wpm: updates.wpm || gameState.wpm,
          accuracy: updates.accuracy || gameState.accuracy,
          lives: updates.lives || gameState.lives,
          combo: updates.combo || gameState.combo,
          level: updates.level || gameState.level,
          updated_at: new Date().toISOString(),
        })
      } catch (error) {
        console.error("Failed to sync game state:", error)
      }
    },
    [supabase, roomId, userId, gameState],
  )

  const generateWord = useCallback((): Word => {
    const word = wordList[Math.floor(Math.random() * wordList.length)]
    const gameArea = gameAreaRef.current
    if (!gameArea) return { id: "", text: word, x: 0, y: 0, speed: settings.wordSpeed, category, difficulty: 1 }

    return {
      id: `${Date.now()}-${Math.random()}`,
      text: word,
      x: Math.random() * (gameArea.clientWidth - 100),
      y: -30,
      speed: settings.wordSpeed * (activePowerUps.includes("slow") ? 0.5 : 1),
      category,
      difficulty: word.length > 6 ? 2 : 1,
    }
  }, [wordList, settings.wordSpeed, category, activePowerUps])

  const generatePowerUp = useCallback((): PowerUp => {
    const types: PowerUp["type"][] = ["freeze", "slow", "double_points", "shield"]
    const type = types[Math.floor(Math.random() * types.length)]
    const gameArea = gameAreaRef.current
    if (!gameArea) return { id: "", type, x: 0, y: 0, speed: 1 }

    return {
      id: `powerup-${Date.now()}-${Math.random()}`,
      type,
      x: Math.random() * (gameArea.clientWidth - 50),
      y: -30,
      speed: 1,
    }
  }, [])

  const handleWordType = useCallback(
    (word: Word) => {
      const points = word.difficulty * 10 * (gameState.combo > 0 ? Math.floor(gameState.combo / 5) + 1 : 1)
      const bonusPoints = activePowerUps.includes("double_points") ? points : 0

      setGameState((prev) => {
        const newState = {
          ...prev,
          score: prev.score + points + bonusPoints,
          combo: prev.combo + 1,
          words: prev.words.filter((w) => w.id !== word.id),
        }

        // Sync with database
        syncGameState(newState)
        return newState
      })

      setCorrectWords((prev) => prev + 1)
      setCurrentInput("")
    },
    [gameState.combo, activePowerUps, syncGameState],
  )

  const handleMissedWord = useCallback(
    (word: Word) => {
      if (activePowerUps.includes("shield")) {
        setActivePowerUps((prev) => prev.filter((p) => p !== "shield"))
        return
      }

      setGameState((prev) => {
        const newLives = prev.lives - 1
        const newState = {
          ...prev,
          lives: newLives,
          combo: 0,
          words: prev.words.filter((w) => w.id !== word.id),
        }

        if (newLives <= 0) {
          newState.gameEnded = true
          onGameEnd(newState.score, newState.wpm, newState.accuracy)
        }

        syncGameState(newState)
        return newState
      })
    },
    [activePowerUps, onGameEnd, syncGameState],
  )

  const handlePowerUpCollect = useCallback((powerUp: PowerUp) => {
    setActivePowerUps((prev) => [...prev, powerUp.type])
    setGameState((prev) => ({
      ...prev,
      powerUps: prev.powerUps.filter((p) => p.id !== powerUp.id),
    }))

    // Power-up duration
    setTimeout(() => {
      setActivePowerUps((prev) => prev.filter((p) => p !== powerUp.type))
    }, 10000)
  }, [])

  const calculateStats = useCallback(() => {
    const timeElapsed = (Date.now() - startTimeRef.current) / 1000 / 60 // minutes
    const wpm = timeElapsed > 0 ? Math.round(correctWords / timeElapsed) : 0
    const accuracy = typedWords > 0 ? Math.round((correctWords / typedWords) * 100) : 100

    setGameState((prev) => {
      const newState = { ...prev, wpm, accuracy }
      onScoreUpdate(newState.score, wpm, accuracy)
      return newState
    })
  }, [correctWords, typedWords, onScoreUpdate])

  const gameLoop = useCallback(() => {
    if (gameState.isPaused || gameState.gameEnded) return

    setGameState((prev) => {
      const newWords = prev.words
        .map((word) => ({
          ...word,
          y: word.y + word.speed,
        }))
        .filter((word) => {
          if (word.y > (gameAreaRef.current?.clientHeight || 600)) {
            handleMissedWord(word)
            return false
          }
          return true
        })

      const newPowerUps = prev.powerUps
        .map((powerUp) => ({
          ...powerUp,
          y: powerUp.y + powerUp.speed,
        }))
        .filter((powerUp) => powerUp.y <= (gameAreaRef.current?.clientHeight || 600))

      return { ...prev, words: newWords, powerUps: newPowerUps }
    })

    calculateStats()
  }, [gameState.isPaused, gameState.gameEnded, handleMissedWord, calculateStats])

  const startGame = useCallback(() => {
    startTimeRef.current = Date.now()
    setGameState((prev) => ({ ...prev, gameStarted: true, isPaused: false }))

    // Game loop
    gameLoopRef.current = setInterval(gameLoop, 50)

    // Word spawning
    wordSpawnRef.current = setInterval(() => {
      if (gameState.words.length < settings.maxWords && !gameState.isPaused) {
        setGameState((prev) => ({
          ...prev,
          words: [...prev.words, generateWord()],
        }))
      }
    }, settings.spawnRate)

    // Power-up spawning
    powerUpSpawnRef.current = setInterval(() => {
      if (Math.random() < 0.3 && !gameState.isPaused) {
        setGameState((prev) => ({
          ...prev,
          powerUps: [...prev.powerUps, generatePowerUp()],
        }))
      }
    }, 15000)

    // Game timer
    gameTimerRef.current = setInterval(() => {
      setGameState((prev) => {
        const newTime = prev.timeRemaining - 1
        if (newTime <= 0) {
          onGameEnd(prev.score, prev.wpm, prev.accuracy)
          return { ...prev, timeRemaining: 0, gameEnded: true }
        }
        return { ...prev, timeRemaining: newTime }
      })
    }, 1000)

    inputRef.current?.focus()
  }, [gameLoop, gameState.words.length, gameState.isPaused, settings, generateWord, generatePowerUp, onGameEnd])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setCurrentInput(value)

    // Check for word matches
    const matchedWord = gameState.words.find((word) => word.text.toLowerCase() === value.toLowerCase().trim())

    if (matchedWord) {
      handleWordType(matchedWord)
      setTypedWords((prev) => prev + 1)
    }
  }

  const handlePowerUpClick = (powerUp: PowerUp) => {
    handlePowerUpCollect(powerUp)
  }

  // Cleanup intervals
  useEffect(() => {
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current)
      if (wordSpawnRef.current) clearInterval(wordSpawnRef.current)
      if (powerUpSpawnRef.current) clearInterval(powerUpSpawnRef.current)
      if (gameTimerRef.current) clearInterval(gameTimerRef.current)
    }
  }, [])

  const togglePause = () => {
    setGameState((prev) => ({ ...prev, isPaused: !prev.isPaused }))
  }

  const resetGame = () => {
    setGameState({
      words: [],
      powerUps: [],
      score: 0,
      lives: 5,
      combo: 0,
      wpm: 0,
      accuracy: 0,
      level: 1,
      isPaused: false,
      gameStarted: false,
      gameEnded: false,
      timeRemaining: gameDuration,
    })
    setCurrentInput("")
    setTypedWords(0)
    setCorrectWords(0)
    setActivePowerUps([])
  }

  return (
    <div className="w-full h-full flex flex-col">
      {/* Game Stats */}
      <div className="flex justify-between items-center p-4 bg-slate-900/50 rounded-lg mb-4">
        <div className="flex gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-cyan-400">{gameState.score}</div>
            <div className="text-xs text-slate-400">SCORE</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">{gameState.wpm}</div>
            <div className="text-xs text-slate-400">WPM</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">{gameState.accuracy}%</div>
            <div className="text-xs text-slate-400">ACCURACY</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-400">{gameState.lives}</div>
            <div className="text-xs text-slate-400">LIVES</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-xl font-bold text-yellow-400">
              {Math.floor(gameState.timeRemaining / 60)}:{(gameState.timeRemaining % 60).toString().padStart(2, "0")}
            </div>
            <div className="text-xs text-slate-400">TIME</div>
          </div>

          {gameState.combo > 0 && (
            <Badge variant="secondary" className="bg-orange-500/20 text-orange-400">
              {gameState.combo}x COMBO
            </Badge>
          )}

          {activePowerUps.map((powerUp) => (
            <Badge key={powerUp} variant="secondary" className="bg-purple-500/20 text-purple-400">
              {powerUp.toUpperCase()}
            </Badge>
          ))}
        </div>
      </div>

      {/* Game Area */}
      <div
        ref={gameAreaRef}
        className="relative flex-1 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden"
        style={{ minHeight: "400px" }}
      >
        {/* Falling Words */}
        {gameState.words.map((word) => (
          <div
            key={word.id}
            className="absolute px-3 py-1 bg-slate-800 text-white rounded-md border border-slate-600 cursor-pointer hover:bg-slate-700 transition-colors"
            style={{
              left: word.x,
              top: word.y,
              fontSize: "14px",
              fontFamily: "monospace",
            }}
          >
            {word.text}
          </div>
        ))}

        {/* Power-ups */}
        {gameState.powerUps.map((powerUp) => (
          <div
            key={powerUp.id}
            className="absolute w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center cursor-pointer hover:bg-purple-400 transition-colors animate-pulse"
            style={{
              left: powerUp.x,
              top: powerUp.y,
            }}
            onClick={() => handlePowerUpClick(powerUp)}
          >
            <span className="text-xs text-white font-bold">{powerUp.type[0].toUpperCase()}</span>
          </div>
        ))}

        {/* Game Over Overlay */}
        {gameState.gameEnded && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
            <Card className="p-8 text-center bg-slate-900 border-slate-700">
              <h2 className="text-3xl font-bold text-white mb-4">Game Over!</h2>
              <div className="space-y-2 mb-6">
                <p className="text-xl text-cyan-400">Final Score: {gameState.score}</p>
                <p className="text-lg text-green-400">WPM: {gameState.wpm}</p>
                <p className="text-lg text-blue-400">Accuracy: {gameState.accuracy}%</p>
              </div>
              <Button onClick={resetGame} className="bg-cyan-600 hover:bg-cyan-700">
                <RotateCcw className="w-4 h-4 mr-2" />
                Play Again
              </Button>
            </Card>
          </div>
        )}

        {/* Start Game Overlay */}
        {!gameState.gameStarted && !gameState.gameEnded && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
            <Card className="p-8 text-center bg-slate-900 border-slate-700">
              <h2 className="text-3xl font-bold text-white mb-4">Ready to Play?</h2>
              <p className="text-slate-400 mb-6">
                Type the falling words to score points. Collect power-ups for special abilities!
              </p>
              <Button onClick={startGame} className="bg-cyan-600 hover:bg-cyan-700">
                <Play className="w-4 h-4 mr-2" />
                Start Game
              </Button>
            </Card>
          </div>
        )}
      </div>

      {/* Input and Controls */}
      <div className="flex gap-4 mt-4">
        <input
          ref={inputRef}
          type="text"
          value={currentInput}
          onChange={handleInputChange}
          placeholder="Type the falling words..."
          className="flex-1 px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
          disabled={!gameState.gameStarted || gameState.gameEnded}
        />

        <Button
          onClick={togglePause}
          variant="outline"
          disabled={!gameState.gameStarted || gameState.gameEnded}
          className="border-slate-600 text-slate-300 hover:bg-slate-800 bg-transparent"
        >
          {gameState.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </Button>
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <Progress value={((gameDuration - gameState.timeRemaining) / gameDuration) * 100} className="h-2" />
      </div>
    </div>
  )
}
