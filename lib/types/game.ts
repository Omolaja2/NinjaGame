export interface Profile {
  id: string
  username: string
  email: string
  display_name?: string
  high_score: number
  best_wpm: number
  best_streak: number
  total_games: number
  total_score: number
  total_words_typed: number
  created_at: string
  updated_at: string
}

export interface GameRoom {
  id: string
  name: string
  host_id: string
  category: string
  difficulty: string
  max_players: number
  current_players: number
  status: "waiting" | "playing" | "finished"
  is_tournament: boolean
  tournament_round: number
  room_code?: string
  created_at: string
  started_at?: string
  ended_at?: string
}

export interface RoomParticipant {
  id: string
  room_id: string
  user_id: string
  joined_at: string
  is_eliminated: boolean
  elimination_round?: number
}

export interface GameSession {
  id: string
  room_id: string
  user_id: string
  score: number
  level: number
  words_per_minute: number
  words_typed: number
  best_streak: number
  lives_remaining: number
  is_finished: boolean
  finished_at?: string
  created_at: string
}

export interface TournamentRound {
  id: string
  room_id: string
  round_number: number
  participants_count: number
  eliminated_count: number
  status: "waiting" | "playing" | "finished"
  started_at?: string
  ended_at?: string
  created_at: string
}

export interface RoundLeaderboard {
  id: string
  room_id: string
  round_id: string
  user_id: string
  score: number
  words_per_minute: number
  words_typed: number
  best_streak: number
  rank: number
  is_eliminated: boolean
  created_at: string
}

export type GameDifficulty = "easy" | "medium" | "hard" | "expert"
export type GameCategory = "programming" | "technology" | "gaming" | "science" | "business" | "random"
