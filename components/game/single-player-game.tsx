"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Play, Pause, RotateCcw, Zap } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { User as SupabaseUser } from "@supabase/supabase-js"

interface SinglePlayerGameProps {
  user: SupabaseUser
  profile: any
  onBack: () => void
}

// Word categories from original game
const wordCategories = {
  programming: {
    title: "Programming",
    description: "Code like a ninja",
    words: [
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
      "scope",
      "hoisting",
      "prototype",
      "constructor",
      "inheritance",
      "polymorphism",
      "encapsulation",
      "abstraction",
      "algorithm",
      "datastructure",
      "recursion",
      "iteration",
      "binary",
      "hexadecimal",
      "compiler",
      "interpreter",
      "debug",
      "syntax",
      "semantic",
      "lexical",
      "parsing",
    ],
  },
  technology: {
    title: "Technology",
    description: "Modern tech terms",
    words: [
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
      "computing",
      "cybersecurity",
      "encryption",
      "database",
      "server",
      "client",
      "protocol",
      "bandwidth",
      "latency",
      "throughput",
      "scalability",
      "microservices",
      "kubernetes",
      "docker",
      "devops",
      "automation",
      "robotics",
      "sensor",
      "internet",
      "things",
      "mobile",
      "responsive",
      "progressive",
      "application",
      "framework",
    ],
  },
  gaming: {
    title: "Gaming",
    description: "Level up your typing",
    words: [
      "player",
      "character",
      "avatar",
      "level",
      "quest",
      "mission",
      "achievement",
      "leaderboard",
      "multiplayer",
      "single",
      "campaign",
      "storyline",
      "graphics",
      "rendering",
      "texture",
      "polygon",
      "frame",
      "rate",
      "loading",
      "checkpoint",
      "save",
      "progress",
      "upgrade",
      "powerup",
      "weapon",
      "armor",
      "inventory",
      "crafting",
      "guild",
      "clan",
      "tournament",
      "esports",
      "streaming",
      "speedrun",
      "glitch",
      "patch",
      "update",
      "dlc",
      "expansion",
      "sandbox",
    ],
  },
  science: {
    title: "Science",
    description: "Discover the universe",
    words: [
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
      "reaction",
      "catalyst",
      "enzyme",
      "protein",
      "genetic",
      "evolution",
      "mutation",
      "adaptation",
      "ecosystem",
      "biodiversity",
      "photosynthesis",
      "respiration",
      "gravity",
      "momentum",
      "energy",
      "mass",
      "velocity",
      "acceleration",
      "quantum",
      "relativity",
    ],
  },
  business: {
    title: "Business",
    description: "Corporate terminology",
    words: [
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
      "innovation",
      "disruption",
      "scalability",
      "sustainability",
      "competitive",
      "advantage",
      "market",
      "share",
      "customer",
      "acquisition",
      "retention",
      "loyalty",
      "branding",
      "positioning",
      "segmentation",
      "targeting",
      "conversion",
      "engagement",
      "partnership",
      "acquisition",
    ],
  },
  random: {
    title: "Mixed Challenge",
    description: "Everything combined",
    words: [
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
      "knowledge",
      "wisdom",
      "understanding",
      "clarity",
      "focus",
      "concentration",
      "mindfulness",
      "awareness",
      "consciousness",
      "enlightenment",
      "transformation",
      "evolution",
      "progress",
      "advancement",
      "improvement",
      "enhancement",
      "refinement",
      "perfection",
      "harmony",
      "balance",
    ],
  },
}

const difficultySettings = {
  easy: { spawnRate: 2500, fallSpeed: 10, lives: 5, multiplier: 1 },
  medium: { spawnRate: 2000, fallSpeed: 8, lives: 4, multiplier: 1.2 },
  hard: { spawnRate: 1500, fallSpeed: 6, lives: 3, multiplier: 1.5 },
  expert: { spawnRate: 1000, fallSpeed: 4, lives: 2, multiplier: 2 },
}

