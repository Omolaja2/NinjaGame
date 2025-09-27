import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { JoinRoomPage } from "@/components/game/join-room-page"

interface JoinRoomPageProps {
  params: {
    code: string
  }
}

export default async function JoinRoom({ params }: JoinRoomPageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/auth/login?redirect=/join/${params.code}`)
  }

  // Get user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  if (!profile) {
    redirect("/auth/login")
  }

  return <JoinRoomPage code={params.code} user={user} profile={profile} />
}
