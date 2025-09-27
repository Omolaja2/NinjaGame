"use client"

import { useConnectionStatus } from "@/hooks/use-connection-status"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Wifi, WifiOff, RefreshCw, AlertTriangle } from "lucide-react"

interface ConnectionStatusProps {
  showDetails?: boolean
  onReconnect?: () => void
}

export default function ConnectionStatus({ showDetails = false, onReconnect }: ConnectionStatusProps) {
  const { isOnline, isConnected, latency, reconnecting, lastSeen, reconnect } = useConnectionStatus()

  const getStatusColor = () => {
    if (!isOnline) return "bg-red-500"
    if (!isConnected) return "bg-orange-500"
    if (latency > 1000) return "bg-yellow-500"
    return "bg-green-500"
  }

  const getStatusText = () => {
    if (!isOnline) return "Offline"
    if (!isConnected) return "Disconnected"
    if (reconnecting) return "Reconnecting..."
    if (latency > 1000) return "Slow Connection"
    return "Connected"
  }

  const getStatusIcon = () => {
    if (!isOnline || !isConnected) return <WifiOff className="w-4 h-4" />
    if (reconnecting) return <RefreshCw className="w-4 h-4 animate-spin" />
    if (latency > 1000) return <AlertTriangle className="w-4 h-4" />
    return <Wifi className="w-4 h-4" />
  }

  const handleReconnect = async () => {
    await reconnect()
    onReconnect?.()
  }

  if (!showDetails) {
    return (
      <Badge variant="secondary" className={`${getStatusColor()} text-white border-0`}>
        {getStatusIcon()}
        <span className="ml-1">{getStatusText()}</span>
      </Badge>
    )
  }

  return (
    <Card className="p-4 bg-slate-900 border-slate-700">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span className="font-medium text-white">{getStatusText()}</span>
        </div>

        {(!isConnected || latency > 1000) && (
          <Button
            onClick={handleReconnect}
            size="sm"
            variant="outline"
            disabled={reconnecting}
            className="border-slate-600 text-slate-300 hover:bg-slate-800 bg-transparent"
          >
            {reconnecting ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Reconnect"}
          </Button>
        )}
      </div>

      <div className="space-y-2 text-sm text-slate-400">
        <div className="flex justify-between">
          <span>Network Status:</span>
          <span className={isOnline ? "text-green-400" : "text-red-400"}>{isOnline ? "Online" : "Offline"}</span>
        </div>

        <div className="flex justify-between">
          <span>Server Connection:</span>
          <span className={isConnected ? "text-green-400" : "text-red-400"}>
            {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>

        {isConnected && (
          <div className="flex justify-between">
            <span>Latency:</span>
            <span className={latency > 1000 ? "text-yellow-400" : "text-green-400"}>{latency}ms</span>
          </div>
        )}

        {lastSeen && (
          <div className="flex justify-between">
            <span>Last Seen:</span>
            <span>{lastSeen.toLocaleTimeString()}</span>
          </div>
        )}
      </div>
    </Card>
  )
}
