import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR ?? join(__dirname, '../../data');

if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

export interface UserData {
  id: string;
  username: string;
  coins: number;
  bank: number;
  xp: number;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  class: string;
  inventory: InventoryItem[];
  equipped: { weapon?: string; armor?: string; accessory?: string };
  cooldowns: Record<string, number>;
  dailyStreak: number;
  lastDailyDate: string;
  totalXp: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  type: string;
  quantity: number;
}

export interface GuildData {
  id: string;
  xpChannel?: string;
}

function readJson<T>(file: string): T {
  const path = join(DATA_DIR, file);
  if (!existsSync(path)) return {} as T;
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as T;
  } catch {
    return {} as T;
  }
}

function writeJson<T>(file: string, data: T): void {
  writeFileSync(join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

function defaultUser(id: string, username: string): UserData {
  return {
    id,
    username,
    coins: 0,
    bank: 0,
    xp: 0,
    level: 1,
    hp: 100,
    maxHp: 100,
    atk: 10,
    def: 5,
    class: 'Warrior',
    inventory: [],
    equipped: {},
    cooldowns: {},
    dailyStreak: 0,
    lastDailyDate: '',
    totalXp: 0,
  };
}

export function getUser(guildId: string, userId: string, username = 'Unknown'): UserData {
  const db = readJson<Record<string, Record<string, UserData>>>('users.json');
  if (!db[guildId]) db[guildId] = {};
  if (!db[guildId][userId]) db[guildId][userId] = defaultUser(userId, username);
  const user = db[guildId][userId];
  // ensure all fields exist for older entries
  if (!user.bank) user.bank = 0;
  if (!user.inventory) user.inventory = [];
  if (!user.equipped) user.equipped = {};
  if (!user.cooldowns) user.cooldowns = {};
  if (!user.dailyStreak) user.dailyStreak = 0;
  if (!user.lastDailyDate) user.lastDailyDate = '';
  if (!user.totalXp) user.totalXp = 0;
  if (!user.hp) user.hp = 100;
  if (!user.maxHp) user.maxHp = 100;
  if (!user.atk) user.atk = 10;
  if (!user.def) user.def = 5;
  if (!user.class) user.class = 'Warrior';
  return user;
}

export function saveUser(guildId: string, user: UserData): void {
  const db = readJson<Record<string, Record<string, UserData>>>('users.json');
  if (!db[guildId]) db[guildId] = {};
  db[guildId][user.id] = user;
  writeJson('users.json', db);
}

export function getAllUsers(guildId: string): UserData[] {
  const db = readJson<Record<string, Record<string, UserData>>>('users.json');
  if (!db[guildId]) return [];
  return Object.values(db[guildId]);
}

export function getGuild(guildId: string): GuildData {
  const db = readJson<Record<string, GuildData>>('guilds.json');
  if (!db[guildId]) db[guildId] = { id: guildId };
  return db[guildId];
}

export function saveGuild(guild: GuildData): void {
  const db = readJson<Record<string, GuildData>>('guilds.json');
  db[guild.id] = guild;
  writeJson('guilds.json', db);
}
