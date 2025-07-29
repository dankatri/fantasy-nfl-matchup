/**
 * Trade Analyzer Service
 * Evaluates team needs and suggests optimal trades based on roster analysis
 */

import type { ProcessedTeamData } from './espnApi'

export interface PlayerData {
  id: string
  name: string
  position: 'QB' | 'RB' | 'WR' | 'TE' | 'K' | 'DST'
  averagePoints: number
  weeklyScores: number[]
  isStarter: boolean
  projectedPoints?: number
  trend: 'up' | 'down' | 'stable'
  availability: 'available' | 'unavailable' | 'questionable'
}

export interface RosterAnalysis {
  teamId: string
  teamName: string
  positions: {
    QB: PlayerData[]
    RB: PlayerData[]
    WR: PlayerData[]
    TE: PlayerData[]
    K: PlayerData[]
    DST: PlayerData[]
  }
  strengths: string[]
  weaknesses: string[]
  depthScore: number
  overallScore: number
}

export interface TradeNeed {
  position: 'QB' | 'RB' | 'WR' | 'TE' | 'K' | 'DST'
  priority: 'high' | 'medium' | 'low'
  description: string
  currentBest: PlayerData | null
  targetLevel: 'elite' | 'solid' | 'serviceable'
}

export interface TradeSuggestion {
  id: string
  fromTeam: string
  toTeam: string
  fromTeamPlayers: PlayerData[]
  toTeamPlayers: PlayerData[]
  tradeValue: number // -1 to 1, negative favors fromTeam, positive favors toTeam
  reasoning: string
  benefitsFromTeam: string[]
  benefitsToTeam: string[]
  fairnessScore: number // 0-100, higher is more fair
  recommendation: 'accept' | 'decline' | 'consider'
}

export interface TradeAnalysis {
  teamNeeds: Record<string, TradeNeed[]>
  tradeSuggestions: TradeSuggestion[]
  marketAnalysis: {
    position: string
    supply: 'abundant' | 'average' | 'scarce'
    demand: 'high' | 'medium' | 'low'
    topAvailable: PlayerData[]
  }[]
}

/**
 * Generate mock player data for demonstration
 * In a real implementation, this would come from ESPN roster data
 */
