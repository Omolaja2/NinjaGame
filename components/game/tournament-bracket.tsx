"use client"

import type { GameRoom, RoomParticipant, TournamentRound } from "@/lib/types/game"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Trophy, Users, Target } from "lucide-react"

interface TournamentBracketProps {
  room: GameRoom
  participants: (RoomParticipant & {
    profiles: {
      username: string
      display_name?: string
      high_score: number
      best_wpm: number
    }
  })[]
  currentRound: TournamentRound
}

export function TournamentBracket({ room, participants, currentRound }: TournamentBracketProps) {
  const activeParticipants = participants.filter((p) => !p.is_eliminated)
  const eliminatedParticipants = participants.filter((p) => p.is_eliminated)

  // Calculate elimination count for current round
  const calculateEliminationsNeeded = (playerCount: number) => {
    if (playerCount <= 2) return 0
    if (playerCount <= 4) return Math.floor(playerCount / 2)
    return Math.ceil(playerCount * 0.3) // Eliminate ~30% each round
  }

  const eliminationsThisRound = calculateEliminationsNeeded(activeParticipants.length)

  return (
    <Card className="bg-muted/20 border-yellow-500/20 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-yellow-400">
          <Trophy className="w-5 h-5" />
          Tournament Bracket
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Round Info */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-yellow-400">Round {currentRound.round_number}</span>
            <Badge
              className={
                currentRound.status === "playing"
                  ? "bg-green-500/20 text-green-400 border-green-500/30"
                  : "bg-muted/20 text-muted-foreground border-muted/30"
              }
            >
              {currentRound.status}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              <span className="text-muted-foreground">Active:</span>
              <span className="font-medium text-blue-400">{activeParticipants.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-red-400" />
              <span className="text-muted-foreground">To Eliminate:</span>
              <span className="font-medium text-red-400">{eliminationsThisRound}</span>
            </div>
          </div>
        </div>

        {/* Tournament Progress */}
        <div className="space-y-2">
          <h4 className="font-semibold text-primary text-sm">Tournament Progress</h4>
          <div className="space-y-1">
            {Array.from({ length: Math.ceil(Math.log2(participants.length)) }, (_, i) => {
              const roundNum = i + 1
              const isCurrentRound = roundNum === currentRound.round_number
              const isPastRound = roundNum < currentRound.round_number
              const isFutureRound = roundNum > currentRound.round_number

              // Calculate expected players for this round
              let expectedPlayers = participants.length
              for (let r = 1; r < roundNum; r++) {
                const toEliminate = calculateEliminationsNeeded(expectedPlayers)
                expectedPlayers -= toEliminate
              }

              return (
                <div
                  key={roundNum}
                  className={`flex items-center justify-between p-2 rounded text-sm ${
                    isCurrentRound
                      ? "bg-yellow-500/20 border border-yellow-500/30"
                      : isPastRound
                        ? "bg-green-500/10 border border-green-500/20"
                        : "bg-muted/10 border border-muted/20"
                  }`}
                >
                  <span
                    className={
                      isCurrentRound
                        ? "font-semibold text-yellow-400"
                        : isPastRound
                          ? "text-green-400"
                          : "text-muted-foreground"
                    }
                  >
                    Round {roundNum}
                    {roundNum === Math.ceil(Math.log2(participants.length)) && " (Final)"}
                  </span>
                  <span
                    className={
                      isCurrentRound
                        ? "font-medium text-yellow-400"
                        : isPastRound
                          ? "text-green-400"
                          : "text-muted-foreground"
                    }
                  >
                    {isCurrentRound
                      ? `${activeParticipants.length} players`
                      : isPastRound
                        ? "Completed"
                        : `~${Math.max(1, expectedPlayers)} players`}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Elimination Rules */}
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <h4 className="font-semibold text-red-400 mb-2">Elimination Rules</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Players with the lowest scores each round are eliminated</li>
            <li>• Tournament continues until only 1 player remains</li>
            <li>• Final round determines the ultimate winner</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