interface FallingWord {
  id: string
  text: string
  x: number
  y: number
  element: HTMLDivElement
  startTime: number
}

export function SinglePlayerGame({ user, profile, onBack }: SinglePlayerGameProps) {
  const [gameState, setGameState] = useState<"category" | "playing" | "paused" | "gameOver">("category")
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof wordCategories>("programming")
  const [selectedDifficulty, setSelectedDifficulty] = useState<keyof typeof difficultySettings>("easy")
  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(5)
  const [wpm, setWpm] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [totalWordsTyped, setTotalWordsTyped] = useState(0)
  const [maxWPM, setMaxWPM] = useState(0)
  const [combo, setCombo] = useState(0)
  const [powerUpCooldown, setPowerUpCooldown] = useState(0)
  const [slowTimeActive, setSlowTimeActive] = useState(false)
  const [input, setInput] = useState("")
  const [fallingWords, setFallingWords] = useState<FallingWord[]>([])

  const gameAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const startTimeRef = useRef<number>(0)
  const gameLoopRef = useRef<number>()
  const spawnIntervalRef = useRef<NodeJS.Timeout>()
  const powerUpIntervalRef = useRef<NodeJS.Timeout>()
  const lastWordTimeRef = useRef<number>(0)

  const supabase = createClient()

  const spawnWords = useCallback(() => {
    if (gameState !== "playing") return

    const words = wordCategories[selectedCategory].words
    const word = words[Math.floor(Math.random() * words.length)]
    const settings = difficultySettings[selectedDifficulty]

    const wordElement = document.createElement("div")
    wordElement.className =
      "absolute px-4 py-2 bg-gradient-to-r from-cyan-400/20 to-purple-500/20 border border-cyan-400 rounded-full font-bold text-lg backdrop-blur-md transition-all duration-300 cursor-pointer text-white shadow-lg"
    wordElement.textContent = word
    wordElement.style.left = Math.random() * (window.innerWidth - 200) + "px"
    wordElement.style.top = "-100px"

    const fallSpeed = slowTimeActive ? settings.fallSpeed * 2 : settings.fallSpeed
    wordElement.style.animation = `fall ${fallSpeed}s linear forwards`

    if (gameAreaRef.current) {
      gameAreaRef.current.appendChild(wordElement)
    }

    const newWord: FallingWord = {
      id: Math.random().toString(36),
      text: word,
      x: Number.parseInt(wordElement.style.left),
      y: -100,
      element: wordElement,
      startTime: Date.now(),
    }

    setFallingWords((prev) => [...prev, newWord])

    const spawnRate = Math.max(500, settings.spawnRate / level)
    spawnIntervalRef.current = setTimeout(() => spawnWords(), spawnRate)
  }, [gameState, selectedCategory, selectedDifficulty, level, slowTimeActive])

  const gameLoop = useCallback(() => {
    if (gameState !== "playing") return

    setFallingWords((prev) => {
      return prev.filter((wordObj) => {
        const rect = wordObj.element.getBoundingClientRect()
        if (rect.top > window.innerHeight) {
          wordObj.element.remove()
          // Lose life
          setLives((prevLives) => {
            const newLives = prevLives - 1
            if (newLives <= 0) {
              setTimeout(() => setGameState("gameOver"), 100)
            }
            return newLives
          })
          setStreak(0)
          setCombo(0)
          return false
        }
        return true
      })
    })

    // Calculate WPM
    const timeElapsed = (Date.now() - startTimeRef.current) / 60000
    if (timeElapsed > 0) {
      const currentWPM = Math.round(totalWordsTyped / timeElapsed)
      setWpm(currentWPM)
      if (currentWPM > maxWPM) {
        setMaxWPM(currentWPM)
      }
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop)
  }, [gameState, totalWordsTyped, maxWPM])

  const powerUpLoop = useCallback(() => {
    if (gameState !== "playing") return

    setPowerUpCooldown((prev) => Math.max(0, prev - 1))

    powerUpIntervalRef.current = setTimeout(powerUpLoop, 1000)
  }, [gameState])

  const startGame = useCallback(() => {
    // Clean up any existing words
    fallingWords.forEach((word) => word.element.remove())

    setGameState("playing")
    setScore(0)
    setLevel(1)
    setTotalWordsTyped(0)
    setMaxWPM(0)
    setCombo(0)
    setStreak(0)
    setBestStreak(0)
    setPowerUpCooldown(0)
    setSlowTimeActive(false)
    setInput("")
    setFallingWords([])

    const settings = difficultySettings[selectedDifficulty]
    setLives(settings.lives)

    startTimeRef.current = Date.now()

    if (inputRef.current) {
      inputRef.current.focus()
    }

    // Start game loops after a short delay
    setTimeout(() => {
      spawnWords()
      gameLoop()
      powerUpLoop()
    }, 500)
  }, [selectedDifficulty, spawnWords, gameLoop, powerUpLoop, fallingWords])

  const handleInputChange = (value: string) => {
    setInput(value)

    // Highlight matching words
    fallingWords.forEach((wordObj) => {
      if (wordObj.text.toLowerCase().startsWith(value.toLowerCase()) && value !== "") {
        wordObj.element.className =
          "absolute px-4 py-2 bg-gradient-to-r from-yellow-400/30 to-orange-400/30 border-2 border-yellow-400 rounded-full font-bold text-lg backdrop-blur-md transition-all duration-300 cursor-pointer text-white shadow-lg scale-110"
      } else {
        wordObj.element.className =
          "absolute px-4 py-2 bg-gradient-to-r from-cyan-400/20 to-purple-500/20 border border-cyan-400 rounded-full font-bold text-lg backdrop-blur-md transition-all duration-300 cursor-pointer text-white shadow-lg"
      }
    })
  }

  const checkWord = () => {
    const typedWord = input.trim().toLowerCase()

    const matchingWord = fallingWords.find((wordObj) => wordObj.text.toLowerCase() === typedWord)

    if (matchingWord) {
      // Destroy word with animation
      matchingWord.element.className =
        "absolute px-4 py-2 bg-gradient-to-r from-green-400/50 to-emerald-400/50 border-2 border-green-400 rounded-full font-bold text-lg backdrop-blur-md transition-all duration-300 cursor-pointer text-white shadow-lg animate-ping"

      setTimeout(() => {
        matchingWord.element.remove()
      }, 500)

      setFallingWords((prev) => prev.filter((w) => w.id !== matchingWord.id))
      setInput("")

      // Update score and stats
      updateScore()
      setTotalWordsTyped((prev) => prev + 1)
      setStreak((prev) => {
        const newStreak = prev + 1
        if (newStreak > bestStreak) {
          setBestStreak(newStreak)
        }
        return newStreak
      })

      checkCombo()
    } else if (typedWord !== "") {
      setCombo(0)
      setStreak(0)
    }
  }

  const updateScore = () => {
    const basePoints = 10
    const comboBonus = Math.max(0, combo - 1) * 5
    const levelBonus = level * 2
    const streakBonus = Math.floor(streak / 5) * 10
    const difficultyMultiplier = difficultySettings[selectedDifficulty].multiplier

    const points = Math.floor((basePoints + comboBonus + levelBonus + streakBonus) * difficultyMultiplier)

    setScore((prev) => {
      const newScore = prev + points
      // Level up every 300 points
      const newLevel = Math.floor(newScore / 300) + 1
      if (newLevel > level) {
        setLevel(newLevel)
      }
      return newScore
    })
  }

  const checkCombo = () => {
    const currentTime = Date.now()
    if (currentTime - lastWordTimeRef.current < 1500) {
      setCombo((prev) => {
        const newCombo = prev + 1
        if (newCombo >= 3) {
          showComboEffect(newCombo)
        }
        return newCombo
      })
    } else {
      setCombo(1)
    }
    lastWordTimeRef.current = currentTime
  }

  const showComboEffect = (comboCount: number) => {
    const comboDiv = document.createElement("div")
    comboDiv.className =
      "fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-6xl font-black text-yellow-400 z-50 animate-bounce pointer-events-none"
    comboDiv.textContent = `${comboCount}x COMBO!`
    comboDiv.style.textShadow = "0 0 20px rgba(255, 255, 0, 0.8)"
    document.body.appendChild(comboDiv)

    setTimeout(() => {
      comboDiv.remove()
    }, 1000)
  }

  const activatePowerUp = () => {
    if (powerUpCooldown > 0 || gameState !== "playing") return

    setSlowTimeActive(true)
    setPowerUpCooldown(30) // 30 seconds cooldown

    // Show power-up effect
    const powerUpDiv = document.createElement("div")
    powerUpDiv.className =
      "fixed top-20 right-20 bg-gradient-to-r from-orange-400/20 to-red-400/20 border-2 border-orange-400 rounded-lg p-4 font-bold animate-pulse z-50 text-white"
    powerUpDiv.textContent = "⚡ TIME SLOWED ⚡"
    document.body.appendChild(powerUpDiv)

    // Slow down all current words
    fallingWords.forEach((wordObj) => {
      const settings = difficultySettings[selectedDifficulty]
      wordObj.element.style.animation = `fall ${settings.fallSpeed * 2}s linear forwards`
    })

    setTimeout(() => {
      setSlowTimeActive(false)
      powerUpDiv.remove()
      // Speed up words back to normal
      fallingWords.forEach((wordObj) => {
        const settings = difficultySettings[selectedDifficulty]
        wordObj.element.style.animation = `fall ${settings.fallSpeed}s linear forwards`
      })
    }, 5000)
  }

  const saveGameData = async () => {
    try {
      await supabase.from("game_sessions").insert({
        user_id: user.id,
        game_type: "single_player",
        category: selectedCategory,
        difficulty: selectedDifficulty,
        score,
        level,
        words_typed: totalWordsTyped,
        max_wpm: maxWPM,
        best_streak: bestStreak,
        duration: Math.floor((Date.now() - startTimeRef.current) / 1000),
      })

      // Update user stats
      const { data: currentStats } = await supabase
        .from("profiles")
        .select("games_played, total_score, best_wpm, best_streak")
        .eq("id", user.id)
        .single()

      if (currentStats) {
        await supabase
          .from("profiles")
          .update({
            games_played: (currentStats.games_played || 0) + 1,
            total_score: (currentStats.total_score || 0) + score,
            best_wpm: Math.max(currentStats.best_wpm || 0, maxWPM),
            best_streak: Math.max(currentStats.best_streak || 0, bestStreak),
          })
          .eq("id", user.id)
      }
    } catch (error) {
      console.error("Error saving game data:", error)
    }
  }

  const pauseGame = () => {
    if (gameState !== "playing") return

    setGameState("paused")

    // Pause all word animations
    fallingWords.forEach((wordObj) => {
      wordObj.element.style.animationPlayState = "paused"
    })

    // Clear intervals
    if (spawnIntervalRef.current) {
      clearTimeout(spawnIntervalRef.current)
    }
    if (gameLoopRef.current) {
      cancelAnimationFrame(gameLoopRef.current)
    }
  }

  const resumeGame = () => {
    setGameState("playing")

    // Resume all word animations
    fallingWords.forEach((wordObj) => {
      wordObj.element.style.animationPlayState = "running"
    })

    if (inputRef.current) {
      inputRef.current.focus()
    }

    // Restart game loop and spawning
    gameLoop()
    spawnWords()
  }

  useEffect(() => {
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
      if (spawnIntervalRef.current) {
        clearTimeout(spawnIntervalRef.current)
      }
      if (powerUpIntervalRef.current) {
        clearTimeout(powerUpIntervalRef.current)
      }
      // Clean up any remaining word elements
      const gameArea = gameAreaRef.current
      if (gameArea) {
        const words = gameArea.querySelectorAll("div")
        words.forEach((word) => word.remove())
      }
    }
  }, [])

  useEffect(() => {
    if (gameState === "gameOver") {
      saveGameData()
      // Clean up intervals
      if (spawnIntervalRef.current) {
        clearTimeout(spawnIntervalRef.current)
      }
      if (powerUpIntervalRef.current) {
        clearTimeout(powerUpIntervalRef.current)
      }
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameState])

  useEffect(() => {
    const style = document.createElement("style")
    style.textContent = `
      @keyframes fall {
        from { transform: translateY(-100px); }
        to { transform: translateY(calc(100vh + 100px)); }
      }
    `
    document.head.appendChild(style)

    return () => {
      document.head.removeChild(style)
    }
  }, [])

  if (gameState === "category") {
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

        <div className="relative z-10 p-6">
          <div className="flex items-center gap-4 mb-8">
            <Button
              variant="outline"
              onClick={onBack}
              className="border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black bg-transparent"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 bg-clip-text text-transparent">
              SINGLE PLAYER MODE
            </h1>
          </div>

          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-bold text-white mb-4">Choose Your Battle</h2>
              <p className="text-gray-300">Select word category and difficulty</p>
            </div>

            {/* Category Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {Object.entries(wordCategories).map(([key, category]) => (
                <Card
                  key={key}
                  className={`cursor-pointer transition-all duration-300 hover:scale-105 ${
                    selectedCategory === key
                      ? "bg-gradient-to-br from-cyan-400/20 to-purple-500/20 border-2 border-cyan-400"
                      : "bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-gray-600 hover:border-cyan-400/50"
                  }`}
                  onClick={() => setSelectedCategory(key as keyof typeof wordCategories)}
                >
                  <CardHeader>
                    <CardTitle className="text-cyan-400">{category.title}</CardTitle>
                    <CardDescription className="text-gray-300">{category.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-400">{category.words.length} words</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Difficulty Selection */}
            <div className="flex justify-center gap-4 mb-8">
              {Object.entries(difficultySettings).map(([key, settings]) => (
                <Button
                  key={key}
                  variant={selectedDifficulty === key ? "default" : "outline"}
                  onClick={() => setSelectedDifficulty(key as keyof typeof difficultySettings)}
                  className={
                    selectedDifficulty === key
                      ? "bg-gradient-to-r from-cyan-400 to-purple-500 text-black font-bold"
                      : "border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black"
                  }
                >
                  {key.toUpperCase()}
                </Button>
              ))}
            </div>

            {/* Start Game Button */}
            <div className="text-center">
              <Button
                onClick={startGame}
                size="lg"
                className="bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 text-black font-bold text-xl px-12 py-6 hover:scale-105 transition-transform"
              >
                <Play className="w-6 h-6 mr-2" />
                START BATTLE
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (gameState === "gameOver") {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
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

        <div className="relative z-10 text-center">
          <h1 className="text-6xl font-black bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent mb-8">
            GAME OVER
          </h1>

          <Card className="bg-gradient-to-br from-cyan-400/10 to-purple-500/10 border border-cyan-400/50 p-8 mb-8 min-w-96">
            <CardHeader>
              <CardTitle className="text-2xl text-cyan-400">Final Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-lg">
                <div>
                  <p className="text-gray-400">Final Score</p>
                  <p className="text-2xl font-bold text-yellow-400">{score}</p>
                </div>
                <div>
                  <p className="text-gray-400">Level Reached</p>
                  <p className="text-2xl font-bold text-purple-400">{level}</p>
                </div>
                <div>
                  <p className="text-gray-400">Max WPM</p>
                  <p className="text-2xl font-bold text-green-400">{maxWPM}</p>
                </div>
                <div>
                  <p className="text-gray-400">Words Typed</p>
                  <p className="text-2xl font-bold text-blue-400">{totalWordsTyped}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-400">Best Streak</p>
                  <p className="text-2xl font-bold text-orange-400">{bestStreak}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4 justify-center">
            <Button
              onClick={startGame}
              className="bg-gradient-to-r from-cyan-400 to-purple-500 text-black font-bold hover:scale-105 transition-transform"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              PLAY AGAIN
            </Button>
            <Button
              onClick={() => setGameState("category")}
              variant="outline"
              className="border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black"
            >
              CHANGE CATEGORY
            </Button>
            <Button
              onClick={onBack}
              variant="outline"
              className="border-gray-400 text-gray-400 hover:bg-gray-400 hover:text-black bg-transparent"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              MAIN MENU
            </Button>
          </div>
        </div>
      </div>
    )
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

      {/* Game Header */}
      <div className="relative z-10 p-4 flex justify-between items-center bg-black/30 backdrop-blur-md border-b-2 border-cyan-400">
        <h1 className="text-2xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-yellow-400 bg-clip-text text-transparent">
          TYPING NINJA
        </h1>
        <div className="flex items-center gap-6 text-sm font-bold">
          <div className="text-center">
            <div className="text-gray-400">SCORE</div>
            <div className="text-xl text-cyan-400">{score}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-400">LEVEL</div>
            <div className="text-xl text-cyan-400">{level}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-400">WPM</div>
            <div className="text-xl text-cyan-400">{wpm}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-400">STREAK</div>
            <div className="text-xl text-cyan-400">{streak}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-400">LIVES</div>
            <div className="flex gap-1">
              {Array.from({ length: lives }).map((_, i) => (
                <div key={i} className="w-4 h-4 bg-red-500 rounded-full animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Game Area */}
      <div
        ref={gameAreaRef}
        className="relative z-10 h-[calc(100vh-160px)] overflow-hidden bg-black/10"
        onClick={() => inputRef.current?.focus()}
      />

      {/* Input Area */}
      <div className="relative z-10 p-6 bg-black/50 backdrop-blur-md border-t-2 border-cyan-400 flex justify-center gap-4 items-center">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && checkWord()}
          className="flex-1 max-w-lg px-6 py-4 text-xl font-bold bg-black/70 border-2 border-cyan-400 rounded-full text-white text-center outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/50 transition-all"
          placeholder="Type the falling words..."
          autoComplete="off"
          disabled={gameState !== "playing"}
        />
        <Button
          onClick={activatePowerUp}
          disabled={powerUpCooldown > 0 || gameState !== "playing"}
          className="bg-gradient-to-r from-orange-400 to-red-500 text-black font-bold hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Zap className="w-4 h-4 mr-2" />
          {powerUpCooldown > 0 ? `COOLDOWN (${powerUpCooldown})` : "SLOW TIME"}
        </Button>
        <Button
          onClick={gameState === "paused" ? resumeGame : pauseGame}
          variant="outline"
          className="border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black bg-transparent"
        >
          <Pause className="w-4 h-4 mr-2" />
          {gameState === "paused" ? "RESUME" : "PAUSE"}
        </Button>
      </div>

      {/* Pause Overlay */}
      {gameState === "paused" && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50">
          <div className="text-center">
            <h2 className="text-5xl font-black text-cyan-400 mb-8">PAUSED</h2>
            <p className="text-xl text-gray-300 mb-8">Take a breather, ninja</p>
            <div className="flex gap-4 justify-center">
              <Button
                onClick={resumeGame}
                className="bg-gradient-to-r from-cyan-400 to-purple-500 text-black font-bold hover:scale-105 transition-transform"
              >
                <Play className="w-4 h-4 mr-2" />
                RESUME
              </Button>
              <Button
                onClick={() => {
                  setGameState("category")
                  // Clean up game state
                  fallingWords.forEach((word) => word.element.remove())
                  setFallingWords([])
                  if (spawnIntervalRef.current) clearTimeout(spawnIntervalRef.current)
                  if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
                  if (powerUpIntervalRef.current) clearTimeout(powerUpIntervalRef.current)
                }}
                variant="outline"
                className="border-red-400 text-red-400 hover:bg-red-400 hover:text-black"
              >
                QUIT GAME
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