function generateMockRoster(teamId: string, teamName: string): RosterAnalysis {
  const positions = ['QB', 'RB', 'WR', 'TE', 'K', 'DST'] as const
  const firstNames = ['Josh', 'Lamar', 'Dak', 'Justin', 'Aaron', 'Patrick', 'Tua', 'Joe', 'Jalen', 'Russell']
  const lastNames = ['Allen', 'Jackson', 'Prescott', 'Herbert', 'Rodgers', 'Mahomes', 'Tagovailoa', 'Burrow', 'Hurts', 'Wilson']
  const rbNames = ['Christian McCaffrey', 'Derrick Henry', 'Nick Chubb', 'Austin Ekeler', 'Josh Jacobs', 'Saquon Barkley']
  const wrNames = ['Cooper Kupp', 'Davante Adams', 'Tyreek Hill', 'Stefon Diggs', 'DeAndre Hopkins', 'Mike Evans']
  const teNames = ['Travis Kelce', 'Mark Andrews', 'George Kittle', 'Darren Waller', 'Kyle Pitts', 'T.J. Hockenson']
  
  const roster: RosterAnalysis = {
    teamId,
    teamName,
    positions: {
      QB: [],
      RB: [],
      WR: [],
      TE: [],
      K: [],
      DST: []
    },
    strengths: [],
    weaknesses: [],
    depthScore: 0,
    overallScore: 0
  }

  // Generate QBs (1-2 players)
  const qbCount = Math.random() > 0.6 ? 2 : 1
  for (let i = 0; i < qbCount; i++) {
    const basePoints = 18 + Math.random() * 8 // 18-26 avg points
    roster.positions.QB.push({
      id: `${teamId}-qb-${i}`,
      name: `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`,
      position: 'QB',
      averagePoints: basePoints - i * 4, // Starter vs backup
      weeklyScores: Array.from({ length: 12 }, () => basePoints - i * 4 + (Math.random() - 0.5) * 8),
      isStarter: i === 0,
      trend: Math.random() > 0.6 ? 'up' : Math.random() > 0.3 ? 'stable' : 'down',
      availability: 'available'
    })
  }

  // Generate RBs (2-4 players)
  const rbCount = 2 + Math.floor(Math.random() * 3)
  for (let i = 0; i < rbCount; i++) {
    const basePoints = 15 + Math.random() * 10 // 15-25 avg points
    roster.positions.RB.push({
      id: `${teamId}-rb-${i}`,
      name: rbNames[Math.floor(Math.random() * rbNames.length)],
      position: 'RB',
      averagePoints: Math.max(5, basePoints - i * 3),
      weeklyScores: Array.from({ length: 12 }, () => Math.max(5, basePoints - i * 3 + (Math.random() - 0.5) * 6)),
      isStarter: i < 2,
      trend: Math.random() > 0.6 ? 'up' : Math.random() > 0.3 ? 'stable' : 'down',
      availability: 'available'
    })
  }

  // Generate WRs (3-5 players)
  const wrCount = 3 + Math.floor(Math.random() * 3)
  for (let i = 0; i < wrCount; i++) {
    const basePoints = 12 + Math.random() * 8 // 12-20 avg points
    roster.positions.WR.push({
      id: `${teamId}-wr-${i}`,
      name: wrNames[Math.floor(Math.random() * wrNames.length)],
      position: 'WR',
      averagePoints: Math.max(4, basePoints - i * 2),
      weeklyScores: Array.from({ length: 12 }, () => Math.max(4, basePoints - i * 2 + (Math.random() - 0.5) * 5)),
      isStarter: i < 3,
      trend: Math.random() > 0.6 ? 'up' : Math.random() > 0.3 ? 'stable' : 'down',
      availability: 'available'
    })
  }

  // Generate TEs (1-2 players)
  const teCount = Math.random() > 0.5 ? 2 : 1
  for (let i = 0; i < teCount; i++) {
    const basePoints = 8 + Math.random() * 8 // 8-16 avg points
    roster.positions.TE.push({
      id: `${teamId}-te-${i}`,
      name: teNames[Math.floor(Math.random() * teNames.length)],
      position: 'TE',
      averagePoints: Math.max(3, basePoints - i * 4),
      weeklyScores: Array.from({ length: 12 }, () => Math.max(3, basePoints - i * 4 + (Math.random() - 0.5) * 4)),
      isStarter: i === 0,
      trend: Math.random() > 0.6 ? 'up' : Math.random() > 0.3 ? 'stable' : 'down',
      availability: 'available'
    })
  }

  // Generate K (1 player)
  roster.positions.K.push({
    id: `${teamId}-k-0`,
    name: `${['Harrison', 'Justin', 'Daniel', 'Jason', 'Tyler'][Math.floor(Math.random() * 5)]} ${['Butker', 'Tucker', 'Carlson', 'Sanders', 'McManus'][Math.floor(Math.random() * 5)]}`,
    position: 'K',
    averagePoints: 7 + Math.random() * 4,
    weeklyScores: Array.from({ length: 12 }, () => 7 + Math.random() * 4 + (Math.random() - 0.5) * 3),
    isStarter: true,
    trend: 'stable',
    availability: 'available'
  })

  // Generate DST (1-2 players)
  const dstCount = Math.random() > 0.7 ? 2 : 1
  const dstNames = ['49ers', 'Bills', 'Cowboys', 'Eagles', 'Steelers', 'Patriots']
  for (let i = 0; i < dstCount; i++) {
    roster.positions.DST.push({
      id: `${teamId}-dst-${i}`,
      name: `${dstNames[Math.floor(Math.random() * dstNames.length)]} D/ST`,
      position: 'DST',
      averagePoints: 8 + Math.random() * 6,
      weeklyScores: Array.from({ length: 12 }, () => 8 + Math.random() * 6 + (Math.random() - 0.5) * 4),
      isStarter: i === 0,
      trend: Math.random() > 0.6 ? 'up' : Math.random() > 0.3 ? 'stable' : 'down',
      availability: 'available'
    })
  }

  // Analyze strengths and weaknesses
  analyzeRoster(roster)

  return roster
}

