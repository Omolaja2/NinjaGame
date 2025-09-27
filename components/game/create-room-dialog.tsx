"use client"

import type React from "react"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/lib/types/game"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Plus, Copy, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CreateRoomDialogProps {
  profile: Profile
  onRoomCreated: () => void
}

const categories = [
  { value: "programming", label: "Programming" },
  { value: "technology", label: "Technology" },
  { value: "gaming", label: "Gaming" },
  { value: "science", label: "Science" },
  { value: "business", label: "Business" },
  { value: "random", label: "Mixed Challenge" },
]

const difficulties = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "expert", label: "Expert" },
]

const generateRoomCode = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let result = ""
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export function CreateRoomDialog({ profile, onRoomCreated }: CreateRoomDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [createdRoom, setCreatedRoom] = useState<any>(null)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    name: "",
    category: "programming",
    difficulty: "easy",
    maxPlayers: 8,
    isTournament: false,
  })

  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const roomCode = generateRoomCode()

      const { data: room, error } = await supabase
        .from("game_rooms")
        .insert({
          name: formData.name,
          host_id: profile.id,
          category: formData.category,
          difficulty: formData.difficulty,
          max_players: formData.maxPlayers,
          is_tournament: formData.isTournament,
          current_players: 1,
          room_code: roomCode,
        })
        .select()
        .single()

      if (error) throw error

      await supabase.from("room_participants").insert({
        room_id: room.id,
        user_id: profile.id,
      })

      setCreatedRoom(room)
      onRoomCreated()

      toast({
        title: "Room Created!",
        description: `Room "${formData.name}" created with code: ${roomCode}`,
      })
    } catch (error) {
      console.error("Error creating room:", error)
      toast({
        title: "Error",
        description: "Failed to create room. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const copyRoomLink = async () => {
    if (!createdRoom) return

    const roomLink = `${window.location.origin}/join/${createdRoom.room_code}`

    try {
      await navigator.clipboard.writeText(roomLink)
      setCopied(true)
      toast({
        title: "Link Copied!",
        description: "Room link copied to clipboard",
      })
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Please copy the link manually",
        variant: "destructive",
      })
    }
  }

  const resetDialog = () => {
    setOpen(false)
    setCreatedRoom(null)
    setCopied(false)
    setFormData({
      name: "",
      category: "programming",
      difficulty: "easy",
      maxPlayers: 8,
      isTournament: false,
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-to-r from-primary to-secondary text-black font-bold hover:scale-105 transition-transform">
          <Plus className="w-4 h-4 mr-2" />
          Create Room
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-muted/95 border-primary/30 backdrop-blur-lg max-w-md">
        <DialogHeader>
          <DialogTitle className="text-primary">{createdRoom ? "Room Created!" : "Create New Game Room"}</DialogTitle>
          <DialogDescription>
            {createdRoom ? "Share this room with your friends" : "Set up your multiplayer typing battle"}
          </DialogDescription>
        </DialogHeader>

        {createdRoom ? (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-cyan-400/10 to-purple-500/10 border border-cyan-400/30 rounded-lg p-4">
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold text-cyan-400 mb-2">{createdRoom.name}</h3>
                <div className="text-3xl font-black text-yellow-400 mb-2 tracking-wider">{createdRoom.room_code}</div>
                <p className="text-sm text-gray-400">Room Code</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Category:</span>
                  <span className="text-cyan-400 capitalize">{createdRoom.category}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Difficulty:</span>
                  <span className="text-purple-400 capitalize">{createdRoom.difficulty}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Max Players:</span>
                  <span className="text-yellow-400">{createdRoom.max_players}</span>
                </div>
                {createdRoom.is_tournament && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Mode:</span>
                    <span className="text-orange-400">Tournament</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm text-gray-400">Share Room Link</Label>
              <div className="flex gap-2">
                <Input
                  value={`${window.location.origin}/join/${createdRoom.room_code}`}
                  readOnly
                  className="bg-black/50 border-cyan-400/30 text-cyan-400 text-sm"
                />
                <Button
                  onClick={copyRoomLink}
                  size="sm"
                  className="bg-gradient-to-r from-cyan-400 to-purple-500 text-black font-bold hover:scale-105 transition-transform"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                onClick={resetDialog}
                variant="outline"
                className="flex-1 border-primary/30 text-primary hover:bg-primary hover:text-black bg-transparent"
              >
                Create Another
              </Button>
              <Button
                onClick={() => (window.location.href = `/game/room/${createdRoom.id}`)}
                className="flex-1 bg-gradient-to-r from-primary to-secondary text-black font-bold"
              >
                Enter Room
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="roomName">Room Name</Label>
              <Input
                id="roomName"
                placeholder="Epic Typing Battle"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="bg-input border-primary/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger className="bg-input border-primary/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Difficulty</Label>
                <Select
                  value={formData.difficulty}
                  onValueChange={(value) => setFormData({ ...formData, difficulty: value })}
                >
                  <SelectTrigger className="bg-input border-primary/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {difficulties.map((diff) => (
                      <SelectItem key={diff.value} value={diff.value}>
                        {diff.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxPlayers">Max Players: {formData.maxPlayers}</Label>
              <input
                type="range"
                id="maxPlayers"
                min="2"
                max="15"
                value={formData.maxPlayers}
                onChange={(e) => setFormData({ ...formData, maxPlayers: Number.parseInt(e.target.value) })}
                className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>2</span>
                <span>15</span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="tournament"
                checked={formData.isTournament}
                onCheckedChange={(checked) => setFormData({ ...formData, isTournament: checked })}
              />
              <Label htmlFor="tournament" className="text-sm">
                Tournament Mode (Elimination rounds)
              </Label>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="flex-1 border-primary/30 text-primary hover:bg-primary hover:text-black"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-primary to-secondary text-black font-bold"
              >
                {loading ? "Creating..." : "Create Room"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
