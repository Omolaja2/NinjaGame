import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { GameModeSelector } from "@/components/game/game-mode-selector"

export default async function GamePage() {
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

  return <GameModeSelector user={user} profile={profile} />
}
