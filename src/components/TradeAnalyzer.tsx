import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { 
  ArrowsLeftRight, 
  TrendUp, 
  TrendDown, 
  Minus, 
  CheckCircle, 
  XCircle, 
  Warning,
  Target,
  ChartLine,
  Users,
  Scales
} from '@phosphor-icons/react'
import type { ProcessedTeamData } from '@/services/espnApi'
import { 
  analyzeLeagueTrades, 
  type TradeAnalysis, 
  type TradeSuggestion, 
  type TradeNeed,
  type PlayerData
} from '@/services/tradeAnalyzer'

interface TradeAnalyzerProps {
  teams: ProcessedTeamData[]
}

export function TradeAnalyzer({ teams }: TradeAnalyzerProps) {
  const [selectedTeam, setSelectedTeam] = useState<string>('')
  const [tradeAnalysis] = useState<TradeAnalysis>(() => analyzeLeagueTrades(teams))

  const TrendIcon = ({ trend }: { trend: string }) => {
    switch (trend) {
      case 'up': return <TrendUp size={14} className="text-green-600" />
      case 'down': return <TrendDown size={14} className="text-red-600" />
      default: return <Minus size={14} className="text-gray-400" />
    }
  }

  const PriorityBadge = ({ priority }: { priority: string }) => {
    const colors = {
      high: 'bg-red-100 text-red-800 border-red-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      low: 'bg-green-100 text-green-800 border-green-200'
    }
    
    return (
      <Badge variant="outline" className={colors[priority as keyof typeof colors]}>
        {priority.toUpperCase()}
      </Badge>
    )
  }

  const RecommendationIcon = ({ recommendation }: { recommendation: string }) => {
    switch (recommendation) {
      case 'accept': return <CheckCircle size={16} className="text-green-600" />
      case 'decline': return <XCircle size={16} className="text-red-600" />
      default: return <Warning size={16} className="text-yellow-600" />
    }
  }

  const SupplyDemandBadge = ({ level, type }: { level: string; type: 'supply' | 'demand' }) => {
    const supplyColors = {
      abundant: 'bg-green-100 text-green-800',
      average: 'bg-yellow-100 text-yellow-800',
      scarce: 'bg-red-100 text-red-800'
    }
    
    const demandColors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800'
    }
    
    const colors = type === 'supply' ? supplyColors : demandColors
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${colors[level as keyof typeof colors]}`}>
        {level}
      </span>
    )
  }

  const selectedTeamNeeds = selectedTeam ? tradeAnalysis.teamNeeds[selectedTeam] || [] : []
  const teamSuggestions = selectedTeam 
    ? tradeAnalysis.tradeSuggestions.filter(s => 
        s.fromTeam === teams.find(t => t.id === selectedTeam)?.name || 
        s.toTeam === teams.find(t => t.id === selectedTeam)?.name
      )
    : tradeAnalysis.tradeSuggestions

  return (
    <div className="space-y-6">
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
          <div className="flex items-center gap-3 mb-6">
            <Target size={16} className="text-muted-foreground" />
            <span className="text-sm font-medium">Focus on team:</span>
            <Select value={selectedTeam} onValueChange={setSelectedTeam}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="All teams" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All teams</SelectItem>
                {teams.map(team => (
                  <SelectItem key={team.id} value={team.id}>
                    {team.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Tabs defaultValue="suggestions" className="space-y-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="suggestions">Trade Suggestions</TabsTrigger>
              <TabsTrigger value="needs">Team Needs</TabsTrigger>
              <TabsTrigger value="market">Market Analysis</TabsTrigger>
              <TabsTrigger value="calculator">Trade Calculator</TabsTrigger>
            </TabsList>

            <TabsContent value="suggestions" className="space-y-4">
              <div className="space-y-4">
                {teamSuggestions.length === 0 ? (
                  <Card>
                    <CardContent className="py-8 text-center">
                      <Users size={48} className="mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">
                        {selectedTeam 
                          ? "No optimal trade suggestions found for this team"
                          : "No trade suggestions available"
                        }
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  teamSuggestions.map(suggestion => (
                    <Card key={suggestion.id} className="border-l-4 border-l-blue-500">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">
                            {suggestion.fromTeam} ↔ {suggestion.toTeam}
                          </CardTitle>
                          <div className="flex items-center gap-2">
                            <RecommendationIcon recommendation={suggestion.recommendation} />
                            <Badge variant={suggestion.recommendation === 'accept' ? 'default' : 
                                           suggestion.recommendation === 'consider' ? 'secondary' : 'destructive'}>
                              {suggestion.recommendation}
                            </Badge>
                          </div>
                        </div>
                        <CardDescription>{suggestion.reasoning}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <h4 className="font-medium text-sm text-muted-foreground">
                              {suggestion.fromTeam} Gives
                            </h4>
                            {suggestion.fromTeamPlayers.map(player => (
                              <div key={player.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border">
                                <div>
                                  <div className="font-medium">{player.name}</div>
                                  <div className="text-sm text-muted-foreground">{player.position}</div>
                                </div>
                                <div className="text-right">
                                  <div className="font-mono text-sm">{player.averagePoints.toFixed(1)} avg</div>
                                  <TrendIcon trend={player.trend} />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-3">
                            <h4 className="font-medium text-sm text-muted-foreground">
                              {suggestion.toTeam} Gives
                            </h4>
                            {suggestion.toTeamPlayers.map(player => (
                              <div key={player.id} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border">
                                <div>
                                  <div className="font-medium">{player.name}</div>
                                  <div className="text-sm text-muted-foreground">{player.position}</div>
                                </div>
                                <div className="text-right">
                                  <div className="font-mono text-sm">{player.averagePoints.toFixed(1)} avg</div>
                                  <TrendIcon trend={player.trend} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-4 border-t space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Trade Fairness</span>
                            <div className="flex items-center gap-2">
                              <Progress value={suggestion.fairnessScore} className="w-24" />
                              <span className="text-sm font-mono">{suggestion.fairnessScore.toFixed(0)}%</span>
                            </div>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4 text-xs">
                            <div>
                              <p className="font-medium text-muted-foreground mb-1">Benefits {suggestion.fromTeam}:</p>
                              <ul className="space-y-1">
                                {suggestion.benefitsFromTeam.map((benefit, i) => (
                                  <li key={i} className="text-green-700">✓ {benefit}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <p className="font-medium text-muted-foreground mb-1">Benefits {suggestion.toTeam}:</p>
                              <ul className="space-y-1">
                                {suggestion.benefitsToTeam.map((benefit, i) => (
                                  <li key={i} className="text-green-700">✓ {benefit}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="needs" className="space-y-4">
              {selectedTeam ? (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {teams.find(t => t.id === selectedTeam)?.name} - Trade Needs
                    </CardTitle>
                    <CardDescription>
                      Prioritized list of positions that need attention
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {selectedTeamNeeds.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        This team appears to be well-balanced with no major needs
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {selectedTeamNeeds.map((need, index) => (
                          <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{need.position}</span>
                                <PriorityBadge priority={need.priority} />
                              </div>
                              <p className="text-sm text-muted-foreground">{need.description}</p>
                              {need.currentBest && (
                                <p className="text-xs text-muted-foreground">
                                  Current best: {need.currentBest.name} ({need.currentBest.averagePoints.toFixed(1)} avg)
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <Badge variant="outline">{need.targetLevel}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {teams.map(team => {
                    const teamNeeds = tradeAnalysis.teamNeeds[team.id] || []
                    return (
                      <Card key={team.id}>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg">{team.name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {teamNeeds.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No major needs identified</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {teamNeeds.slice(0, 3).map((need, index) => (
                                <div key={index} className="flex items-center gap-1 text-sm">
                                  <PriorityBadge priority={need.priority} />
                                  <span>{need.position}</span>
                                </div>
                              ))}
                              {teamNeeds.length > 3 && (
                                <span className="text-xs text-muted-foreground">
                                  +{teamNeeds.length - 3} more
                                </span>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="market" className="space-y-4">
              <div className="grid gap-4">
                {tradeAnalysis.marketAnalysis.map(market => (
                  <Card key={market.position}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{market.position} Market</CardTitle>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Supply:</span>
                            <SupplyDemandBadge level={market.supply} type="supply" />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Demand:</span>
                            <SupplyDemandBadge level={market.demand} type="demand" />
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <h4 className="font-medium text-sm">Top Available Players</h4>
                        {market.topAvailable.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No quality players available</p>
                        ) : (
                          <div className="space-y-2">
                            {market.topAvailable.map(player => (
                              <div key={player.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                                <span className="font-medium">{player.name}</span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm">{player.averagePoints.toFixed(1)} avg</span>
                                  <TrendIcon trend={player.trend} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="calculator" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scales size={20} />
                    Trade Value Calculator
                  </CardTitle>
                  <CardDescription>
                    Evaluate the fairness of proposed trades
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-muted-foreground">
                    <ChartLine size={48} className="mx-auto mb-4" />
                    <p className="mb-2">Trade Calculator Coming Soon</p>
                    <p className="text-sm">
                      This feature will allow you to manually input players and evaluate trade fairness
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}