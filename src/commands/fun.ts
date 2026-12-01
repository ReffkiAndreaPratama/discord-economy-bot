import { type Message, EmbedBuilder } from 'discord.js';
import { mockText, uwuify, shipMeter } from '../utils/format.js';
import { config } from '../config.js';

const eightBallResponses = [
  '✅ It is certain.',
  '✅ Without a doubt.',
  '✅ Yes, definitely.',
  '✅ You may rely on it.',
  '✅ As I see it, yes.',
  '✅ Most likely.',
  '✅ Outlook good.',
  '✅ Yes.',
  '🔮 Reply hazy, try again.',
  '🔮 Ask again later.',
  '🔮 Better not tell you now.',
  '🔮 Cannot predict now.',
  '🔮 Concentrate and ask again.',
  '❌ Don\'t count on it.',
  '❌ My reply is no.',
  '❌ My sources say no.',
  '❌ Outlook not so good.',
  '❌ Very doubtful.',
];

const memeTemplates = [
  { name: 'SpongeBob Mocking', emoji: '🧽', desc: 'Alternating caps text' },
  { name: 'Drake Approves', emoji: '👨‍🎤', desc: 'Old bad vs new good' },
  { name: 'Distracted Boyfriend', emoji: '😏', desc: 'Looking at something else' },
  { name: 'This Is Fine', emoji: '🔥', desc: 'Everything is on fire' },
  { name: 'Uno Reverse Card', emoji: '🃏', desc: 'No U' },
  { name: 'Stonks', emoji: '📈', desc: 'Going up' },
  { name: 'Surprised Pikachu', emoji: '⚡', desc: 'Wait what?' },
  { name: 'Giga Chad', emoji: '💪', desc: 'Absolute unit' },
];

export async function handleFun(message: Message, cmd: string, args: string[]): Promise<boolean> {
  // ── meme ──────────────────────────────────────────────────────────────────
  if (cmd === 'meme') {
    const meme = memeTemplates[Math.floor(Math.random() * memeTemplates.length)];
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`${meme.emoji} ${meme.name}`)
      .setDescription(meme.desc)
      .setFooter({ text: 'Fresh meme from the internet 🌐' });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── rate ──────────────────────────────────────────────────────────────────
  if (cmd === 'rate') {
    const thing = args.join(' ');
    if (!thing) { await message.reply('❌ Usage: `$rate <text>`'); return true; }
    const rating = Math.floor(Math.random() * 101);
    const bar = '█'.repeat(Math.floor(rating / 10)) + '░'.repeat(10 - Math.floor(rating / 10));
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('⭐ Rating')
      .setDescription(`I rate **${thing}** a **${rating}/100**!\n\`[${bar}]\``);
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── ship ──────────────────────────────────────────────────────────────────
  if (cmd === 'ship') {
    const user1 = message.mentions.users.first();
    const user2 = message.mentions.users.at(1);
    if (!user1 || !user2) {
      await message.reply('❌ Usage: `$ship @user1 @user2`');
      return true;
    }

    // Deterministic percentage based on IDs
    const seed = (BigInt(user1.id) + BigInt(user2.id)) % 101n;
    const pct = Number(seed);
    const heart = pct >= 70 ? '💖' : pct >= 40 ? '💛' : '💔';

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle(`${heart} Ship Meter`)
      .setDescription(
        `**${user1.username}** 💞 **${user2.username}**\n\n${shipMeter(pct)}\n\n**${pct}% compatible!**`
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── 8ball ─────────────────────────────────────────────────────────────────
  if (cmd === '8ball') {
    const question = args.join(' ');
    if (!question) { await message.reply('❌ Ask a question! e.g., `$8ball Will I win?`'); return true; }
    const response = eightBallResponses[Math.floor(Math.random() * eightBallResponses.length)];
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🎱 Magic 8 Ball')
      .addFields(
        { name: 'Question', value: question },
        { name: 'Answer', value: response },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── choose ────────────────────────────────────────────────────────────────
  if (cmd === 'choose') {
    const options = args.join(' ').split('|').map(o => o.trim()).filter(Boolean);
    if (options.length < 2) {
      await message.reply('❌ Usage: `$choose option1 | option2 | option3`');
      return true;
    }
    const chosen = options[Math.floor(Math.random() * options.length)];
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🎲 I Choose...')
      .setDescription(`**${chosen}**`)
      .setFooter({ text: `Options: ${options.join(' • ')}` });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── reverse ───────────────────────────────────────────────────────────────
  if (cmd === 'reverse') {
    const text = args.join(' ');
    if (!text) { await message.reply('❌ Usage: `$reverse <text>`'); return true; }
    const reversed = text.split('').reverse().join('');
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🔄 Reversed')
      .setDescription(reversed);
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── mock ──────────────────────────────────────────────────────────────────
  if (cmd === 'mock') {
    const text = args.join(' ');
    if (!text) { await message.reply('❌ Usage: `$mock <text>`'); return true; }
    const mocked = mockText(text);
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🧽 SpongeBob Says')
      .setDescription(mocked);
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── uwuify ────────────────────────────────────────────────────────────────
  if (cmd === 'uwuify' || cmd === 'uwu') {
    const text = args.join(' ');
    if (!text) { await message.reply('❌ Usage: `$uwuify <text>`'); return true; }
    const uwu = uwuify(text);
    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🌸 UwUified~')
      .setDescription(uwu);
    await message.reply({ embeds: [embed] });
    return true;
  }

  return false;
}
