import { useState } from "react"
import { useKV } from "@github/spark/hooks"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { Trophy, TrendingUp, TrendingDown, BarChart3, Search, RefreshCw } from "@phosphor-icons/react"
import { toast } from "sonner"

interface TeamData {
  id: string
  name: string
  actualRecord: { wins: number; losses: number }
  allPlayRecord: { wins: number; losses: number }
  totalPoints: number
  averagePoints: number
  weeklyScores: number[]
}

interface LeagueData {
  id: string
  name: string
  teams: TeamData[]
  currentWeek: number
}

type SortField = 'name' | 'actualWins' | 'allPlayWins' | 'totalPoints' | 'avgPoints' | 'difference'

function App() {
  const [leagueId, setLeagueId] = useState("")
  const [loading, setLoading] = useState(false)
  const [currentLeague, setCurrentLeague] = useState<LeagueData | null>(null)
  const [sortField, setSortField] = useState<SortField>('allPlayWins')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [savedLeagues, setSavedLeagues] = useKV<string[]>("saved-leagues", [])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const calculateAllPlayRecord = (teamScores: number[], allScores: number[][]): { wins: number; losses: number } => {
    let wins = 0
    let losses = 0
    
    teamScores.forEach((score, week) => {
      if (score > 0) {
        allScores[week]?.forEach((opponentScore, opponentIndex) => {
          if (opponentScore > 0 && opponentScore !== score) {
            if (score > opponentScore) {
              wins++
            } else {
              losses++
            }
          }
        })
      }
    })
    
    return { wins, losses }
  }

  const mockESPNData = (leagueId: string): LeagueData => {
    const teamNames = [
      "Thunder Bolts", "Fire Dragons", "Steel Titans", "Lightning Wolves", 
      "Iron Eagles", "Storm Hawks", "Blazing Bulls", "Venom Vipers",
      "Golden Lions", "Silver Sharks", "Crimson Knights", "Shadow Panthers"
    ]
    
    const teams: TeamData[] = teamNames.slice(0, 10).map((name, index) => {
      // Create more realistic score distribution
      const baseAvg = 95 + (Math.random() * 35)
      const weeklyScores = Array.from({ length: 14 }, () => {
        const variance = (Math.random() - 0.5) * 40
        return Math.round((baseAvg + variance) * 10) / 10
      })
      
      // Generate realistic actual records (some teams get lucky/unlucky)
      const skillLevel = baseAvg / 130 // Normalize to 0-1
      const luckFactor = (Math.random() - 0.5) * 0.4 // -0.2 to +0.2
      const winProbability = Math.max(0.1, Math.min(0.9, skillLevel + luckFactor))
      const actualWins = Math.floor(winProbability * 14)
      const actualLosses = 14 - actualWins
      
      return {
        id: `team-${index}`,
        name,
        actualRecord: { wins: actualWins, losses: actualLosses },
        allPlayRecord: { wins: 0, losses: 0 },
        totalPoints: weeklyScores.reduce((sum, score) => sum + score, 0),
        averagePoints: weeklyScores.reduce((sum, score) => sum + score, 0) / weeklyScores.length,
        weeklyScores
      }
    })

    const allScores = Array.from({ length: 14 }, (_, week) => 
      teams.map(team => team.weeklyScores[week])
    )

    teams.forEach(team => {
      team.allPlayRecord = calculateAllPlayRecord(team.weeklyScores, allScores)
    })

    return {
      id: leagueId,
      name: `Fantasy League ${leagueId}`,
      teams,
      currentWeek: 14
    }
  }

  const analyzeLeague = async () => {
    if (!leagueId.trim()) {
      toast.error("Please enter a league ID")
      return
    }

    setLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      const leagueData = mockESPNData(leagueId)
      setCurrentLeague(leagueData)
      
      if (!savedLeagues.includes(leagueId)) {
        setSavedLeagues(current => [...current, leagueId])
      }
      
      toast.success(`Analyzed ${leagueData.name} successfully!`)
    } catch (error) {
      toast.error("Failed to load league data. Please check your league ID.")
    } finally {
      setLoading(false)
    }
  }

  const loadSavedLeague = async (savedId: string) => {
    setLeagueId(savedId)
    setLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 800))
      const leagueData = mockESPNData(savedId)
      setCurrentLeague(leagueData)
      toast.success("League reloaded!")
    } catch (error) {
      toast.error("Failed to reload league")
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
          valueA = a.allPlayRecord.wins
          valueB = b.allPlayRecord.wins
          break
        case 'totalPoints':
          valueA = a.totalPoints
          valueB = b.totalPoints
          break
        case 'avgPoints':
          valueA = a.averagePoints
          valueB = b.averagePoints
          break
        case 'difference':
          valueA = a.allPlayRecord.wins - a.actualRecord.wins
          valueB = b.allPlayRecord.wins - b.actualRecord.wins
          break
        default:
          valueA = a.allPlayRecord.wins
          valueB = b.allPlayRecord.wins
      }
      
      return sortDirection === 'asc' ? valueA - valueB : valueB - valueA
    })
  }

  const getRecordDifference = (team: TeamData) => {
    return team.allPlayRecord.wins - team.actualRecord.wins
  }

  const DifferenceIndicator = ({ difference }: { difference: number }) => {
    if (difference > 0) {
      return (
        <div className="flex items-center gap-1 text-accent">
          <TrendingUp size={16} />
          <span className="font-medium">+{difference}</span>
        </div>
      )
    } else if (difference < 0) {
      return (
        <div className="flex items-center gap-1 text-destructive">
          <TrendingDown size={16} />
          <span className="font-medium">{difference}</span>
        </div>
      )
    }
    return <span className="text-muted-foreground">0</span>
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
            Discover what your league standings would look like if every team played every other team each week
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search size={20} />
              League Analysis
            </CardTitle>
            <CardDescription>
              Enter your ESPN league ID to analyze true team performance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Enter ESPN League ID (e.g., 123456789)"
                value={leagueId}
                onChange={(e) => setLeagueId(e.target.value)}
                className="flex-1"
                id="league-id"
              />
              <Button onClick={analyzeLeague} disabled={loading}>
                {loading ? <RefreshCw className="animate-spin" size={16} /> : <BarChart3 size={16} />}
                {loading ? "Analyzing..." : "Analyze"}
              </Button>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>How to find your ESPN League ID:</strong></p>
              <p>1. Go to your ESPN Fantasy Football league page</p>
              <p>2. Look at the URL - the league ID is the long number after "leagueId="</p>
              <p>3. Example: fantasy.espn.com/football/league?leagueId=<strong>123456789</strong></p>
              <p className="text-yellow-600">Note: This demo uses simulated data for demonstration purposes.</p>
            </div>
            
            {savedLeagues.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Quick access to analyzed leagues:</p>
                <div className="flex flex-wrap gap-2">
                  {savedLeagues.map(savedId => (
                    <Button
                      key={savedId}
                      variant="outline"
                      size="sm"
                      onClick={() => loadSavedLeague(savedId)}
                      disabled={loading}
                    >
                      League {savedId}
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
                  All-Play analysis shows how teams would rank if they played every opponent each week
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>
                          <SortButton field="name">Team</SortButton>
                        </TableHead>
                        <TableHead className="text-center">
                          <SortButton field="actualWins">Actual Record</SortButton>
                        </TableHead>
                        <TableHead className="text-center">
                          <SortButton field="allPlayWins">All-Play Record</SortButton>
                        </TableHead>
                        <TableHead className="text-center">
                          <SortButton field="difference">Difference</SortButton>
                        </TableHead>
                        <TableHead className="text-right hidden sm:table-cell">
                          <SortButton field="totalPoints">Total Points</SortButton>
                        </TableHead>
                        <TableHead className="text-right">
                          <SortButton field="avgPoints">Avg Points</SortButton>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getSortedTeams().map((team, index) => {
                        const difference = getRecordDifference(team)
                        return (
                          <TableRow key={team.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell className="font-medium">{team.name}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline">
                                {team.actualRecord.wins}-{team.actualRecord.losses}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="default">
                                {team.allPlayRecord.wins}-{team.allPlayRecord.losses}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <DifferenceIndicator difference={difference} />
                            </TableCell>
                            <TableCell className="text-right font-mono hidden sm:table-cell">
                              {team.totalPoints.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {team.averagePoints.toFixed(1)}
                            </TableCell>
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
                <CardTitle>Understanding All-Play Records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  <strong>All-Play Record:</strong> Shows what each team's record would be if they played against every other team in the league each week, rather than just one opponent.
                </p>
                <p>
                  <strong>Difference:</strong> Green numbers with ↑ indicate teams that are unlucky (better than their actual record suggests). Red numbers with ↓ show teams that are lucky (worse than their actual record suggests).
                </p>
                <p>
                  <strong>Why it matters:</strong> Schedule strength and weekly matchup luck can mask true team performance. All-play records reveal which teams are genuinely strong vs. those riding favorable schedules.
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