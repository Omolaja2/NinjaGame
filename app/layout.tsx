import type React from "react"
import type { Metadata } from "next"
import { Orbitron } from "next/font/google"
import "./globals.css"

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
})

export const metadata: Metadata = {
  title: "Typing Ninja - Multiplayer Pro Edition",
  description: "The ultimate multiplayer typing game with tournament mode",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${orbitron.variable} antialiased`}>
      <body className="font-orbitron">{children}</body>
    </html>
  )
}
