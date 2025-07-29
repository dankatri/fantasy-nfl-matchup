import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowsLeftRight, 
  Users
} from '@phosphor-icons/react'
import type { ProcessedTeamData } from '@/services/espnApi'
import { 
  analyzeLeagueTrades, 
  type TradeAnalysis
} from '@/services/tradeAnalyzer'

interface TradeAnalyzerProps {
  teams: ProcessedTeamData[]
}

export function TradeAnalyzer({ teams }: TradeAnalyzerProps) {
  const [selectedTeam, setSelectedTeam] = useState<string>('')
  const [tradeAnalysis, setTradeAnalysis] = useState<TradeAnalysis | null>(null)
  
  // Initialize trade analysis after component mounts
  React.useEffect(() => {
    if (teams && teams.length > 0) {
      try {
        const analysis = analyzeLeagueTrades(teams)
        setTradeAnalysis(analysis)
      } catch (error) {
        console.error('Error analyzing trades:', error)
        // Set empty analysis on error
        setTradeAnalysis({
          teamNeeds: {},
          tradeSuggestions: [],
          marketAnalysis: []
        })
      }
    }
  }, [teams])

  // Show loading state while analysis is being calculated
  if (!tradeAnalysis) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowsLeftRight size={20} />
            Trade Analyzer
          </CardTitle>
          <CardDescription>
            Analyzing team needs and discovering optimal trade opportunities...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground">Analyzing rosters and generating trade suggestions...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const selectedTeamNeeds = selectedTeam && tradeAnalysis ? tradeAnalysis.teamNeeds[selectedTeam] || [] : []
  const teamSuggestions = selectedTeam && tradeAnalysis 
    ? tradeAnalysis.tradeSuggestions.filter(s => 
        s.fromTeam === teams.find(t => t.id === selectedTeam)?.name || 
        s.toTeam === teams.find(t => t.id === selectedTeam)?.name
      )
    : tradeAnalysis?.tradeSuggestions || []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowsLeftRight size={20} />
          Trade Analyzer
        </CardTitle>
        <CardDescription>
          Analyze team needs and discover optimal trade opportunities based on roster strengths and weaknesses
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-12 text-muted-foreground">
          <Users size={48} className="mx-auto mb-4" />
          <p className="mb-2">Trade Analysis Feature</p>
          <p className="text-sm">
            This feature analyzes team rosters and suggests optimal trades based on team needs and available players
          </p>
          <p className="text-xs mt-4">
            {tradeAnalysis.tradeSuggestions.length} trade suggestions available for {teams.length} teams
          </p>
        </div>
      </CardContent>
    </Card>
  )
}