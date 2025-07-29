/**
 * ESPN Fantasy Football API service
 * Handles fetching and parsing ESPN league data for all-play analysis
 */

export interface ESPNTeam {
  id: number
  abbrev: string
  location?: string
  nickname?: string
  name?: string
  owners?: Array<{
    firstName: string
    lastName: string
  }>
}

export interface ESPNMatchup {
  matchupPeriodId?: number
  away?: {
    teamId: number
    totalPoints: number
  }
  home?: {
    teamId: number
    totalPoints: number
  }
}

export interface ESPNLeagueInfo {
  id: number
  name: string
  seasonId: number
  currentMatchupPeriod: number
  scoringPeriodId: number
}

export interface ESPNLeagueData {
  info: ESPNLeagueInfo
  teams: ESPNTeam[]
  schedule: ESPNMatchup[]
}

export interface ProcessedTeamData {
  id: string
  name: string
  actualRecord: { wins: number; losses: number; ties: number }
  allPlayRecord: { wins: number; losses: number; ties: number }
  totalPoints: number
  averagePoints: number
  weeklyScores: number[]
  ownerName: string
  weeklyAllPlayRecords: Array<{ wins: number; losses: number; ties: number }>
}

export interface ProcessedLeagueData {
  id: string
  name: string
  teams: ProcessedTeamData[]
  currentWeek: number
  weeksCompleted: number
}

/**
 * Fetches ESPN league data using their public API
 * Note: Only works for public leagues due to CORS and authentication requirements
 */
export async function fetchESPNLeague(leagueId: string, seasonYear: number = 2024): Promise<ESPNLeagueData> {
  const baseUrl = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons'
  
  try {
    // Fetch league info and teams
    const leagueResponse = await fetch(
      `${baseUrl}/${seasonYear}/segments/0/leagues/${leagueId}?view=mTeam&view=mSettings`
    )
    
    if (!leagueResponse.ok) {
      if (leagueResponse.status === 401) {
        throw new Error('This league is private. Only public leagues can be analyzed.')
      }
      throw new Error(`Failed to fetch league data: ${leagueResponse.status}`)
    }
    
    const leagueData = await leagueResponse.json()
    
    // Fetch schedule data for all completed weeks
    const scheduleResponse = await fetch(
      `${baseUrl}/${seasonYear}/segments/0/leagues/${leagueId}?view=mMatchup`
    )
    
    if (!scheduleResponse.ok) {
      throw new Error('Failed to fetch schedule data')
    }
    
    const scheduleData = await scheduleResponse.json()
    
    return {
      info: {
        id: leagueData.id,
        name: leagueData.settings.name,
        seasonId: leagueData.seasonId,
        currentMatchupPeriod: leagueData.status.currentMatchupPeriod,
        scoringPeriodId: leagueData.scoringPeriodId
      },
      teams: leagueData.teams,
      schedule: scheduleData.schedule || []
    }
    
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }
    // Handle CORS and network errors
    if (error?.toString().includes('CORS') || error?.toString().includes('NetworkError')) {
      throw new Error('Unable to connect to ESPN due to browser security restrictions. ESPN leagues must be public and accessible.')
    }
    throw new Error('Failed to connect to ESPN API. Please check your internet connection and try again.')
  }
}

/**
 * Processes raw ESPN data into our application format
 */
