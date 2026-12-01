# 🤖 Economy & Game Bot

A full-featured Discord Economy + RPG + Games bot built with TypeScript and discord.js v14.

## Features

### 💰 Economy
| Command | Description |
|---|---|
| `$balance [@user]` | View wallet & bank balance |
| `$work` | Earn 100-500 coins (1h cooldown) |
| `$daily` | 1000 coins + streak bonus (24h cooldown) |
| `$weekly` | 5000 coins (7d cooldown) |
| `$transfer @user <amount>` | Send coins to another user |
| `$rob @user` | 50% chance to steal coins (2h cooldown) |
| `$deposit <amount\|all>` | Deposit coins to bank |
| `$withdraw <amount\|all>` | Withdraw coins from bank |
| `$leaderboard` | Top 10 richest members |
| `$shop` | View item shop |
| `$buy <item_id>` | Buy an item |
| `$inventory [@user]` | View inventory |

### 🎮 Games
| Command | Description |
|---|---|
| `$slots <bet>` | 3-reel slot machine with 6 symbols |
| `$blackjack <bet>` | Blackjack with Hit/Stand buttons |
| `$coinflip <bet> <heads/tails>` | Flip a coin |
| `$roulette <bet> <num/red/black/even/odd>` | Roulette wheel |
| `$trivia` | Answer a question for 200 coins |
| `$hangman` | Guess the word (3 lives) |

### ⚔️ RPG
| Command | Description |
|---|---|
| `$profile [@user]` | View RPG profile (level, HP, ATK, DEF) |
| `$xp [@user]` | XP progress bar |
| `$rank [@user]` | Server rank by XP |
| `$xpleaderboard` | Top 10 by XP |
| `$battle @user` | PvP duel |
| `$dungeon` | Fight a random monster, earn loot |
| `$equip <item_id>` | Equip weapon/armor from inventory |
| `$craft` | Craft items from recipes |

### 😂 Fun
| Command | Description |
|---|---|
| `$meme` | Random meme template |
| `$rate <text>` | Rate anything 0-100% |
| `$ship @user1 @user2` | Compatibility meter |
| `$8ball <question>` | Magic 8 ball |
| `$choose a \| b \| c` | Pick randomly |
| `$reverse <text>` | Reverse text |
| `$mock <text>` | SpongeBob mocking text |
| `$uwuify <text>` | Convert text to UwU |

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env and add your DISCORD_TOKEN
   ```

3. **Run in development:**
   ```bash
   npm run dev
   ```

4. **Build & run in production:**
   ```bash
   npm run build
   npm start
   ```

## Bot Permissions
The bot requires these Discord permissions:
- Read Messages / View Channels
- Send Messages
- Embed Links
- Read Message History
- Use External Emojis

Enable **Message Content Intent** in the Discord Developer Portal.

## Data Storage
All user data is stored in `data/users.json` and `data/guilds.json`. No external database required.

## XP System
- Earn 5-15 XP per message (1 minute cooldown)
- Each level requires `level × 100` XP
- Leveling up increases Max HP (+10), ATK (+2), DEF (+1)
- Milestone coins: Level 10 (2000), 25 (5000), 50 (10000), 100 (25000)

## Configuration
Edit `src/config.ts` to customize:
- Cooldown durations
- Shop items and prices
- Monster stats
- Level role names
