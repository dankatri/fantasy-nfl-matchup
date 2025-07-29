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
  owners?: Array<string | {
    firstName?: string
    lastName?: string
    displayName?: string
    id?: string
  }>
  primaryOwner?: {
    firstName?: string
    lastName?: string
    displayName?: string
    id?: string
  }
  ownerInfo?: {
    firstName?: string
    lastName?: string
    displayName?: string
    id?: string
  }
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

export interface HeadToHeadRecord {
  wins: number
  losses: number
  ties: number
  pointsFor: number
  pointsAgainst: number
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
  headToHeadRecords: Record<string, HeadToHeadRecord> // opponent team ID -> H2H record
  strengthOfSchedule: {
    averageOpponentScore: number
    averageOpponentRecord: number
    toughestOpponents: string[]
    easiestOpponents: string[]
    sosRank: number
    sosRating: 'Very Easy' | 'Easy' | 'Average' | 'Hard' | 'Very Hard'
  }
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
    // Fetch league info and teams with owner information
    const leagueResponse = await fetch(
      `${baseUrl}/${seasonYear}/segments/0/leagues/${leagueId}?view=mTeam&view=mRoster&view=mSettings&view=mLiveScoring`
    )
    
    if (!leagueResponse.ok) {
      if (leagueResponse.status === 401) {
        throw new Error('This league is private. Only public leagues can be analyzed.')
      }
      throw new Error(`Failed to fetch league data: ${leagueResponse.status}`)
    }
    
    const leagueData = await leagueResponse.json()
    
    // Try to fetch additional member data for owner names
    let memberData = null
    try {
      const memberResponse = await fetch(
        `${baseUrl}/${seasonYear}/segments/0/leagues/${leagueId}?view=mMembers`
      )
      if (memberResponse.ok) {
        memberData = await memberResponse.json()
      }
    } catch (error) {
      console.log('Could not fetch member data:', error)
    }
    
    // Fetch schedule data for all completed weeks
    const scheduleResponse = await fetch(
      `${baseUrl}/${seasonYear}/segments/0/leagues/${leagueId}?view=mMatchup`
    )
    
    if (!scheduleResponse.ok) {
      throw new Error('Failed to fetch schedule data')
    }
    
    const scheduleData = await scheduleResponse.json()
    
    // Merge member data with team data if available
    const enrichedTeams = leagueData.teams.map((team: any) => {
      if (memberData?.members && team.owners && team.owners.length > 0) {
        const ownerId = team.owners[0]
        const memberInfo = memberData.members.find((member: any) => member.id === ownerId)
        if (memberInfo) {
          return {
            ...team,
            ownerInfo: memberInfo
          }
        }
      }
      return team
    })
    
