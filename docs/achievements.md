# Achievement System
**Version**: 1.0  
**Date**: 2025-01-XX

---

## Overview
20 achievements across 4 categories: Farming, Trading, Social, Mandarin Learning

---

## Achievement Definitions

### Farming Achievements 🌾

| ID | Name | Description | Icon | Requirement |
|----|------|-------------|------|-------------|
| farm_first_harvest | First Harvest | Harvest your first crop | 🌱 | 1 harvest |
| farm_10_harvests | Green Thumb | Harvest 10 crops | 🌿 | 10 harvests |
| farm_100_harvests | Harvest Master | Harvest 100 crops | 🌾 | 100 harvests |
| farm_level_10 | Rising Farmer | Reach farm level 10 | ⭐ | Level 10 |
| farm_level_25 | Veteran Farmer | Reach farm level 25 | 🌟 | Level 25 |
| farm_all_crops | Crop Collector | Plant all crop types | 📦 | All crops |
| farm_perfect_streak | Perfect Day | Complete all daily quests | 💯 | 7 day streak |

### Trading Achievements 💰

| ID | Name | Description | Icon | Requirement |
|----|------|-------------|------|-------------|
| trade_first_sale | First Sale | Sell your first item | 💵 | 1 sale |
| trade_1000_gold | Gold Digger | Earn 1,000 gold | 🪙 | 1k gold earned |
| trade_10000_gold | Gold Rush | Earn 10,000 gold | 💎 | 10k gold earned |
| trade_50_sales | Merchant | Complete 50 sales | 🏪 | 50 sales |
| trade_legendary_item | Legendary Trader | Buy a legendary item | 👑 | Legendary purchase |

### Social Achievements 🤝

| ID | Name | Description | Icon | Requirement |
|----|------|-------------|------|-------------|
| social_first_friend | New Friend | Add your first friend | 👋 | 1 friend |
| social_5_friends | Popular | Have 5 friends | 👥 | 5 friends |
| social_high_five | High Five! | Give a high five | ✋ | 1 high five |
| social_duet | Duet Partner | Complete a duet | 🎵 | 1 duet |
| social_gift | Generous | Send a gift | 🎁 | 1 gift sent |

### Mandarin Learning Achievements 📚

| ID | Name | Description | Icon | Requirement |
|----|------|-------------|------|-------------|
| mandarin_first_word | First Word | Learn your first word | 📝 | 1 word |
| mandarin_100_words | Word Collector | Learn 100 words | 📖 | 100 words |
| mandarin_500_words | Vocabulary Master | Learn 500 words | 🎓 | 500 words |
| mandarin_lesson_10 | Student | Complete 10 lessons | 🎯 | 10 lessons |
| mandarin_lesson_50 | Scholar | Complete 50 lessons | 🏆 | 50 lessons |
| mandarin_perfect_quiz | Quiz Master | Score 100% on a quiz | ⭐ | Perfect quiz |
| mandarin_streak_7 | Week Warrior | 7-day learning streak | 🔥 | 7 day streak |

---

## Badge Visual Design

### Badge Sizes
- **Small**: 24px (list items)
- **Medium**: 48px (cards)
- **Large**: 64px (profile, showcase)

### Badge States
- **Locked**: Grayscale, 50% opacity
- **Unlocked**: Full color, glow effect
- **Progress**: Partial fill for multi-step achievements

### Badge Animation
- **Unlock**: Scale 0→1.5→1.0 (spring) + sparkle burst
- **Hover**: Scale 1.1 + tooltip
- **Progress**: Fill animation left-to-right

---

## Implementation

### Storage
```javascript
// localStorage key
'hh-achievements-v1'

// Structure
{
  "pid": {
    "farm_first_harvest": { "unlocked": true, "unlockedAt": 1234567890 },
    "farm_10_harvests": { "unlocked": true, "unlockedAt": 1234567891 },
    "farm_100_harvests": { "unlocked": false, "progress": 45 }
  }
}
```

### API
```javascript
// Check if achievement is unlocked
isUnlocked(pid, achievementId) -> boolean

// Get progress (0-100)
getProgress(pid, achievementId) -> number

// Unlock achievement
unlock(pid, achievementId) -> { success, achievement }

// Get all achievements for player
getPlayerAchievements(pid) -> { unlocked: [], locked: [] }
```

### UI Components

#### Achievement Card
```
┌─────────────────────────────┐
│ [Badge Icon] Achievement    │
│ ───────────────────────────── │
│ Description text             │
│ Progress: ▓▓▓▓▓▓░░░ 60%    │
│ Reward: +100 XP             │
└─────────────────────────────┘
```

#### Profile Showcase
- Display top 6 unlocked achievements
- "View All" button → full list
- Filter by category (Farming/Trading/Social/Mandarin)

---

## Reward System

### XP Rewards
- Common: 50 XP
- Rare: 100 XP
- Epic: 200 XP
- Legendary: 500 XP

### Bonus Rewards
- Exclusive cosmetic items
- Title badges
- Profile frames
- Special effects

---

## Analytics

### Track
- Achievement unlock rate
- Time to unlock (by category)
- Most/least popular achievements
- Player retention correlation

### Goals
- 30% of players unlock ≥5 achievements in first week
- 10% of players unlock ≥15 achievements in first month
- Achievement completion rate >40%

---

## Future Expansions

### Seasonal Achievements
- Spring Festival: Lantern Festival tasks
- Summer: Beach party tasks
- Autumn: Harvest festival tasks
- Winter: Snow activities

### Multiplayer Achievements
- Co-op farming milestones
- Community goals
- Guild achievements

### Hidden Achievements
- Secret unlock conditions
- Easter eggs
- Special rewards