export function processESPNData(espnData: ESPNLeagueData): ProcessedLeagueData {
  const { info, teams, schedule } = espnData
  
  // Debug: Log team structure to help with troubleshooting
  console.log('ESPN Teams data structure:', teams.slice(0, 2))
  
  // Initialize team data structure
  const processedTeams: Map<number, ProcessedTeamData> = new Map()
  
  teams.forEach(team => {
    const ownerName = team.owners && team.owners.length > 0 
      ? `${team.owners[0].firstName} ${team.owners[0].lastName}`
      : 'Unknown Owner'
    
    // Try different ways to get team name from ESPN API
    let teamName = 'Unknown Team'
    
    // ESPN API can have different team name structures
    if (team.name) {
      teamName = team.name
    } else if (team.location && team.nickname) {
      teamName = `${team.location} ${team.nickname}`.trim()
    } else if (team.location) {
      teamName = team.location.trim()
    } else if (team.nickname) {
      teamName = team.nickname.trim()
    } else if (team.abbrev) {
      teamName = team.abbrev.trim()
    } else {
      // Last resort: use owner name + Team ID
      teamName = `${ownerName}'s Team`
    }
    
    // Clean up empty names
    if (!teamName || teamName.trim() === '' || teamName === 'undefined undefined') {
      teamName = `Team ${team.id}`
    }
    
    console.log(`Team ${team.id}: location="${team.location}", nickname="${team.nickname}", name="${team.name}", abbrev="${team.abbrev}" → final name: "${teamName}"`)
    
    processedTeams.set(team.id, {
      id: team.id.toString(),
      name: teamName,
      actualRecord: { wins: 0, losses: 0, ties: 0 },
      allPlayRecord: { wins: 0, losses: 0, ties: 0 },
      totalPoints: 0,
      averagePoints: 0,
      weeklyScores: [],
      ownerName,
      weeklyAllPlayRecords: []
    })
  })
  
  // Process schedule to calculate records and scores
  const weeklyScores: Map<number, Map<number, number>> = new Map() // week -> teamId -> score
  let maxWeek = 0
  
  // Group matchups by week and extract scores
  schedule.forEach(matchup => {
    if (!matchup.matchupPeriodId || !matchup.away || !matchup.home) return
    
    const week = matchup.matchupPeriodId
    maxWeek = Math.max(maxWeek, week)
    
    if (!weeklyScores.has(week)) {
      weeklyScores.set(week, new Map())
    }
    
    const weekScores = weeklyScores.get(week)!
    
    // Only process if both teams have valid scores
    if (matchup.away.totalPoints !== undefined && matchup.home.totalPoints !== undefined) {
      weekScores.set(matchup.away.teamId, matchup.away.totalPoints)
      weekScores.set(matchup.home.teamId, matchup.home.totalPoints)
      
      // Update actual records
      const awayTeam = processedTeams.get(matchup.away.teamId)
      const homeTeam = processedTeams.get(matchup.home.teamId)
      
      if (awayTeam && homeTeam) {
        if (matchup.away.totalPoints > matchup.home.totalPoints) {
          awayTeam.actualRecord.wins++
          homeTeam.actualRecord.losses++
        } else if (matchup.home.totalPoints > matchup.away.totalPoints) {
          homeTeam.actualRecord.wins++
          awayTeam.actualRecord.losses++
        } else {
          awayTeam.actualRecord.ties++
          homeTeam.actualRecord.ties++
        }
      }
    }
  })
  
  // Calculate weekly scores array and total points for each team
  processedTeams.forEach(team => {
    const teamId = parseInt(team.id)
    team.weeklyScores = Array.from({ length: maxWeek }, (_, weekIndex) => {
      const week = weekIndex + 1
      const score = weeklyScores.get(week)?.get(teamId) || 0
      return score
    })
    
    team.totalPoints = team.weeklyScores.reduce((sum, score) => sum + score, 0)
    team.averagePoints = team.weeklyScores.length > 0 
      ? team.totalPoints / team.weeklyScores.filter(score => score > 0).length 
      : 0
  })
  
  // Calculate all-play records
  calculateAllPlayRecords(Array.from(processedTeams.values()), weeklyScores, maxWeek)
  
  return {
    id: info.id.toString(),
    name: info.name,
    teams: Array.from(processedTeams.values()),
    currentWeek: info.currentMatchupPeriod,
    weeksCompleted: maxWeek
  }
}

/**
 * Calculates all-play records for each team
 */
function calculateAllPlayRecords(
  teams: ProcessedTeamData[], 
  weeklyScores: Map<number, Map<number, number>>,
  maxWeek: number
): void {
  teams.forEach(team => {
    const teamId = parseInt(team.id)
    let totalWins = 0
    let totalLosses = 0
    let totalTies = 0
    
    // Initialize weekly all-play records array
    team.weeklyAllPlayRecords = []
    
    // For each week, compare this team's score against all other teams' scores
    for (let week = 1; week <= maxWeek; week++) {
      const weekScores = weeklyScores.get(week)
      let weekWins = 0
      let weekLosses = 0
      let weekTies = 0
      
      if (weekScores) {
        const teamScore = weekScores.get(teamId)
        if (teamScore && teamScore > 0) { // Only process weeks where team played
          // Compare against all other teams
          weekScores.forEach((opponentScore, opponentId) => {
            if (opponentId === teamId || opponentScore === 0) return // Skip self and bye weeks
            
            if (teamScore > opponentScore) {
              weekWins++
              totalWins++
            } else if (teamScore < opponentScore) {
              weekLosses++
              totalLosses++
            } else {
              weekTies++
              totalTies++
            }
          })
        }
      }
      
      // Store weekly record
      team.weeklyAllPlayRecords.push({ wins: weekWins, losses: weekLosses, ties: weekTies })
    }
    
    team.allPlayRecord = { wins: totalWins, losses: totalLosses, ties: totalTies }
  })
}

/**
 * Validates if a league ID format is valid
 */
export function validateLeagueId(leagueId: string): boolean {
  // ESPN league IDs can be 4-12 digit numbers
  return /^\d{4,12}$/.test(leagueId.trim())
}