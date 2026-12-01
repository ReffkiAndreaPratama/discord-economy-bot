import {
  type Message,
  EmbedBuilder,
} from 'discord.js';
import { getUser, saveUser, getAllUsers } from '../utils/db.js';
import { formatCoins, formatDuration, randomBetween } from '../utils/format.js';
import { addXp, xpProgressBar, xpForLevel } from '../utils/xp.js';
import { config } from '../config.js';

export async function handleRpg(message: Message, cmd: string, args: string[]): Promise<boolean> {
  const guildId = message.guild!.id;
  const authorId = message.author.id;

  // ── profile ───────────────────────────────────────────────────────────────
  if (cmd === 'profile' || cmd === 'prof') {
    const target = message.mentions.users.first() ?? message.author;
    const user = getUser(guildId, target.id, target.username);

    const weaponItem = user.equipped.weapon
      ? config.shop.find(i => i.id === user.equipped.weapon)
      : null;
    const armorItem = user.equipped.armor
      ? config.shop.find(i => i.id === user.equipped.armor)
      : null;

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`⚔️ ${target.username}'s Profile`)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: '🏅 Class', value: user.class, inline: true },
        { name: '📊 Level', value: `${user.level}`, inline: true },
        { name: '✨ Total XP', value: `${user.totalXp}`, inline: true },
        { name: '❤️ HP', value: `${user.hp}/${user.maxHp}`, inline: true },
        { name: '⚔️ ATK', value: `${user.atk}${weaponItem ? ` (+${weaponItem.atk})` : ''}`, inline: true },
        { name: '🛡️ DEF', value: `${user.def}${armorItem ? ` (+${armorItem.def})` : ''}`, inline: true },
        { name: '💰 Coins', value: formatCoins(user.coins), inline: true },
        { name: '🗡️ Weapon', value: weaponItem?.name ?? 'None', inline: true },
        { name: '🛡️ Armor', value: armorItem?.name ?? 'None', inline: true },
        { name: '📈 XP Progress', value: xpProgressBar(user) },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── xp ────────────────────────────────────────────────────────────────────
  if (cmd === 'xp') {
    const target = message.mentions.users.first() ?? message.author;
    const user = getUser(guildId, target.id, target.username);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`✨ ${target.username}'s XP`)
      .addFields(
        { name: 'Level', value: `${user.level}`, inline: true },
        { name: 'Current XP', value: `${user.xp} / ${xpForLevel(user.level)}`, inline: true },
        { name: 'Total XP', value: `${user.totalXp}`, inline: true },
        { name: 'Progress', value: xpProgressBar(user) },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── rank ──────────────────────────────────────────────────────────────────
  if (cmd === 'rank') {
    const target = message.mentions.users.first() ?? message.author;
    const user = getUser(guildId, target.id, target.username);
    const all = getAllUsers(guildId).sort((a, b) => b.totalXp - a.totalXp);
    const rank = all.findIndex(u => u.id === target.id) + 1;

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`🏅 ${target.username}'s Rank`)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: 'Server Rank', value: `#${rank} / ${all.length}`, inline: true },
        { name: 'Level', value: `${user.level}`, inline: true },
        { name: 'Total XP', value: `${user.totalXp}`, inline: true },
        { name: 'Progress', value: xpProgressBar(user) },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── xpleaderboard ─────────────────────────────────────────────────────────
  if (cmd === 'xpleaderboard' || cmd === 'xplb') {
    const users = getAllUsers(guildId)
      .sort((a, b) => b.totalXp - a.totalXp)
      .slice(0, 10);

    if (users.length === 0) { await message.reply('No XP data yet!'); return true; }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = users.map((u, i) =>
      `${medals[i] ?? `**${i + 1}.**`} **${u.username}** — Lvl ${u.level} | ${u.totalXp} XP`
    );

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🏆 XP Leaderboard')
      .setDescription(lines.join('\n'));
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── battle ────────────────────────────────────────────────────────────────
  if (cmd === 'battle') {
    const target = message.mentions.users.first();
    if (!target || target.bot || target.id === authorId) {
      await message.reply('❌ Mention a valid user to battle.');
      return true;
    }

    const challenger = getUser(guildId, authorId, message.author.username);
    const remaining = (challenger.cooldowns['battle'] ?? 0) + config.cooldowns.battle - Date.now();
    if (remaining > 0) {
      await message.reply(`⏰ Battle cooldown: **${formatDuration(remaining)}**.`);
      return true;
    }

    const defender = getUser(guildId, target.id, target.username);

    // Calculate effective stats with equipment
    const getStats = (u: ReturnType<typeof getUser>) => {
      const weapon = u.equipped.weapon ? config.shop.find(i => i.id === u.equipped.weapon) : null;
      const armor = u.equipped.armor ? config.shop.find(i => i.id === u.equipped.armor) : null;
      return {
        atk: u.atk + (weapon?.atk ?? 0),
        def: u.def + (armor?.def ?? 0),
        hp: u.maxHp,
      };
    };

    const cStats = getStats(challenger);
    const dStats = getStats(defender);

    let cHp = cStats.hp;
    let dHp = dStats.hp;
    const log: string[] = [];

    for (let round = 1; round <= 10 && cHp > 0 && dHp > 0; round++) {
      const cDmg = Math.max(1, cStats.atk - dStats.def + randomBetween(-3, 3));
      const dDmg = Math.max(1, dStats.atk - cStats.def + randomBetween(-3, 3));
      dHp -= cDmg;
      cHp -= dDmg;
      log.push(`Round ${round}: ${message.author.username} deals **${cDmg}** | ${target.username} deals **${dDmg}**`);
    }

    const challengerWon = cHp > dHp;
    const prize = randomBetween(50, 200);

    if (challengerWon) {
      challenger.coins += prize;
      log.push(`\n🏆 **${message.author.username}** wins and earns ${formatCoins(prize)}!`);
    } else {
      defender.coins += prize;
      log.push(`\n🏆 **${target.username}** wins and earns ${formatCoins(prize)}!`);
    }

    const { leveledUp: cLU, newLevel: cNL } = addXp(challenger, 30);
    const { leveledUp: dLU, newLevel: dNL } = addXp(defender, 20);
    challenger.cooldowns['battle'] = Date.now();

    saveUser(guildId, challenger);
    saveUser(guildId, defender);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`⚔️ Battle: ${message.author.username} vs ${target.username}`)
      .setDescription(log.slice(-6).join('\n'))
      .addFields(
        { name: `${message.author.username} HP`, value: `${Math.max(0, cHp)}/${cStats.hp}`, inline: true },
        { name: `${target.username} HP`, value: `${Math.max(0, dHp)}/${dStats.hp}`, inline: true },
      );

    if (cLU) embed.addFields({ name: '⬆️ Level Up!', value: `${message.author.username} reached Level ${cNL}!` });
    if (dLU) embed.addFields({ name: '⬆️ Level Up!', value: `${target.username} reached Level ${dNL}!` });

    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── dungeon ───────────────────────────────────────────────────────────────
  if (cmd === 'dungeon') {
    const user = getUser(guildId, authorId, message.author.username);
    const remaining = (user.cooldowns['dungeon'] ?? 0) + config.cooldowns.dungeon - Date.now();
    if (remaining > 0) {
      await message.reply(`⏰ Dungeon cooldown: **${formatDuration(remaining)}**.`);
      return true;
    }

    const monster = config.monsters[Math.floor(Math.random() * config.monsters.length)];
    const weapon = user.equipped.weapon ? config.shop.find(i => i.id === user.equipped.weapon) : null;
    const armor = user.equipped.armor ? config.shop.find(i => i.id === user.equipped.armor) : null;
    const userAtk = user.atk + (weapon?.atk ?? 0);
    const userDef = user.def + (armor?.def ?? 0);

    let userHp = user.maxHp;
    let monHp = monster.hp;
    const log: string[] = [];

    for (let r = 1; r <= 20 && userHp > 0 && monHp > 0; r++) {
      const uDmg = Math.max(1, userAtk - monster.def + randomBetween(-2, 5));
      const mDmg = Math.max(1, monster.atk - userDef + randomBetween(-2, 3));
      monHp -= uDmg;
      userHp -= mDmg;
    }

    user.cooldowns['dungeon'] = Date.now();

    if (userHp > 0) {
      // Victory
      user.coins += monster.coins;
      const { leveledUp, newLevel } = addXp(user, monster.xp);

      // Random loot drop
      const lootChance = Math.random();
      let lootMsg = '';
      if (lootChance < 0.3) {
        const lootItems = config.shop.filter(i => i.type !== 'consumable');
        const loot = lootItems[Math.floor(Math.random() * lootItems.length)];
        const existing = user.inventory.find(i => i.id === loot.id);
        if (existing) existing.quantity++;
        else user.inventory.push({ id: loot.id, name: loot.name, type: loot.type, quantity: 1 });
        lootMsg = `\n🎁 Loot drop: **${loot.name}**!`;
      }

      saveUser(guildId, user);

      const embed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle(`🏰 Dungeon — Victory against ${monster.name}!`)
        .setDescription(`You defeated the **${monster.name}**!${lootMsg}`)
        .addFields(
          { name: '💰 Coins Earned', value: formatCoins(monster.coins), inline: true },
          { name: '✨ XP Earned', value: `${monster.xp} XP`, inline: true },
          { name: '❤️ HP Remaining', value: `${Math.max(0, userHp)}/${user.maxHp}`, inline: true },
        );
      if (leveledUp) embed.addFields({ name: '⬆️ Level Up!', value: `You reached Level **${newLevel}**!` });
      await message.reply({ embeds: [embed] });
    } else {
      // Defeat — lose some coins
      const fine = Math.floor(user.coins * 0.1);
      user.coins = Math.max(0, user.coins - fine);
      saveUser(guildId, user);

      const embed = new EmbedBuilder()
        .setColor(0xff0000)
        .setTitle(`🏰 Dungeon — Defeated by ${monster.name}!`)
        .setDescription(`You were slain by the **${monster.name}** and lost ${formatCoins(fine)}!`)
        .addFields({ name: '💰 Remaining Coins', value: formatCoins(user.coins) });
      await message.reply({ embeds: [embed] });
    }
    return true;
  }

  // ── equip ─────────────────────────────────────────────────────────────────
  if (cmd === 'equip') {
    const itemId = args[0]?.toLowerCase();
    if (!itemId) { await message.reply('❌ Usage: `$equip <item_id>`'); return true; }

    const user = getUser(guildId, authorId, message.author.username);
    const invItem = user.inventory.find(i => i.id === itemId);
    if (!invItem) {
      await message.reply(`❌ You don't have **${itemId}** in your inventory.`);
      return true;
    }

    const shopItem = config.shop.find(i => i.id === itemId);
    if (!shopItem || shopItem.type === 'consumable') {
      await message.reply(`❌ That item cannot be equipped.`);
      return true;
    }

    const slot = shopItem.type as 'weapon' | 'armor' | 'accessory';
    const prevEquipped = user.equipped[slot];
    user.equipped[slot] = itemId;
    saveUser(guildId, user);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('⚔️ Item Equipped')
      .setDescription(`You equipped **${shopItem.name}**${prevEquipped ? ` (replaced ${prevEquipped})` : ''}.`)
      .addFields(
        { name: '⚔️ ATK Bonus', value: `+${shopItem.atk}`, inline: true },
        { name: '🛡️ DEF Bonus', value: `+${shopItem.def}`, inline: true },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── craft ─────────────────────────────────────────────────────────────────
  if (cmd === 'craft') {
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🔨 Crafting')
      .setDescription('Combine 2 potions → 1 Mega Potion (+100 HP in battle)\nCombine 2 daggers → 1 Sword\nCombine 2 shields → 1 Armor')
      .setFooter({ text: 'Usage: $craft <recipe_id> | recipes: mega_potion, sword, armor' });

    const recipe = args[0]?.toLowerCase();
    const user = getUser(guildId, authorId, message.author.username);

    const craft = (ingredients: Array<{ id: string; qty: number }>, result: { id: string; name: string; type: string }) => {
      for (const ing of ingredients) {
        const item = user.inventory.find(i => i.id === ing.id);
        if (!item || item.quantity < ing.qty) return false;
      }
      for (const ing of ingredients) {
        const item = user.inventory.find(i => i.id === ing.id)!;
        item.quantity -= ing.qty;
        if (item.quantity <= 0) user.inventory = user.inventory.filter(i => i.id !== ing.id);
      }
      const existing = user.inventory.find(i => i.id === result.id);
      if (existing) existing.quantity++;
      else user.inventory.push({ ...result, quantity: 1 });
      return true;
    };

    const recipes: Record<string, { ingredients: Array<{ id: string; qty: number }>; result: { id: string; name: string; type: string } }> = {
      mega_potion: { ingredients: [{ id: 'potion', qty: 2 }], result: { id: 'mega_potion', name: '🧪 Mega Potion', type: 'consumable' } },
      sword: { ingredients: [{ id: 'dagger', qty: 2 }], result: { id: 'sword', name: '⚔️ Sword', type: 'weapon' } },
      armor: { ingredients: [{ id: 'shield', qty: 2 }], result: { id: 'armor', name: '🪖 Armor', type: 'armor' } },
    };

    if (!recipe || !recipes[recipe]) {
      await message.reply({ embeds: [embed] });
      return true;
    }

    const r = recipes[recipe];
    if (craft(r.ingredients, r.result)) {
      saveUser(guildId, user);
      await message.reply(`✅ Crafted **${r.result.name}** successfully!`);
    } else {
      await message.reply(`❌ You don't have the required ingredients for **${recipe}**.`);
    }
    return true;
  }

  return false;
}