/**
 * Analyze roster strengths and weaknesses
 */
function analyzeRoster(roster: RosterAnalysis): void {
  const strengths: string[] = []
  const weaknesses: string[] = []
  
  // Analyze each position
  Object.entries(roster.positions).forEach(([position, players]) => {
    if (players.length === 0) return
    
    const starters = players.filter(p => p.isStarter)
    const avgStarterPoints = starters.reduce((sum, p) => sum + p.averagePoints, 0) / starters.length
    const depth = players.length - starters.length
    
    // Position-specific analysis
    switch (position) {
      case 'QB':
        if (avgStarterPoints > 22) strengths.push('Elite QB play')
        else if (avgStarterPoints < 16) weaknesses.push('Weak QB production')
        if (players.length < 2) weaknesses.push('No QB depth')
        break
        
      case 'RB':
        if (avgStarterPoints > 18) strengths.push('Strong RB corps')
        else if (avgStarterPoints < 12) weaknesses.push('Struggling RB production')
        if (depth < 1) weaknesses.push('Thin RB depth')
        else if (depth > 2) strengths.push('Great RB depth')
        break
        
      case 'WR':
        if (avgStarterPoints > 15) strengths.push('Elite WR group')
        else if (avgStarterPoints < 10) weaknesses.push('Poor WR production')
        if (depth < 2) weaknesses.push('Limited WR depth')
        else if (depth > 3) strengths.push('Excellent WR depth')
        break
        
      case 'TE':
        if (avgStarterPoints > 12) strengths.push('Premium TE')
        else if (avgStarterPoints < 7) weaknesses.push('TE liability')
        break
    }
  })
  
  roster.strengths = strengths
  roster.weaknesses = weaknesses
  
  // Calculate overall scores
  const allPlayers = Object.values(roster.positions).flat()
  const starters = allPlayers.filter(p => p.isStarter)
  const starterAvg = starters.reduce((sum, p) => sum + p.averagePoints, 0) / starters.length
  
  roster.overallScore = Math.min(100, Math.max(0, (starterAvg - 8) * 5)) // Scale to 0-100
  roster.depthScore = Math.min(100, Math.max(0, (allPlayers.length - starters.length) * 10)) // Depth score
}

/**
 * Identify trade needs for a team
 */
function identifyTradeNeeds(roster: RosterAnalysis): TradeNeed[] {
  const needs: TradeNeed[] = []
  
  Object.entries(roster.positions).forEach(([position, players]) => {
    const pos = position as keyof typeof roster.positions
    const starters = players.filter(p => p.isStarter)
    const depth = players.length - starters.length
    
    if (starters.length === 0) {
      needs.push({
        position: pos,
        priority: 'high',
        description: `No ${position} on roster`,
        currentBest: null,
        targetLevel: 'serviceable'
      })
      return
    }
    
    const avgStarterPoints = starters.reduce((sum, p) => sum + p.averagePoints, 0) / starters.length
    const currentBest = starters.sort((a, b) => b.averagePoints - a.averagePoints)[0]
    
    // Position-specific need analysis
    switch (pos) {
      case 'QB':
        if (avgStarterPoints < 16) {
          needs.push({
            position: pos,
            priority: 'high',
            description: 'Need significant QB upgrade',
            currentBest,
            targetLevel: 'solid'
          })
        } else if (players.length < 2) {
          needs.push({
            position: pos,
            priority: 'low',
            description: 'Need QB depth/backup',
            currentBest,
            targetLevel: 'serviceable'
          })
        }
        break
        
      case 'RB':
        if (avgStarterPoints < 12) {
          needs.push({
            position: pos,
            priority: 'high',
            description: 'RB production severely lacking',
            currentBest,
            targetLevel: 'solid'
          })
        } else if (depth < 1) {
          needs.push({
            position: pos,
            priority: 'medium',
            description: 'Need RB depth for injuries',
            currentBest,
            targetLevel: 'serviceable'
          })
        }
        break
        
      case 'WR':
        if (avgStarterPoints < 10) {
          needs.push({
            position: pos,
            priority: 'high',
            description: 'WR corps needs major help',
            currentBest,
            targetLevel: 'solid'
          })
        } else if (depth < 2) {
          needs.push({
            position: pos,
            priority: 'medium',
            description: 'Need more WR depth',
            currentBest,
            targetLevel: 'serviceable'
          })
        }
        break
        
      case 'TE':
        if (avgStarterPoints < 7) {
          needs.push({
            position: pos,
            priority: 'medium',
            description: 'TE position holding team back',
            currentBest,
            targetLevel: 'solid'
          })
        } else if (players.length < 2) {
          needs.push({
            position: pos,
            priority: 'low',
            description: 'Could use TE depth',
            currentBest,
            targetLevel: 'serviceable'
          })
        }
        break
    }
  })
  
  return needs.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 }
    return priorityOrder[b.priority] - priorityOrder[a.priority]
  })
}

