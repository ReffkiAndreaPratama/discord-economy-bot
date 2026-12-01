import 'dotenv/config';
import { Client, GatewayIntentBits, Partials, EmbedBuilder, type Message } from 'discord.js';
import { config } from './config.js';
import { handleEconomy } from './commands/economy.js';
import { handleGames } from './commands/games.js';
import { handleRpg } from './commands/rpg.js';
import { handleFun } from './commands/fun.js';
import { handleXpGain } from './utils/xp.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Message, Partials.Channel],
});

client.once('ready', () => {
  console.log(`✅ ${client.user?.tag} is online!`);
  console.log(`📊 Serving ${client.guilds.cache.size} guild(s)`);
  client.user?.setActivity(`${config.prefix}help | Economy & RPG Bot`, { type: 0 });
});

client.on('messageCreate', async (message: Message) => {
  // XP gain on every message
  if (!message.author.bot && message.guild) {
    await handleXpGain(message, client);
  }

  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(config.prefix)) return;

  const args = message.content.slice(config.prefix.length).trim().split(/\s+/);
  const cmd = args.shift()?.toLowerCase() ?? '';

  if (!cmd) return;

  // ── help ──────────────────────────────────────────────────────────────────
  if (cmd === 'help') {
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('📖 Economy & Game Bot — Help')
      .addFields(
        {
          name: '💰 Economy',
          value: [
            '`$balance [@user]` — View wallet & bank',
            '`$work` — Earn 100-500 coins (1h cooldown)',
            '`$daily` — 1000 coins + streak bonus',
            '`$weekly` — 5000 coins',
            '`$transfer @user <amount>` — Send coins',
            '`$rob @user` — 50% steal attempt',
            '`$deposit <amount|all>` — Deposit to bank',
            '`$withdraw <amount|all>` — Withdraw from bank',
            '`$leaderboard` — Top 10 richest',
            '`$shop` — View item shop',
            '`$buy <item>` — Purchase item',
            '`$inventory [@user]` — View inventory',
          ].join('\n'),
        },
        {
          name: '🎮 Games',
          value: [
            '`$slots <bet>` — Slot machine',
            '`$blackjack <bet>` — Blackjack with buttons',
            '`$coinflip <bet> <heads/tails>` — Flip a coin',
            '`$roulette <bet> <num/red/black/even/odd>` — Roulette',
            '`$trivia` — Answer for 200 coins',
            '`$hangman` — Guess the word',
          ].join('\n'),
        },
        {
          name: '⚔️ RPG',
          value: [
            '`$profile [@user]` — RPG profile',
            '`$xp [@user]` — XP progress',
            '`$rank [@user]` — Server rank',
            '`$xpleaderboard` — XP top 10',
            '`$battle @user` — PvP duel',
            '`$dungeon` — Fight monsters, earn loot',
            '`$equip <item>` — Equip weapon/armor',
            '`$craft` — Craft recipes',
          ].join('\n'),
        },
        {
          name: '😂 Fun',
          value: [
            '`$meme` — Random meme template',
            '`$rate <text>` — Rate anything 0-100',
            '`$ship @user1 @user2` — Compatibility meter',
            '`$8ball <question>` — Magic 8 ball',
            '`$choose a | b | c` — Pick randomly',
            '`$reverse <text>` — Reverse text',
            '`$mock <text>` — SpongeBob mock',
            '`$uwuify <text>` — UwU text',
          ].join('\n'),
        },
      )
      .setFooter({ text: `Prefix: ${config.prefix} | Owner: ${config.ownerId}` });
    await message.reply({ embeds: [embed] });
    return;
  }

  // ── ping ──────────────────────────────────────────────────────────────────
  if (cmd === 'ping') {
    const latency = Date.now() - message.createdTimestamp;
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🏓 Pong!')
      .addFields(
        { name: 'Bot Latency', value: `${latency}ms`, inline: true },
        { name: 'API Latency', value: `${Math.round(client.ws.ping)}ms`, inline: true },
      );
    await message.reply({ embeds: [embed] });
    return;
  }

  // Route to command handlers
  try {
    const handled =
      (await handleEconomy(message, cmd, args)) ||
      (await handleGames(message, cmd, args)) ||
      (await handleRpg(message, cmd, args)) ||
      (await handleFun(message, cmd, args));

    if (!handled) {
      const embed = new EmbedBuilder()
        .setColor(0xff0000)
        .setDescription(`❓ Unknown command \`${config.prefix}${cmd}\`. Use \`${config.prefix}help\` for a list.`);
      await message.reply({ embeds: [embed] });
    }
  } catch (err) {
    console.error(`Error handling command "${cmd}":`, err);
    await message.reply('⚠️ An error occurred while running that command.').catch(() => null);
  }
});

client.on('error', err => console.error('Client error:', err));

if (!config.token) {
  console.error('❌ DISCORD_TOKEN is not set in .env');
  process.exit(1);
}

client.login(config.token);
