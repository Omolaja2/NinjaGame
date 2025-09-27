import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

export default function SignupSuccessPage() {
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

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent mb-2">
            TYPING NINJA
          </h1>
        </div>

        <Card className="bg-muted/20 border-primary backdrop-blur-lg">
          <CardHeader>
            <CardTitle className="text-2xl text-primary">Welcome, Ninja!</CardTitle>
            <CardDescription>Check your email to activate your account</CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              We've sent you a confirmation email. Please check your inbox and click the link to activate your account.
            </p>
            <p className="text-sm text-muted-foreground">
              Once confirmed, you can{" "}
              <Link href="/auth/login" className="text-primary hover:text-secondary underline">
                login here
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
