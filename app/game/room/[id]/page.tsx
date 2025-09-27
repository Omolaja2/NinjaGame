import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { GameRoom } from "@/components/game/game-room"

interface GameRoomPageProps {
  params: Promise<{ id: string }>
}

export default async function GameRoomPage({ params }: GameRoomPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  if (!profile) {
    redirect("/auth/login")
  }

  // Get room data
  const { data: room } = await supabase
    .from("game_rooms")
    .select(`
      *,
      profiles:host_id (username, display_name)
    `)
    .eq("id", id)
    .single()

  if (!room) {
    redirect("/game")
  }

  // Check if user is participant
  const { data: participant } = await supabase
    .from("room_participants")
    .select("*")
    .eq("room_id", id)
    .eq("user_id", user.id)
    .single()

  if (!participant) {
    redirect("/game")
  }

  return <GameRoom room={room} profile={profile} participant={participant} />
}
