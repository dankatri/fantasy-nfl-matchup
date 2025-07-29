import { useState } from "react"
import { useKV } from "@github/spark/hooks"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { Trophy, TrendUp, TrendDown, ChartBar, MagnifyingGlass, ArrowClockwise, Warning, Calendar, Target, Shield, UsersFour } from "@phosphor-icons/react"
import { toast } from "sonner"
import { fetchESPNLeague, processESPNData, validateLeagueId, type ProcessedLeagueData, type ProcessedTeamData } from "@/services/espnApi"
import { HeadToHeadMatrix } from "@/components/HeadToHeadMatrix"
import { TradeAnalyzer } from "@/components/TradeAnalyzer"

type SortField = 'name' | 'actualWins' | 'allPlayWins' | 'totalPoints' | 'avgPoints' | 'difference' | 'sos' | 'sosRank'

function App() {
  const [leagueId, setLeagueId] = useState("")
  const [seasonYear, setSeasonYear] = useState("2024")
  const [selectedWeek, setSelectedWeek] = useState<string>("season")
  const [loading, setLoading] = useState(false)
  const [currentLeague, setCurrentLeague] = useState<ProcessedLeagueData | null>(null)
  const [sortField, setSortField] = useState<SortField>('allPlayWins')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [savedLeagues, setSavedLeagues] = useKV<Array<{id: string, name: string, year: string}>>("saved-leagues", [])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const analyzeLeague = async () => {
    if (!leagueId.trim()) {
      toast.error("Please enter a league ID")
      return
    }

    if (!validateLeagueId(leagueId)) {
      toast.error("Please enter a valid ESPN League ID (4-12 digits)")
      return
    }

    setLoading(true)
    try {
      // Fetch real ESPN data
      const espnData = await fetchESPNLeague(leagueId.trim(), parseInt(seasonYear))
      const processedData = processESPNData(espnData)
      
      setCurrentLeague(processedData)
      setSelectedWeek("season") // Reset to season view when loading new league
      
      // Save league to quick access
      const leagueInfo = { id: leagueId.trim(), name: processedData.name, year: seasonYear }
      setSavedLeagues(current => {
        if (!current) return [leagueInfo]
        const filtered = current.filter(saved => !(saved.id === leagueInfo.id && saved.year === leagueInfo.year))
        return [leagueInfo, ...filtered].slice(0, 5) // Keep only 5 recent leagues
      })
      
      toast.success(`Analyzed ${processedData.name} successfully! Found ${processedData.weeksCompleted} completed weeks.`)
    } catch (error) {
      console.error('ESPN API Error:', error)
      if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error("Failed to load league data. Please check your league ID and try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  const loadSavedLeague = async (savedLeague: {id: string, name: string, year: string}) => {
    setLeagueId(savedLeague.id)
    setSeasonYear(savedLeague.year)
    setLoading(true)
    try {
      const espnData = await fetchESPNLeague(savedLeague.id, parseInt(savedLeague.year))
      const processedData = processESPNData(espnData)
      setCurrentLeague(processedData)
      setSelectedWeek("season") // Reset to season view when loading new league
      toast.success("League reloaded!")
    } catch (error) {
      console.error('ESPN API Error:', error)
      if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error("Failed to reload league")
      }
    } finally {
      setLoading(false)
    }
  }

  const getSortedTeams = () => {
    if (!currentLeague) return []
    
    return [...currentLeague.teams].sort((a, b) => {
      let valueA: number, valueB: number
      
      switch (sortField) {
        case 'name':
          return sortDirection === 'asc' 
            ? a.name.localeCompare(b.name)
            : b.name.localeCompare(a.name)
        case 'actualWins':
          valueA = a.actualRecord.wins
          valueB = b.actualRecord.wins
          break
        case 'allPlayWins':
          if (selectedWeek === "season") {
            valueA = a.allPlayRecord.wins
            valueB = b.allPlayRecord.wins
          } else {
            const weekIndex = parseInt(selectedWeek) - 1
            valueA = a.weeklyAllPlayRecords[weekIndex]?.wins || 0
            valueB = b.weeklyAllPlayRecords[weekIndex]?.wins || 0
          }
          break
        case 'totalPoints':
          if (selectedWeek === "season") {
            valueA = a.totalPoints
            valueB = b.totalPoints
          } else {
            const weekIndex = parseInt(selectedWeek) - 1
            valueA = a.weeklyScores[weekIndex] || 0
            valueB = b.weeklyScores[weekIndex] || 0
          }
          break
        case 'avgPoints':
          valueA = a.averagePoints
          valueB = b.averagePoints
          break
        case 'difference':
          if (selectedWeek === "season") {
            valueA = a.allPlayRecord.wins - a.actualRecord.wins
            valueB = b.allPlayRecord.wins - b.actualRecord.wins
          } else {
            // For weekly view, difference doesn't apply the same way
            const weekIndex = parseInt(selectedWeek) - 1
            valueA = a.weeklyAllPlayRecords[weekIndex]?.wins || 0
            valueB = b.weeklyAllPlayRecords[weekIndex]?.wins || 0
          }
          break
        case 'sos':
          valueA = a.strengthOfSchedule.averageOpponentScore
          valueB = b.strengthOfSchedule.averageOpponentScore
          break
        case 'sosRank':
          valueA = a.strengthOfSchedule.sosRank
          valueB = b.strengthOfSchedule.sosRank
          // For rank, lower is better, so flip the comparison
          return sortDirection === 'asc' ? valueA - valueB : valueB - valueA
        default:
          if (selectedWeek === "season") {
            valueA = a.allPlayRecord.wins
            valueB = b.allPlayRecord.wins
          } else {
            const weekIndex = parseInt(selectedWeek) - 1
            valueA = a.weeklyAllPlayRecords[weekIndex]?.wins || 0
            valueB = b.weeklyAllPlayRecords[weekIndex]?.wins || 0
          }
      }
      
      return sortDirection === 'asc' ? valueA - valueB : valueB - valueA
    })
  }

  const getRecordDifference = (team: ProcessedTeamData) => {
    return team.allPlayRecord.wins - team.actualRecord.wins
  }

  const DifferenceIndicator = ({ difference }: { difference: number }) => {
    if (difference > 0) {
      return (
        <div className="flex items-center gap-1 text-accent">
          <TrendUp size={16} />
          <span className="font-medium">+{difference}</span>
        </div>
      )
    } else if (difference < 0) {
      return (
        <div className="flex items-center gap-1 text-destructive">
          <TrendDown size={16} />
          <span className="font-medium">{difference}</span>
        </div>
      )
    }
    return <span className="text-muted-foreground">0</span>
  }

  const SOSRatingBadge = ({ rating }: { rating: string }) => {
    const colors = {
      'Very Hard': 'bg-red-100 text-red-800 border-red-200',
      'Hard': 'bg-orange-100 text-orange-800 border-orange-200',
      'Average': 'bg-gray-100 text-gray-800 border-gray-200',
      'Easy': 'bg-green-100 text-green-800 border-green-200',
      'Very Easy': 'bg-blue-100 text-blue-800 border-blue-200'
    }
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${colors[rating as keyof typeof colors] || colors.Average}`}>
        {rating}
      </span>
    )
  }

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center gap-1 hover:text-primary transition-colors"
    >
      {children}
      {sortField === field && (
        <span className="text-xs">
          {sortDirection === 'asc' ? '↑' : '↓'}
        </span>
      )}
    </button>
  )

  return (
    <div className="min-h-screen bg-background p-4">
      <Toaster />
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">Fantasy NFL Standings Simulator</h1>
          <p className="text-lg text-muted-foreground">
            Connect your ESPN league to see what standings would look like if every team played every other team each week
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MagnifyingGlass size={20} />
              League Analysis
            </CardTitle>
            <CardDescription>
              Enter your ESPN league ID to analyze true team performance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter ESPN League ID (e.g., 123456789)"
                  value={leagueId}
                  onChange={(e) => setLeagueId(e.target.value)}
                  className="flex-1"
                  id="league-id"
                />
                <Input
                  placeholder="Year"
                  value={seasonYear}
                  onChange={(e) => setSeasonYear(e.target.value)}
                  className="w-20"
                  id="season-year"
                />
                <Button onClick={analyzeLeague} disabled={loading}>
                  {loading ? <ArrowClockwise className="animate-spin" size={16} /> : <ChartBar size={16} />}
                  {loading ? "Analyzing..." : "Analyze"}
                </Button>
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex items-start gap-2">
                <Warning size={16} className="text-yellow-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">Important: Only Public Leagues Supported</p>
                  <p>This tool can only access ESPN leagues that are set to "Public". Private leagues require authentication that isn't supported in this web app.</p>
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>How to find your ESPN League ID:</strong></p>
              <p>1. Go to your ESPN Fantasy Football league page</p>
              <p>2. Look at the URL - the league ID is the long number after "leagueId="</p>
              <p>3. Example: fantasy.espn.com/football/league?leagueId=<strong>123456789</strong></p>
              <p><strong>Making your league public:</strong></p>
              <p>1. Go to League Settings → Basic Settings</p>
              <p>2. Change "Make League Viewable to Public" to "Yes"</p>
            </div>
            
            {savedLeagues && savedLeagues.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Quick access to analyzed leagues:</p>
                <div className="flex flex-wrap gap-2">
                  {savedLeagues.map(saved => (
                    <Button
                      key={`${saved.id}-${saved.year}`}
                      variant="outline"
                      size="sm"
                      onClick={() => loadSavedLeague(saved)}
                      disabled={loading}
                    >
                      {saved.name} ({saved.year})
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {loading && (
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </CardContent>
          </Card>
        )}

        {currentLeague && !loading && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy size={20} />
                  {currentLeague.name}
                </CardTitle>
                <CardDescription>
                  All-Play analysis shows how teams would rank if they played every opponent each week • {currentLeague.weeksCompleted} weeks completed
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar size={16} className="text-muted-foreground" />
                  <span className="text-sm font-medium">View:</span>
                  <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="season">Season Total</SelectItem>
                      {Array.from({ length: currentLeague.weeksCompleted }, (_, i) => (
                        <SelectItem key={i + 1} value={(i + 1).toString()}>
                          Week {i + 1}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>
                          <SortButton field="name">Team</SortButton>
                        </TableHead>
                        {selectedWeek === "season" && (
                          <TableHead className="text-center">
                            <SortButton field="actualWins">Actual Record</SortButton>
                          </TableHead>
                        )}
                        <TableHead className="text-center">
                          <SortButton field="allPlayWins">
                            {selectedWeek === "season" ? "All-Play Record" : `Week ${selectedWeek} All-Play`}
                          </SortButton>
                        </TableHead>
                        {selectedWeek === "season" && (
                          <TableHead className="text-center">
                            <SortButton field="difference">Difference</SortButton>
                          </TableHead>
                        )}
                        <TableHead className="text-right">
                          <SortButton field="totalPoints">
                            {selectedWeek === "season" ? "Total Points" : `Week ${selectedWeek} Score`}
                          </SortButton>
                        </TableHead>
                        {selectedWeek === "season" && (
                          <TableHead className="text-right">
                            <SortButton field="avgPoints">Avg Points</SortButton>
                          </TableHead>
                        )}
                        {selectedWeek === "season" && (
                          <>
                            <TableHead className="text-center">
                              <SortButton field="sosRank">SOS Rank</SortButton>
                            </TableHead>
                            <TableHead className="text-right">
                              <SortButton field="sos">Opp Avg</SortButton>
                            </TableHead>
                          </>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getSortedTeams().map((team, index) => {
                        const weekIndex = selectedWeek === "season" ? null : parseInt(selectedWeek) - 1
                        const weeklyRecord = weekIndex !== null ? team.weeklyAllPlayRecords[weekIndex] : null
                        const weeklyScore = weekIndex !== null ? team.weeklyScores[weekIndex] : null
                        const difference = selectedWeek === "season" ? getRecordDifference(team) : null
                        
                        return (
                          <TableRow key={team.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell className="font-medium">
                              <div>
                                <div className="font-medium">{team.name}</div>
                                {team.ownerName && (
                                  <div className="text-xs text-muted-foreground">{team.ownerName}</div>
                                )}
                              </div>
                            </TableCell>
                            {selectedWeek === "season" && (
                              <TableCell className="text-center">
                                <Badge variant="outline">
                                  {team.actualRecord.wins}-{team.actualRecord.losses}
                                  {team.actualRecord.ties > 0 && `-${team.actualRecord.ties}`}
                                </Badge>
                              </TableCell>
                            )}
                            <TableCell className="text-center">
                              <Badge variant="default">
                                {selectedWeek === "season" 
                                  ? `${team.allPlayRecord.wins}-${team.allPlayRecord.losses}${team.allPlayRecord.ties > 0 ? `-${team.allPlayRecord.ties}` : ''}`
                                  : weeklyRecord 
                                    ? `${weeklyRecord.wins}-${weeklyRecord.losses}${weeklyRecord.ties > 0 ? `-${weeklyRecord.ties}` : ''}`
                                    : "0-0"
                                }
                              </Badge>
                            </TableCell>
                            {selectedWeek === "season" && difference !== null && (
                              <TableCell className="text-center">
                                <DifferenceIndicator difference={difference} />
                              </TableCell>
                            )}
                            <TableCell className="text-right font-mono">
                              {selectedWeek === "season" 
                                ? team.totalPoints.toFixed(1)
                                : weeklyScore !== null && weeklyScore > 0
                                  ? weeklyScore.toFixed(1)
                                  : "0.0"
                              }
                            </TableCell>
                            {selectedWeek === "season" && (
                              <TableCell className="text-right font-mono">
                                {team.averagePoints.toFixed(1)}
                              </TableCell>
                            )}
                            {selectedWeek === "season" && (
                              <>
                                <TableCell className="text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    <span className="font-medium">#{team.strengthOfSchedule.sosRank}</span>
                                    <SOSRatingBadge rating={team.strengthOfSchedule.sosRating} />
                                  </div>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="space-y-1">
                                    <div className="font-mono text-sm">
                                      {team.strengthOfSchedule.averageOpponentScore.toFixed(1)}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {(team.strengthOfSchedule.averageOpponentRecord * 100).toFixed(0)}% win rate
                                    </div>
                                  </div>
                                </TableCell>
                              </>
                            )}
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield size={20} />
                  Strength of Schedule Analysis
                </CardTitle>
                <CardDescription>
                  Detailed breakdown of each team's opponent difficulty based on average opponent scoring and win rates
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {getSortedTeams().slice(0, 6).map((team) => (
                    <div key={team.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{team.name}</h4>
                        <SOSRatingBadge rating={team.strengthOfSchedule.sosRating} />
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">SOS Rank:</span>
                          <span className="font-medium">#{team.strengthOfSchedule.sosRank} of {currentLeague.teams.length}</span>
                        </div>
                        
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Avg Opponent Score:</span>
                          <span className="font-mono">{team.strengthOfSchedule.averageOpponentScore.toFixed(1)} pts</span>
                        </div>
                        
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Avg Opponent Win Rate:</span>
                          <span className="font-mono">{(team.strengthOfSchedule.averageOpponentRecord * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Toughest Opponents:</p>
                          <div className="flex flex-wrap gap-1">
                            {team.strengthOfSchedule.toughestOpponents.slice(0, 2).map(opponent => (
                              <span key={opponent} className="text-xs bg-red-50 text-red-700 px-2 py-1 rounded">
                                {opponent}
                              </span>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Easiest Opponents:</p>
                          <div className="flex flex-wrap gap-1">
                            {team.strengthOfSchedule.easiestOpponents.slice(0, 2).map(opponent => (
                              <span key={opponent} className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded">
                                {opponent}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="text-xs text-muted-foreground space-y-1 pt-4 border-t">
                  <p><strong>How Strength of Schedule is Calculated:</strong></p>
                  <p>• <strong>Average Opponent Score:</strong> The mean scoring average of all teams you've faced</p>
                  <p>• <strong>Average Opponent Win Rate:</strong> The mean win percentage of all teams you've faced</p>
                  <p>• <strong>SOS Rating:</strong> Comparative difficulty ranking from Very Easy to Very Hard</p>
                  <p>• Teams with higher opponent averages have faced tougher competition</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UsersFour size={20} />
                  Head-to-Head Matchup Matrix
                </CardTitle>
                <CardDescription>
                  Complete breakdown of every team's record against every other team in actual games played
                </CardDescription>
              </CardHeader>
              <CardContent>
                <HeadToHeadMatrix teams={currentLeague.teams} />
              </CardContent>
            </Card>

            {currentLeague.teams && currentLeague.teams.length > 0 && (
              <TradeAnalyzer teams={currentLeague.teams} />
            )}

            <Card>
              <CardHeader>
                <CardTitle>Understanding All-Play Records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  <strong>All-Play Record:</strong> Shows what each team's record would be if they played against every other team in the league each week, rather than just one opponent.
                </p>
                <p>
                  <strong>Strength of Schedule (SOS):</strong> Measures opponent difficulty based on average opponent scoring and win rates. Teams with tougher schedules may appear worse than they actually are.
                </p>
                <p>
                  <strong>Season View:</strong> Cumulative all-play records across all completed weeks. Difference shows teams that are unlucky (green ↑) vs. lucky (red ↓) based on schedule.
                </p>
                <p>
                  <strong>Weekly View:</strong> Individual week breakdown showing each team's all-play record for that specific week. Teams are ranked by their all-play wins for the selected week.
                </p>
                <p>
                  <strong>Why it matters:</strong> Schedule strength and weekly matchup luck can mask true team performance. All-play records and SOS analysis reveal which teams are genuinely strong vs. those riding favorable schedules.
                </p>
                <p>
                  <strong>Data Source:</strong> This analysis uses live data from ESPN's Fantasy Football API, including actual weekly scores and matchup results from your league.
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}

export default App