    return {
      info: {
        id: leagueData.id,
        name: leagueData.settings.name,
        seasonId: leagueData.seasonId,
        currentMatchupPeriod: leagueData.status.currentMatchupPeriod,
        scoringPeriodId: leagueData.scoringPeriodId
      },
      teams: enrichedTeams,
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
    // Handle different ESPN API owner data structures
    let ownerName = 'Unknown Owner'
    
    // Try multiple sources for owner information
    if (team.ownerInfo) {
      const owner = team.ownerInfo
      if (owner.displayName) {
        ownerName = owner.displayName.trim()
      } else if (owner.firstName && owner.lastName) {
        ownerName = `${owner.firstName} ${owner.lastName}`.trim()
      } else if (owner.firstName) {
        ownerName = owner.firstName.trim()
      } else if (owner.lastName) {
        ownerName = owner.lastName.trim()
      }
    } else if (team.owners && team.owners.length > 0) {
      const owner = team.owners[0]
      if (typeof owner === 'string') {
        // Sometimes owners is just an array of IDs
        ownerName = `Owner ${owner}`
      } else if (owner && typeof owner === 'object') {
        if (owner.displayName) {
          ownerName = owner.displayName.trim()
        } else if (owner.firstName && owner.lastName) {
          ownerName = `${owner.firstName} ${owner.lastName}`.trim()
        } else if (owner.firstName) {
          ownerName = owner.firstName.trim()
        } else if (owner.lastName) {
          ownerName = owner.lastName.trim()
        }
      }
    } else if (team.primaryOwner) {
      const owner = team.primaryOwner
      if (owner.displayName) {
        ownerName = owner.displayName.trim()
      } else if (owner.firstName && owner.lastName) {
        ownerName = `${owner.firstName} ${owner.lastName}`.trim()
      } else if (owner.firstName) {
        ownerName = owner.firstName.trim()
      } else if (owner.lastName) {
        ownerName = owner.lastName.trim()
      }
    }
    
    // Clean up any undefined/null values
    if (!ownerName || ownerName === 'undefined undefined' || ownerName === 'null null' || ownerName.trim() === '') {
      ownerName = `Team ${team.id} Owner`
    }
    
    // Debug: Log owner structure to help with troubleshooting
    console.log(`Team ${team.id} owner data:`, { 
      owners: team.owners, 
      primaryOwner: team.primaryOwner, 
      ownerInfo: team.ownerInfo,
      finalName: ownerName 
    })
    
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
      weeklyAllPlayRecords: [],
      headToHeadRecords: {},
      strengthOfSchedule: {
        averageOpponentScore: 0,
        averageOpponentRecord: 0,
        toughestOpponents: [],
        easiestOpponents: [],
        sosRank: 0,
        sosRating: 'Average'
      }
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
        // Initialize H2H records if they don't exist
        if (!awayTeam.headToHeadRecords[homeTeam.id]) {
          awayTeam.headToHeadRecords[homeTeam.id] = { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 }
        }
        if (!homeTeam.headToHeadRecords[awayTeam.id]) {
          homeTeam.headToHeadRecords[awayTeam.id] = { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 }
        }

        const awayH2H = awayTeam.headToHeadRecords[homeTeam.id]
        const homeH2H = homeTeam.headToHeadRecords[awayTeam.id]

        // Update H2H records
        awayH2H.pointsFor += matchup.away.totalPoints
        awayH2H.pointsAgainst += matchup.home.totalPoints
        homeH2H.pointsFor += matchup.home.totalPoints
        homeH2H.pointsAgainst += matchup.away.totalPoints

        if (matchup.away.totalPoints > matchup.home.totalPoints) {
          awayTeam.actualRecord.wins++
          homeTeam.actualRecord.losses++
          awayH2H.wins++
          homeH2H.losses++
        } else if (matchup.home.totalPoints > matchup.away.totalPoints) {
          homeTeam.actualRecord.wins++
          awayTeam.actualRecord.losses++
          homeH2H.wins++
          awayH2H.losses++
        } else {
          awayTeam.actualRecord.ties++
          homeTeam.actualRecord.ties++
          awayH2H.ties++
          homeH2H.ties++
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
  
  // Calculate strength of schedule
  calculateStrengthOfSchedule(Array.from(processedTeams.values()), schedule, processedTeams)
  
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
 * Calculates strength of schedule for each team
 */
function calculateStrengthOfSchedule(
  teams: ProcessedTeamData[], 
  schedule: ESPNMatchup[],
  teamsMap: Map<number, ProcessedTeamData>
): void {
  // Track opponent data for each team
  const opponentData: Map<string, { scores: number[], records: number[], names: string[] }> = new Map()
  
  teams.forEach(team => {
    opponentData.set(team.id, { scores: [], records: [], names: [] })
  })
  
  // Gather opponent information from schedule
  schedule.forEach(matchup => {
    if (!matchup.away || !matchup.home || 
        matchup.away.totalPoints === undefined || 
        matchup.home.totalPoints === undefined) return
    
    const awayTeam = teamsMap.get(matchup.away.teamId)
    const homeTeam = teamsMap.get(matchup.home.teamId)
    
    if (awayTeam && homeTeam) {
      // Away team's opponent is home team
      const awayOpponents = opponentData.get(awayTeam.id)!
      awayOpponents.scores.push(homeTeam.averagePoints)
      awayOpponents.records.push(homeTeam.actualRecord.wins / Math.max(1, homeTeam.actualRecord.wins + homeTeam.actualRecord.losses))
      if (!awayOpponents.names.includes(homeTeam.name)) {
        awayOpponents.names.push(homeTeam.name)
      }
      
      // Home team's opponent is away team
      const homeOpponents = opponentData.get(homeTeam.id)!
      homeOpponents.scores.push(awayTeam.averagePoints)
      homeOpponents.records.push(awayTeam.actualRecord.wins / Math.max(1, awayTeam.actualRecord.wins + awayTeam.actualRecord.losses))
      if (!homeOpponents.names.includes(awayTeam.name)) {
        homeOpponents.names.push(awayTeam.name)
      }
    }
  })
  
  // Calculate SOS metrics for each team
  teams.forEach(team => {
    const opponents = opponentData.get(team.id)!
    
    if (opponents.scores.length === 0) {
      return // No opponents data
    }
    
    // Calculate average opponent score and record
    team.strengthOfSchedule.averageOpponentScore = opponents.scores.reduce((sum, score) => sum + score, 0) / opponents.scores.length
    team.strengthOfSchedule.averageOpponentRecord = opponents.records.reduce((sum, record) => sum + record, 0) / opponents.records.length
    
    // Find toughest and easiest opponents based on average points
    const opponentsByStrength = opponents.names
      .map(name => {
        const opponentTeam = teams.find(t => t.name === name)!
        return { name, avgPoints: opponentTeam.averagePoints }
      })
      .sort((a, b) => b.avgPoints - a.avgPoints)
    
    team.strengthOfSchedule.toughestOpponents = opponentsByStrength.slice(0, 3).map(o => o.name)
    team.strengthOfSchedule.easiestOpponents = opponentsByStrength.slice(-3).reverse().map(o => o.name)
  })
  
  // Calculate SOS rankings
  const teamsSortedBySOS = [...teams].sort((a, b) => b.strengthOfSchedule.averageOpponentScore - a.strengthOfSchedule.averageOpponentScore)
  
  teamsSortedBySOS.forEach((team, index) => {
    team.strengthOfSchedule.sosRank = index + 1
    
    // Assign SOS rating based on percentile
    const percentile = (index + 1) / teams.length
    if (percentile <= 0.2) {
      team.strengthOfSchedule.sosRating = 'Very Hard'
    } else if (percentile <= 0.4) {
      team.strengthOfSchedule.sosRating = 'Hard'
    } else if (percentile <= 0.6) {
      team.strengthOfSchedule.sosRating = 'Average'
    } else if (percentile <= 0.8) {
      team.strengthOfSchedule.sosRating = 'Easy'
    } else {
      team.strengthOfSchedule.sosRating = 'Very Easy'
    }
  })
}

/**
 * Validates if a league ID format is valid
 */
export function validateLeagueId(leagueId: string): boolean {
  // ESPN league IDs can be 4-12 digit numbers
  return /^\d{4,12}$/.test(leagueId.trim())
}