# Fantasy NFL Standings Simulator

A fantasy football analysis tool that reveals true team strength by simulating what standings would look like if every team played against every other team each week.

## 🏈 What It Does

- **All-Play Analysis**: Calculate what each team's record would be if they played every opponent each week instead of just one
- **Strength of Schedule**: Analyze opponent difficulty based on average scoring and win rates
- **Head-to-Head Matrix**: Complete breakdown of every team's record against every other team
- **Weekly Breakdown**: View all-play records for individual weeks or season totals
- **Trade Analysis**: Evaluate potential trades based on team performance metrics
- **League Persistence**: Save analyzed leagues for quick re-access

## 🚀 Features

- **ESPN League Integration**: Connect directly to your ESPN Fantasy Football league using your league ID
- **Real-Time Data**: Uses live ESPN API data for accurate analysis
- **Interactive Results**: Sortable tables with multiple performance metrics
- **Professional Design**: Clean, sports-analytics style interface with data visualization
- **Mobile Responsive**: Works on desktop and mobile devices

## 📊 Key Insights

- **Reveal Schedule Luck**: See which teams are truly strong vs. those benefiting from easy matchups
- **True Performance**: All-play records eliminate the randomness of weekly opponent selection
- **Opponent Analysis**: Understand which teams have faced the toughest competition
- **Weekly Trends**: Track performance consistency across individual weeks

## 🛠️ Getting Started

### Prerequisites
- Node.js 18+ and npm
- A public ESPN Fantasy Football league (private leagues not supported)

### Installation
```bash
npm install
npm run dev
```

### Usage
1. Find your ESPN League ID from your league URL (the number after `leagueId=`)
2. Ensure your league is set to "Public" in ESPN settings
3. Enter your League ID and season year
4. Click "Analyze League" to see your all-play standings

### Finding Your League ID
- Go to your ESPN Fantasy Football league page
- Look at the URL: `fantasy.espn.com/football/league?leagueId=**123456789**`
- The League ID is the long number after `leagueId=`

### Making Your League Public
1. Go to League Settings → Basic Settings
2. Change "Make League Viewable to Public" to "Yes"

## 🎯 Why All-Play Matters

Traditional fantasy standings depend heavily on weekly matchup luck. A team might score the second-highest points in a week but still lose if they face the highest-scoring team. All-play records eliminate this randomness by showing how teams would perform against all opponents each week, revealing true team strength independent of schedule luck.

## 📈 Understanding the Analysis

- **All-Play Record**: Wins/losses if playing every team each week
- **Difference**: Gap between actual record and all-play record (positive = unlucky, negative = lucky)
- **Strength of Schedule**: Difficulty rating based on opponent quality
- **SOS Rank**: Comparative schedule difficulty ranking

## 🔧 Built With

- React 19 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- Radix UI components
- ESPN Fantasy Football API
- D3.js for data visualization

## ⚠️ Important Notes

- Only **public** ESPN leagues are supported (private leagues require authentication)
- Real-time data may have slight delays depending on ESPN API availability
- Analysis accuracy depends on completed weeks of data

## 📄 License

Licensed under the MIT License.