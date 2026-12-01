import { type Client, type Message, EmbedBuilder } from 'discord.js';
import { getUser, saveUser, type UserData } from './db.js';
import { config } from '../config.js';

export function xpForLevel(level: number): number {
  return level * 100;
}

export function addXp(user: UserData, amount: number): { leveledUp: boolean; newLevel: number } {
  user.xp += amount;
  user.totalXp += amount;
  let leveledUp = false;

  while (user.xp >= xpForLevel(user.level)) {
    user.xp -= xpForLevel(user.level);
    user.level += 1;
    leveledUp = true;
    // Stat boost on level up
    user.maxHp += 10;
    user.hp = user.maxHp;
    user.atk += 2;
    user.def += 1;
  }

  return { leveledUp, newLevel: user.level };
}

export async function handleXpGain(message: Message, client: Client): Promise<void> {
  if (!message.guild || message.author.bot) return;

  const guildId = message.guild.id;
  const userId = message.author.id;
  const user = getUser(guildId, userId, message.author.username);

  const now = Date.now();
  const lastXp = user.cooldowns['xp'] ?? 0;
  if (now - lastXp < config.cooldowns.xp) return;

  user.cooldowns['xp'] = now;
  const xpGain = Math.floor(Math.random() * 11) + 5; // 5–15
  const { leveledUp, newLevel } = addXp(user, xpGain);
  saveUser(guildId, user);

  if (leveledUp) {
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('⬆️ Level Up!')
      .setDescription(`${message.author} leveled up to **Level ${newLevel}**!`)
      .addFields(
        { name: '❤️ Max HP', value: `${user.maxHp}`, inline: true },
        { name: '⚔️ ATK', value: `${user.atk}`, inline: true },
        { name: '🛡️ DEF', value: `${user.def}`, inline: true },
      )
      .setFooter({ text: `Next level: ${xpForLevel(newLevel)} XP needed` });

    await message.channel.send({ embeds: [embed] });

    // Award milestone coins
    const milestones: Record<number, number> = { 10: 2000, 25: 5000, 50: 10000, 100: 25000 };
    if (milestones[newLevel]) {
      user.coins += milestones[newLevel];
      saveUser(guildId, user);
      await message.channel.send(`🎉 ${message.author} reached **Level ${newLevel}** milestone and earned **${milestones[newLevel]}** coins!`);
    }
  }
}

export function xpProgressBar(user: UserData): string {
  const needed = xpForLevel(user.level);
  const pct = Math.floor((user.xp / needed) * 20);
  const bar = '█'.repeat(pct) + '░'.repeat(20 - pct);
  return `[${bar}] ${user.xp}/${needed} XP`;
}
