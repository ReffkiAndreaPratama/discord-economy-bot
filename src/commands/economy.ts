import {
  type Message,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { getUser, saveUser, getAllUsers } from '../utils/db.js';
import { formatCoins, formatDuration, randomBetween } from '../utils/format.js';
import { config } from '../config.js';

function checkCooldown(user: ReturnType<typeof getUser>, key: string, durationMs: number): number {
  const last = user.cooldowns[key] ?? 0;
  const remaining = durationMs - (Date.now() - last);
  return remaining > 0 ? remaining : 0;
}

export async function handleEconomy(message: Message, cmd: string, args: string[]): Promise<boolean> {
  const guildId = message.guild!.id;
  const authorId = message.author.id;

  // ── balance ──────────────────────────────────────────────────────────────
  if (cmd === 'balance' || cmd === 'bal') {
    const target = message.mentions.users.first() ?? message.author;
    const user = getUser(guildId, target.id, target.username);
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`💰 Balance — ${target.username}`)
      .addFields(
        { name: 'Wallet', value: formatCoins(user.coins), inline: true },
        { name: 'Bank', value: formatCoins(user.bank), inline: true },
        { name: 'Total', value: formatCoins(user.coins + user.bank), inline: true },
      )
      .setThumbnail(target.displayAvatarURL());
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── work ─────────────────────────────────────────────────────────────────
  if (cmd === 'work') {
    const user = getUser(guildId, authorId, message.author.username);
    const remaining = checkCooldown(user, 'work', config.cooldowns.work);
    if (remaining > 0) {
      await message.reply(`⏰ You can work again in **${formatDuration(remaining)}**.`);
      return true;
    }
    const earned = randomBetween(100, 500);
    user.coins += earned;
    user.cooldowns['work'] = Date.now();
    saveUser(guildId, user);

    const jobs = [
      'delivered pizza 🍕', 'wrote code 💻', 'drove a taxi 🚕',
      'sold lemonade 🍋', 'fixed computers 🖥️', 'walked dogs 🐕',
      'washed cars 🚗', 'taught math 📐', 'baked bread 🍞',
    ];
    const job = jobs[Math.floor(Math.random() * jobs.length)];
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('💼 Work Complete!')
      .setDescription(`You ${job} and earned **${formatCoins(earned)}**!`)
      .setFooter({ text: `Next work available in 1 hour` });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── daily ─────────────────────────────────────────────────────────────────
  if (cmd === 'daily') {
    const user = getUser(guildId, authorId, message.author.username);
    const remaining = checkCooldown(user, 'daily', config.cooldowns.daily);
    if (remaining > 0) {
      await message.reply(`⏰ Daily resets in **${formatDuration(remaining)}**.`);
      return true;
    }

    // Streak logic
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (user.lastDailyDate === yesterday) {
      user.dailyStreak += 1;
    } else if (user.lastDailyDate !== today) {
      user.dailyStreak = 1;
    }
    user.lastDailyDate = today;

    const base = 1000;
    const streakBonus = Math.min(user.dailyStreak - 1, 29) * 100;
    const total = base + streakBonus;
    user.coins += total;
    user.cooldowns['daily'] = Date.now();
    saveUser(guildId, user);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('📅 Daily Reward!')
      .addFields(
        { name: 'Base Reward', value: formatCoins(base), inline: true },
        { name: 'Streak Bonus', value: formatCoins(streakBonus), inline: true },
        { name: 'Total', value: formatCoins(total), inline: true },
        { name: '🔥 Streak', value: `${user.dailyStreak} day(s)`, inline: true },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── weekly ────────────────────────────────────────────────────────────────
  if (cmd === 'weekly') {
    const user = getUser(guildId, authorId, message.author.username);
    const remaining = checkCooldown(user, 'weekly', config.cooldowns.weekly);
    if (remaining > 0) {
      await message.reply(`⏰ Weekly resets in **${formatDuration(remaining)}**.`);
      return true;
    }
    user.coins += 5000;
    user.cooldowns['weekly'] = Date.now();
    saveUser(guildId, user);
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('📆 Weekly Reward!')
      .setDescription(`You claimed your weekly reward of **${formatCoins(5000)}**!`);
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── transfer ──────────────────────────────────────────────────────────────
  if (cmd === 'transfer' || cmd === 'pay') {
    const target = message.mentions.users.first();
    const amount = parseInt(args[1] ?? args[0] ?? '0');
    if (!target || target.bot || target.id === authorId) {
      await message.reply('❌ Mention a valid user to transfer coins to.');
      return true;
    }
    if (isNaN(amount) || amount <= 0) {
      await message.reply('❌ Specify a valid amount.');
      return true;
    }
    const sender = getUser(guildId, authorId, message.author.username);
    if (sender.coins < amount) {
      await message.reply(`❌ You only have ${formatCoins(sender.coins)} in your wallet.`);
      return true;
    }
    const receiver = getUser(guildId, target.id, target.username);
    sender.coins -= amount;
    receiver.coins += amount;
    saveUser(guildId, sender);
    saveUser(guildId, receiver);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('💸 Transfer Complete')
      .setDescription(`**${message.author.username}** sent **${formatCoins(amount)}** to **${target.username}**.`);
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── leaderboard ───────────────────────────────────────────────────────────
  if (cmd === 'leaderboard' || cmd === 'lb' || cmd === 'rich') {
    const users = getAllUsers(guildId)
      .sort((a, b) => (b.coins + b.bank) - (a.coins + a.bank))
      .slice(0, 10);

    if (users.length === 0) {
      await message.reply('No data yet!');
      return true;
    }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = users.map((u, i) =>
      `${medals[i] ?? `**${i + 1}.**`} **${u.username}** — ${formatCoins(u.coins + u.bank)}`
    );

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🏆 Richest Members')
      .setDescription(lines.join('\n'));
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── shop ──────────────────────────────────────────────────────────────────
  if (cmd === 'shop') {
    const lines = config.shop.map(
      item => `**${item.name}** — ${formatCoins(item.price)}\n> ${item.description} | ATK: +${item.atk} DEF: +${item.def}`
    );
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🛒 Item Shop')
      .setDescription(lines.join('\n\n'))
      .setFooter({ text: `Use $buy <item_id> to purchase. IDs: ${config.shop.map(i => i.id).join(', ')}` });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── buy ───────────────────────────────────────────────────────────────────
  if (cmd === 'buy') {
    const itemId = args[0]?.toLowerCase();
    const shopItem = config.shop.find(i => i.id === itemId);
    if (!shopItem) {
      await message.reply(`❌ Unknown item. Check \`$shop\` for available items.`);
      return true;
    }
    const user = getUser(guildId, authorId, message.author.username);
    if (user.coins < shopItem.price) {
      await message.reply(`❌ You need ${formatCoins(shopItem.price)} but only have ${formatCoins(user.coins)}.`);
      return true;
    }
    user.coins -= shopItem.price;
    const existing = user.inventory.find(i => i.id === shopItem.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      user.inventory.push({ id: shopItem.id, name: shopItem.name, type: shopItem.type, quantity: 1 });
    }
    saveUser(guildId, user);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('✅ Purchase Successful')
      .setDescription(`You bought **${shopItem.name}** for ${formatCoins(shopItem.price)}!`)
      .addFields({ name: 'Remaining Balance', value: formatCoins(user.coins) });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── inventory ─────────────────────────────────────────────────────────────
  if (cmd === 'inventory' || cmd === 'inv') {
    const target = message.mentions.users.first() ?? message.author;
    const user = getUser(guildId, target.id, target.username);

    if (user.inventory.length === 0) {
      await message.reply(`${target.username}'s inventory is empty.`);
      return true;
    }

    const equipped = user.equipped;
    const lines = user.inventory.map(item => {
      const isEquipped = Object.values(equipped).includes(item.id);
      return `${item.name} x${item.quantity}${isEquipped ? ' *(equipped)*' : ''}`;
    });

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`🎒 ${target.username}'s Inventory`)
      .setDescription(lines.join('\n'))
      .setThumbnail(target.displayAvatarURL());
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── rob ───────────────────────────────────────────────────────────────────
  if (cmd === 'rob') {
    const target = message.mentions.users.first();
    if (!target || target.bot || target.id === authorId) {
      await message.reply('❌ Mention a valid user to rob.');
      return true;
    }
    const robber = getUser(guildId, authorId, message.author.username);
    const remaining = checkCooldown(robber, 'rob', config.cooldowns.rob);
    if (remaining > 0) {
      await message.reply(`⏰ You can rob again in **${formatDuration(remaining)}**.`);
      return true;
    }
    const victim = getUser(guildId, target.id, target.username);
    if (victim.coins < 50) {
      await message.reply(`❌ ${target.username} is too poor to rob (less than 50 coins).`);
      return true;
    }

    robber.cooldowns['rob'] = Date.now();
    const success = Math.random() < 0.5;
    if (success) {
      const stolen = Math.floor(randomBetween(10, 30) / 100 * victim.coins);
      victim.coins -= stolen;
      robber.coins += stolen;
      saveUser(guildId, robber);
      saveUser(guildId, victim);
      const embed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle('🦹 Robbery Successful!')
        .setDescription(`You stole **${formatCoins(stolen)}** from ${target.username}!`);
      await message.reply({ embeds: [embed] });
    } else {
      const fine = Math.min(100, robber.coins);
      robber.coins -= fine;
      saveUser(guildId, robber);
      const embed = new EmbedBuilder()
        .setColor(0xff0000)
        .setTitle('👮 Caught!')
        .setDescription(`You were caught trying to rob ${target.username} and fined **${formatCoins(fine)}**!`);
      await message.reply({ embeds: [embed] });
    }
    return true;
  }

  // ── deposit ───────────────────────────────────────────────────────────────
  if (cmd === 'deposit' || cmd === 'dep') {
    const user = getUser(guildId, authorId, message.author.username);
    const input = args[0]?.toLowerCase();
    const amount = input === 'all' ? user.coins : parseInt(input ?? '0');
    if (isNaN(amount) || amount <= 0) {
      await message.reply('❌ Specify an amount or `all`.');
      return true;
    }
    if (user.coins < amount) {
      await message.reply(`❌ You only have ${formatCoins(user.coins)} in wallet.`);
      return true;
    }
    user.coins -= amount;
    user.bank += amount;
    saveUser(guildId, user);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🏦 Deposit Successful')
      .addFields(
        { name: 'Deposited', value: formatCoins(amount), inline: true },
        { name: 'Bank Balance', value: formatCoins(user.bank), inline: true },
        { name: 'Wallet', value: formatCoins(user.coins), inline: true },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── withdraw ──────────────────────────────────────────────────────────────
  if (cmd === 'withdraw' || cmd === 'with') {
    const user = getUser(guildId, authorId, message.author.username);
    const input = args[0]?.toLowerCase();
    const amount = input === 'all' ? user.bank : parseInt(input ?? '0');
    if (isNaN(amount) || amount <= 0) {
      await message.reply('❌ Specify an amount or `all`.');
      return true;
    }
    if (user.bank < amount) {
      await message.reply(`❌ You only have ${formatCoins(user.bank)} in bank.`);
      return true;
    }
    user.bank -= amount;
    user.coins += amount;
    saveUser(guildId, user);

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🏦 Withdrawal Successful')
      .addFields(
        { name: 'Withdrawn', value: formatCoins(amount), inline: true },
        { name: 'Wallet', value: formatCoins(user.coins), inline: true },
        { name: 'Bank Remaining', value: formatCoins(user.bank), inline: true },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  return false;
}
