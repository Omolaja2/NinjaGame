import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect("/game")
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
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

      <div className="text-center relative z-10 max-w-4xl">
        <h1 className="text-6xl md:text-8xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-4">
          TYPING NINJA
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground mb-2">Multiplayer Pro Edition</p>
        <p className="text-lg text-muted-foreground mb-8">Battle up to 15 players in real-time typing tournaments</p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-primary to-secondary text-black font-bold hover:scale-105 transition-transform"
          >
            <Link href="/auth/signup">START YOUR JOURNEY</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-primary text-primary hover:bg-primary hover:text-black bg-transparent"
          >
            <Link href="/auth/login">LOGIN</Link>
          </Button>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="bg-muted/10 p-6 rounded-lg border border-primary/20">
            <h3 className="text-xl font-bold text-primary mb-2">Multiplayer Battles</h3>
            <p className="text-muted-foreground">Compete against up to 15 players in real-time typing challenges</p>
          </div>
          <div className="bg-muted/10 p-6 rounded-lg border border-secondary/20">
            <h3 className="text-xl font-bold text-secondary mb-2">Tournament Mode</h3>
            <p className="text-muted-foreground">Elimination rounds where only the fastest typists survive</p>
          </div>
          <div className="bg-muted/10 p-6 rounded-lg border border-accent/20">
            <h3 className="text-xl font-bold text-accent mb-2">Live Leaderboards</h3>
            <p className="text-muted-foreground">Track your progress and compete for the top spot</p>
          </div>
        </div>
      </div>
    </div>
  )
}