/**
 * Generate trade suggestions between teams
 */
function generateTradeSuggestions(rosters: RosterAnalysis[]): TradeSuggestion[] {
  const suggestions: TradeSuggestion[] = []
  let suggestionId = 1
  
  // Compare each team with every other team
  for (let i = 0; i < rosters.length; i++) {
    for (let j = i + 1; j < rosters.length; j++) {
      const team1 = rosters[i]
      const team2 = rosters[j]
      
      // Find complementary needs and surpluses
      const team1Needs = identifyTradeNeeds(team1)
      const team2Needs = identifyTradeNeeds(team2)
      
      // Look for trades where team1's surplus matches team2's need and vice versa
      team1Needs.forEach(need1 => {
        const team2Surplus = findSurplusAtPosition(team2, need1.position)
        const matchingNeed2 = team2Needs.find(need => 
          hassurplus(team1, need.position) && need.priority !== 'low'
        )
        
        if (team2Surplus.length > 0 && matchingNeed2) {
          const team1Surplus = findSurplusAtPosition(team1, matchingNeed2.position)
          
          if (team1Surplus.length > 0) {
            // Create trade suggestion
            const suggestion = createTradeSuggestion(
              suggestionId++,
              team1,
              team2,
              team1Surplus.slice(0, 1), // Give 1 player
              team2Surplus.slice(0, 1), // Get 1 player
              need1,
              matchingNeed2
            )
            
            if (suggestion.fairnessScore > 60) { // Only suggest fair trades
              suggestions.push(suggestion)
            }
          }
        }
      })
    }
  }
  
  return suggestions
    .sort((a, b) => b.fairnessScore - a.fairnessScore)
    .slice(0, 10) // Return top 10 suggestions
}

/**
 * Find surplus players at a position
 */
function findSurplusAtPosition(roster: RosterAnalysis, position: string): PlayerData[] {
  const players = roster.positions[position as keyof typeof roster.positions] || []
  const starters = players.filter(p => p.isStarter)
  const bench = players.filter(p => !p.isStarter)
  
  // Consider non-starters as surplus, prioritize by points
  return bench
    .sort((a, b) => b.averagePoints - a.averagePoints)
    .filter(p => p.averagePoints > 5) // Only tradeable players
}

/**
 * Check if team has surplus at position
 */
function hassurplus(roster: RosterAnalysis, position: string): boolean {
  const players = roster.positions[position as keyof typeof roster.positions] || []
  const benchPlayers = players.filter(p => !p.isStarter)
  
  // Different positions have different surplus thresholds
  switch (position) {
    case 'QB': return benchPlayers.length > 0
    case 'RB': return benchPlayers.length > 1
    case 'WR': return benchPlayers.length > 2
    case 'TE': return benchPlayers.length > 0
    case 'K': return benchPlayers.length > 0
    case 'DST': return benchPlayers.length > 0
    default: return false
  }
}

/**
 * Create a trade suggestion
 */
