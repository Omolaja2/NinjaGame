"use client"

import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Button } from "./button"

export function LogoutButton() {
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  return (
    <Button
      onClick={handleLogout}
      variant="outline"
      size="sm"
      className="border-red-400 text-red-400 hover:bg-red-400 hover:text-black bg-transparent transition-all duration-300 hover:scale-105"
    >
      Logout
    </Button>
  )
}
