# Fantasy NFL Standings Simulator

A fantasy football analysis tool that reveals true team strength by simulating what standings would look like if every team played against every other team each week.

**Experience Qualities**: 
1. **Analytical** - Provides deep statistical insights that go beyond surface-level standings
2. **Revealing** - Uncovers hidden patterns and true team performance through comprehensive matchup analysis  
3. **Trustworthy** - Uses real ESPN league data to generate credible, actionable fantasy insights

**Complexity Level**: Light Application (multiple features with basic state)
- Handles ESPN API integration, data processing, and interactive results display with persistent league storage

## Essential Features

**ESPN League Import**
- Functionality: Accepts ESPN league ID input and fetches complete season data
- Purpose: Connects to real fantasy data for authentic analysis
- Trigger: User enters league ID in input field and clicks "Analyze League"
- Progression: Input validation → API call → Data parsing → Success confirmation
- Success criteria: League name, teams, and weekly scores are successfully loaded

**All-Play Standings Calculator**
- Functionality: Calculates win-loss record for each team against every opponent each week
- Purpose: Shows true team strength by eliminating schedule luck
- Trigger: Automatically runs after league data is loaded
- Progression: Raw scores → Weekly matchup matrix → Win/loss calculations → Aggregated standings
- Success criteria: Each team shows traditional record vs. all-play record with difference highlighted

**Interactive Results Display**
- Functionality: Shows sortable table with team rankings, records, and performance metrics
- Purpose: Makes complex data digestible and actionable for fantasy decisions
- Trigger: After calculations complete
- Progression: Data formatting → Table rendering → Sort controls → Detailed tooltips
- Success criteria: Users can sort by different metrics and understand performance gaps

**League Persistence**
- Functionality: Saves analyzed leagues for quick re-access
- Purpose: Eliminates need to re-enter league IDs for regular analysis
- Trigger: Successful league analysis
- Progression: Data storage → Quick access buttons → Re-analysis capability
- Success criteria: Previously analyzed leagues load instantly from storage

## Edge Case Handling

- **Invalid League ID**: Clear error message with format examples and troubleshooting tips
- **Private Leagues**: Guidance on making leagues public or alternative access methods
- **Incomplete Season**: Handles partial season data and clearly indicates weeks analyzed
- **API Failures**: Graceful degradation with retry options and offline mode suggestions
- **Large Leagues**: Performance optimization for 12+ team leagues with complex calculations

## Design Direction

The design should feel analytical and professional like ESPN's own fantasy tools, with clean data visualization that builds confidence in the insights while remaining approachable for casual fantasy players.

## Color Selection

Triadic color scheme using fantasy football's traditional colors to feel familiar and authoritative.

- **Primary Color**: Deep NFL Blue (#013369) - Communicates authority and professional sports analysis
- **Secondary Colors**: Charcoal Gray (#2D3748) for data tables and neutral backgrounds  
- **Accent Color**: Bright Green (#10B981) - Highlights positive performance and key insights
- **Foreground/Background Pairings**: 
  - Background (White #FFFFFF): Charcoal text (#2D3748) - Ratio 8.2:1 ✓
  - Primary (NFL Blue #013369): White text (#FFFFFF) - Ratio 12.1:1 ✓  
  - Secondary (Charcoal #2D3748): White text (#FFFFFF) - Ratio 9.8:1 ✓
  - Accent (Bright Green #10B981): White text (#FFFFFF) - Ratio 4.9:1 ✓

## Font Selection

Use Inter for its excellent readability in data-heavy interfaces and professional appearance that matches ESPN's design language.

- **Typographic Hierarchy**: 
  - H1 (Page Title): Inter Bold/32px/tight letter spacing
  - H2 (Section Headers): Inter Semibold/24px/normal spacing  
  - H3 (Team Names): Inter Medium/18px/normal spacing
  - Body (Data/Records): Inter Regular/16px/relaxed spacing
  - Caption (Metadata): Inter Regular/14px/normal spacing

## Animations

Subtle data-focused animations that help users track changes and understand relationships without distracting from analysis.

- **Purposeful Meaning**: Loading states show data processing progress, hover effects reveal additional context
- **Hierarchy of Movement**: Table sorting gets smooth transitions, new data loads with gentle fades

## Component Selection

- **Components**: Card for league info display, Table for standings, Input for league ID, Button for actions, Badge for win-loss records, Skeleton for loading states
- **Customizations**: Custom data table with sortable headers, specialized team comparison components
- **States**: Buttons show loading spinners during API calls, inputs highlight validation errors, tables indicate sort direction
- **Icon Selection**: Trophy for winners, TrendingUp/Down for performance, Search for league lookup, BarChart for analytics
- **Spacing**: Consistent 4-unit spacing (16px) between major sections, 2-unit (8px) for related items
- **Mobile**: Single-column layout on mobile with horizontally scrollable tables, simplified metrics display