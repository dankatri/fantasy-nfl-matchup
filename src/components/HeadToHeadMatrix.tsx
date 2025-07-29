import { ProcessedTeamData, HeadToHeadRecord } from "@/services/espnApi"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface HeadToHeadMatrixProps {
  teams: ProcessedTeamData[]
}

export function HeadToHeadMatrix({ teams }: HeadToHeadMatrixProps) {
  // Sort teams by name for consistent ordering
  const sortedTeams = [...teams].sort((a, b) => a.name.localeCompare(b.name))

  const getH2HRecord = (teamA: ProcessedTeamData, teamB: ProcessedTeamData): HeadToHeadRecord | null => {
    if (teamA.id === teamB.id) return null
    return teamA.headToHeadRecords[teamB.id] || null
  }

  const formatRecord = (record: HeadToHeadRecord): string => {
    if (record.wins === 0 && record.losses === 0 && record.ties === 0) {
      return "-"
    }
    return `${record.wins}-${record.losses}${record.ties > 0 ? `-${record.ties}` : ''}`
  }

  const getRecordVariant = (record: HeadToHeadRecord | null, teamA: ProcessedTeamData, teamB: ProcessedTeamData) => {
    if (!record || (record.wins === 0 && record.losses === 0 && record.ties === 0)) {
      return "outline"
    }
    
    if (record.wins > record.losses) {
      return "default" // Winning record
    } else if (record.losses > record.wins) {
      return "destructive" // Losing record
    } else {
      return "secondary" // Even record
    }
  }

  const formatPointsDifference = (record: HeadToHeadRecord): string => {
    if (record.pointsFor === 0 && record.pointsAgainst === 0) return ""
    const diff = record.pointsFor - record.pointsAgainst
    return diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground space-y-1">
        <p><strong>How to read this matrix:</strong></p>
        <p>• Each cell shows Team A's record against Team B (wins-losses-ties)</p>
        <p>• Green badges indicate winning records, red indicates losing records</p>
        <p>• Point differential shows total scoring advantage/disadvantage in matchups</p>
        <p>• Dash (-) indicates teams haven't played each other yet</p>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 bg-background z-10 min-w-[200px]">
                <div className="font-semibold">vs →</div>
                <div className="text-xs text-muted-foreground">Team ↓</div>
              </TableHead>
              {sortedTeams.map(team => (
                <TableHead key={team.id} className="text-center min-w-[120px] p-2">
                  <div className="text-xs font-medium leading-tight">
                    {team.name.length > 15 ? `${team.name.substring(0, 15)}...` : team.name}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTeams.map(rowTeam => (
              <TableRow key={rowTeam.id}>
                <TableCell className="sticky left-0 bg-background z-10 font-medium min-w-[200px] p-2">
                  <div className="space-y-1">
                    <div className="font-medium text-sm">
                      {rowTeam.name}
                    </div>
                    {rowTeam.ownerName && (
                      <div className="text-xs text-muted-foreground">
                        {rowTeam.ownerName}
                      </div>
                    )}
                  </div>
                </TableCell>
                {sortedTeams.map(colTeam => {
                  const record = getH2HRecord(rowTeam, colTeam)
                  const variant = getRecordVariant(record, rowTeam, colTeam)
                  
                  if (rowTeam.id === colTeam.id) {
                    return (
                      <TableCell key={colTeam.id} className="text-center p-2">
                        <div className="bg-muted rounded px-2 py-1 text-xs text-muted-foreground">
                          SELF
                        </div>
                      </TableCell>
                    )
                  }

                  return (
                    <TableCell key={colTeam.id} className="text-center p-2">
                      <div className="space-y-1">
                        <Badge variant={variant} className="text-xs">
                          {record ? formatRecord(record) : "-"}
                        </Badge>
                        {record && record.pointsFor > 0 && (
                          <div className="text-xs text-muted-foreground font-mono">
                            {formatPointsDifference(record)}
                          </div>
                        )}
                      </div>
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-muted-foreground pt-4 border-t">
        <div className="space-y-1">
          <p className="font-medium text-foreground">Legend:</p>
          <div className="flex items-center gap-2">
            <Badge variant="default" className="text-xs">2-1</Badge>
            <span>Winning record</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="text-xs">1-2</Badge>
            <span>Losing record</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">1-1</Badge>
            <span>Even record</span>
          </div>
        </div>
        
        <div className="space-y-1">
          <p className="font-medium text-foreground">Point Differential:</p>
          <p>Shows total points for vs against in all matchups</p>
          <p>Positive numbers = outscored opponent</p>
          <p>Negative numbers = was outscored</p>
        </div>
        
        <div className="space-y-1">
          <p className="font-medium text-foreground">Usage Tips:</p>
          <p>• Compare any two teams' head-to-head history</p>
          <p>• Identify consistent matchup advantages</p>
          <p>• See which teams dominate specific opponents</p>
        </div>
      </div>
    </div>
  )
}