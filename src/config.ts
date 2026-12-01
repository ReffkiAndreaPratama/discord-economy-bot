import 'dotenv/config';

export const config = {
  token: process.env.DISCORD_TOKEN ?? '',
  prefix: process.env.PREFIX ?? '$',
  ownerId: process.env.OWNER_ID ?? '929300913137549363',
  embedColor: 0x57f287 as number,
  cooldowns: {
    work: 60 * 60 * 1000,       // 1 hour
    daily: 24 * 60 * 60 * 1000, // 24 hours
    weekly: 7 * 24 * 60 * 60 * 1000, // 7 days
    rob: 2 * 60 * 60 * 1000,    // 2 hours
    xp: 60 * 1000,              // 1 minute
    dungeon: 10 * 60 * 1000,    // 10 minutes
    battle: 5 * 60 * 1000,      // 5 minutes
  },
  shop: [
    { id: 'shield', name: '🛡️ Shield', price: 500, description: 'Reduces damage in battles', type: 'armor', atk: 0, def: 10 },
    { id: 'sword', name: '⚔️ Sword', price: 800, description: 'Increases attack power', type: 'weapon', atk: 15, def: 0 },
    { id: 'potion', name: '🧪 Health Potion', price: 200, description: 'Restores 50 HP in battle', type: 'consumable', atk: 0, def: 0 },
    { id: 'bow', name: '🏹 Bow', price: 600, description: 'Ranged attack weapon', type: 'weapon', atk: 10, def: 0 },
    { id: 'armor', name: '🪖 Armor', price: 1000, description: 'Heavy defense gear', type: 'armor', atk: 0, def: 20 },
    { id: 'amulet', name: '📿 Amulet', price: 1500, description: 'Magic power amulet', type: 'accessory', atk: 5, def: 5 },
    { id: 'dagger', name: '🗡️ Dagger', price: 400, description: 'Quick attack dagger', type: 'weapon', atk: 8, def: 0 },
    { id: 'cloak', name: '🧥 Cloak', price: 700, description: 'Stealth cloak', type: 'armor', atk: 0, def: 15 },
  ],
  levelRoles: [
    { level: 10, name: 'Novice' },
    { level: 25, name: 'Apprentice' },
    { level: 50, name: 'Expert' },
    { level: 100, name: 'Master' },
  ],
  monsters: [
    { name: 'Goblin', hp: 50, atk: 10, def: 5, xp: 20, coins: 50 },
    { name: 'Orc', hp: 100, atk: 20, def: 10, xp: 50, coins: 120 },
    { name: 'Dragon', hp: 300, atk: 50, def: 30, xp: 200, coins: 500 },
    { name: 'Skeleton', hp: 70, atk: 15, def: 8, xp: 30, coins: 80 },
    { name: 'Troll', hp: 150, atk: 30, def: 20, xp: 100, coins: 250 },
    { name: 'Witch', hp: 80, atk: 35, def: 5, xp: 60, coins: 150 },
    { name: 'Vampire', hp: 120, atk: 40, def: 15, xp: 90, coins: 200 },
  ],
};