function createTradeSuggestion(
  id: number,
  fromTeam: RosterAnalysis,
  toTeam: RosterAnalysis,
  fromPlayers: PlayerData[],
  toPlayers: PlayerData[],
  fromNeed: TradeNeed,
  toNeed: TradeNeed
): TradeSuggestion {
  const fromValue = fromPlayers.reduce((sum, p) => sum + p.averagePoints, 0)
  const toValue = toPlayers.reduce((sum, p) => sum + p.averagePoints, 0)
  
  // Calculate trade value (-1 to 1)
  const maxValue = Math.max(fromValue, toValue)
  const tradeValue = maxValue > 0 ? (toValue - fromValue) / maxValue : 0
  
  // Calculate fairness score (0-100)
  const valueDiff = Math.abs(fromValue - toValue)
  const avgValue = (fromValue + toValue) / 2
  const fairnessScore = avgValue > 0 ? Math.max(0, 100 - (valueDiff / avgValue) * 100) : 50
  
  // Generate reasoning
  const reasoning = `${fromTeam.teamName} needs ${fromNeed.position} help while having surplus ${toNeed.position}. ${toTeam.teamName} has the opposite situation.`
  
  // Determine recommendation
  let recommendation: 'accept' | 'decline' | 'consider'
  if (fairnessScore > 80) recommendation = 'accept'
  else if (fairnessScore > 60) recommendation = 'consider'
  else recommendation = 'decline'
  
  return {
    id: id.toString(),
    fromTeam: fromTeam.teamName,
    toTeam: toTeam.teamName,
    fromTeamPlayers: fromPlayers,
    toTeamPlayers: toPlayers,
    tradeValue,
    reasoning,
    benefitsFromTeam: [`Addresses ${fromNeed.position} weakness`, `Fills ${fromNeed.description}`],
    benefitsToTeam: [`Addresses ${toNeed.position} weakness`, `Fills ${toNeed.description}`],
    fairnessScore,
    recommendation
  }
}

/**
 * Main function to analyze trades for a league
 */
export function analyzeLeagueTrades(teams: ProcessedTeamData[]): TradeAnalysis {
  // Generate mock rosters for each team (in real implementation, this would come from ESPN)
  const rosters = teams.map(team => generateMockRoster(team.id, team.name))
  
  // Identify needs for each team
  const teamNeeds: Record<string, TradeNeed[]> = {}
  rosters.forEach(roster => {
    teamNeeds[roster.teamId] = identifyTradeNeeds(roster)
  })
  
  // Generate trade suggestions
  const tradeSuggestions = generateTradeSuggestions(rosters)
  
  // Analyze market conditions
  const marketAnalysis = analyzeMarket(rosters)
  
  return {
    teamNeeds,
    tradeSuggestions,
    marketAnalysis
  }
}

/**
 * Analyze market supply and demand
 */
function analyzeMarket(rosters: RosterAnalysis[]) {
  const positions = ['QB', 'RB', 'WR', 'TE'] as const
  
  return positions.map(position => {
    const allPlayers = rosters.flatMap(r => r.positions[position] || [])
    const availablePlayers = allPlayers.filter(p => !p.isStarter)
    const qualityPlayers = availablePlayers.filter(p => p.averagePoints > 8)
    
    // Determine supply
    let supply: 'abundant' | 'average' | 'scarce'
    if (qualityPlayers.length > rosters.length * 0.5) supply = 'abundant'
    else if (qualityPlayers.length > rosters.length * 0.25) supply = 'average'
    else supply = 'scarce'
    
    // Determine demand (count teams with needs at this position)
    const teamsWithNeeds = rosters.filter(roster => {
      const needs = identifyTradeNeeds(roster)
      return needs.some(need => need.position === position && need.priority !== 'low')
    }).length
    
    let demand: 'high' | 'medium' | 'low'
    if (teamsWithNeeds > rosters.length * 0.4) demand = 'high'
    else if (teamsWithNeeds > rosters.length * 0.2) demand = 'medium'
    else demand = 'low'
    
    return {
      position,
      supply,
      demand,
      topAvailable: availablePlayers
        .sort((a, b) => b.averagePoints - a.averagePoints)
        .slice(0, 5)
    }
  })
}