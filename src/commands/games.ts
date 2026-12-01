import {
  type Message,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
} from 'discord.js';
import { getUser, saveUser } from '../utils/db.js';
import { formatCoins, randomBetween } from '../utils/format.js';
import { config } from '../config.js';

// ─── Trivia questions ──────────────────────────────────────────────────────
const triviaQuestions = [
  { q: 'What is the capital of France?', a: 'paris' },
  { q: 'How many planets are in the solar system?', a: '8' },
  { q: 'What is 7 × 8?', a: '56' },
  { q: 'Which element has the symbol O?', a: 'oxygen' },
  { q: 'What is the largest ocean?', a: 'pacific' },
  { q: 'Who painted the Mona Lisa?', a: 'leonardo da vinci' },
  { q: 'What year did World War II end?', a: '1945' },
  { q: 'How many sides does a hexagon have?', a: '6' },
  { q: 'What is the fastest land animal?', a: 'cheetah' },
  { q: 'Which country has the largest population?', a: 'china' },
  { q: 'What is the chemical symbol for gold?', a: 'au' },
  { q: 'Who wrote Romeo and Juliet?', a: 'shakespeare' },
  { q: 'What is the boiling point of water in Celsius?', a: '100' },
  { q: 'How many continents are there?', a: '7' },
  { q: 'What is the square root of 144?', a: '12' },
];

// ─── Hangman words ─────────────────────────────────────────────────────────
const hangmanWords = [
  'discord', 'javascript', 'typescript', 'programming', 'computer',
  'keyboard', 'internet', 'algorithm', 'database', 'network',
  'variable', 'function', 'server', 'client', 'binary',
];

function parseBet(args: string[], user: ReturnType<typeof getUser>): number | null {
  const input = args[0];
  if (!input) return null;
  if (input.toLowerCase() === 'all') return user.coins;
  const val = parseInt(input);
  return isNaN(val) ? null : val;
}

export async function handleGames(message: Message, cmd: string, args: string[]): Promise<boolean> {
  const guildId = message.guild!.id;
  const authorId = message.author.id;

  // ── slots ─────────────────────────────────────────────────────────────────
  if (cmd === 'slots') {
    const user = getUser(guildId, authorId, message.author.username);
    const bet = parseBet(args, user);
    if (!bet || bet <= 0) { await message.reply('❌ Usage: `$slots <amount>`'); return true; }
    if (user.coins < bet) { await message.reply(`❌ Not enough coins. You have ${formatCoins(user.coins)}.`); return true; }

    const symbols = ['🍎', '🍊', '🍋', '🍇', '💎', '7️⃣'];
    const spin = () => symbols[Math.floor(Math.random() * symbols.length)];
    const reel = [spin(), spin(), spin()];

    let multiplier = 0;
    if (reel[0] === reel[1] && reel[1] === reel[2]) {
      multiplier = reel[0] === '💎' ? 10 : reel[0] === '7️⃣' ? 7 : 3;
    } else if (reel[0] === reel[1] || reel[1] === reel[2] || reel[0] === reel[2]) {
      multiplier = 1.5;
    }

    const winnings = Math.floor(bet * multiplier);
    user.coins = user.coins - bet + winnings;
    saveUser(guildId, user);

    const result = winnings > bet ? `🎉 You won **${formatCoins(winnings)}**! (${multiplier}x)` :
                   winnings > 0  ? `😐 You got your bet back plus **${formatCoins(winnings - bet)}** extra!` :
                                   `😢 You lost **${formatCoins(bet)}**.`;

    const embed = new EmbedBuilder()
      .setColor(winnings >= bet ? config.embedColor : 0xff0000)
      .setTitle('🎰 Slot Machine')
      .setDescription(`**[ ${reel.join(' | ')} ]**\n\n${result}`)
      .addFields({ name: 'Balance', value: formatCoins(user.coins) });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── blackjack ─────────────────────────────────────────────────────────────
  if (cmd === 'blackjack' || cmd === 'bj') {
    const user = getUser(guildId, authorId, message.author.username);
    const bet = parseBet(args, user);
    if (!bet || bet <= 0) { await message.reply('❌ Usage: `$blackjack <amount>`'); return true; }
    if (user.coins < bet) { await message.reply(`❌ Not enough coins.`); return true; }

    const deck = (() => {
      const suits = ['♠', '♥', '♦', '♣'];
      const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      const d: string[] = [];
      for (const s of suits) for (const v of values) d.push(`${v}${s}`);
      return d.sort(() => Math.random() - 0.5);
    })();

    const cardVal = (c: string): number => {
      const v = c.slice(0, -1); // remove suit
      if (['J', 'Q', 'K'].includes(v)) return 10;
      if (v === 'A') return 11;
      return parseInt(v);
    };

    const handVal = (hand: string[]): number => {
      let total = hand.reduce((sum, c) => sum + cardVal(c), 0);
      let aces = hand.filter(c => c.startsWith('A')).length;
      while (total > 21 && aces > 0) { total -= 10; aces--; }
      return total;
    };

    const playerHand = [deck.pop()!, deck.pop()!];
    const dealerHand = [deck.pop()!, deck.pop()!];

    const makeEmbed = (ended: boolean, resultText = '') => {
      const pVal = handVal(playerHand);
      const dVal = ended ? handVal(dealerHand) : cardVal(dealerHand[0]);
      return new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle('🃏 Blackjack')
        .addFields(
          { name: `Your Hand (${pVal})`, value: playerHand.join(' '), inline: true },
          { name: `Dealer (${ended ? dVal : '?'})`, value: ended ? dealerHand.join(' ') : `${dealerHand[0]} 🂠`, inline: true },
        )
        .setDescription(resultText || `Bet: ${formatCoins(bet)}\nChoose **Hit** or **Stand**.`);
    };

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('bj_hit').setLabel('Hit').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('bj_stand').setLabel('Stand').setStyle(ButtonStyle.Danger),
    );

    user.coins -= bet;
    saveUser(guildId, user);

    const msg = await message.reply({ embeds: [makeEmbed(false)], components: [row] });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === authorId,
      time: 60000,
    });

    collector.on('collect', async interaction => {
      if (interaction.customId === 'bj_hit') {
        playerHand.push(deck.pop()!);
        const pVal = handVal(playerHand);
        if (pVal > 21) {
          collector.stop('bust');
          const embed = makeEmbed(true, `💥 Bust! You lost **${formatCoins(bet)}**.`).setColor(0xff0000);
          await interaction.update({ embeds: [embed], components: [] });
          return;
        }
        await interaction.update({ embeds: [makeEmbed(false)], components: [row] });
      } else {
        collector.stop('stand');
        // Dealer draws to 17+
        while (handVal(dealerHand) < 17) dealerHand.push(deck.pop()!);
        const pVal = handVal(playerHand);
        const dVal = handVal(dealerHand);
        let resultText: string;
        const freshUser = getUser(guildId, authorId, message.author.username);
        if (dVal > 21 || pVal > dVal) {
          freshUser.coins += bet * 2;
          resultText = `🎉 You win! +${formatCoins(bet)}`;
        } else if (pVal === dVal) {
          freshUser.coins += bet;
          resultText = `🤝 Push! Bet returned.`;
        } else {
          resultText = `😢 Dealer wins. You lost **${formatCoins(bet)}**.`;
        }
        saveUser(guildId, freshUser);
        const embed = makeEmbed(true, resultText).setColor(pVal >= dVal ? config.embedColor : 0xff0000);
        await interaction.update({ embeds: [embed], components: [] });
      }
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        await msg.edit({ components: [] });
      }
    });
    return true;
  }

  // ── coinflip ──────────────────────────────────────────────────────────────
  if (cmd === 'coinflip' || cmd === 'cf') {
    const user = getUser(guildId, authorId, message.author.username);
    const bet = parseBet(args, user);
    const choice = (args[1] ?? '').toLowerCase();

    if (!bet || bet <= 0) { await message.reply('❌ Usage: `$coinflip <amount> <heads/tails>`'); return true; }
    if (!['heads', 'tails', 'h', 't'].includes(choice)) { await message.reply('❌ Choose **heads** or **tails**.'); return true; }
    if (user.coins < bet) { await message.reply(`❌ Not enough coins.`); return true; }

    const normalizedChoice = choice.startsWith('h') ? 'heads' : 'tails';
    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    const won = normalizedChoice === result;

    user.coins += won ? bet : -bet;
    saveUser(guildId, user);

    const embed = new EmbedBuilder()
      .setColor(won ? config.embedColor : 0xff0000)
      .setTitle(`${result === 'heads' ? '🪙 Heads' : '🌕 Tails'}!`)
      .setDescription(
        won
          ? `You guessed **${normalizedChoice}** and it landed **${result}**! +${formatCoins(bet)}`
          : `You guessed **${normalizedChoice}** but it landed **${result}**. -${formatCoins(bet)}`
      )
      .addFields({ name: 'Balance', value: formatCoins(user.coins) });
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── roulette ──────────────────────────────────────────────────────────────
  if (cmd === 'roulette' || cmd === 'rl') {
    const user = getUser(guildId, authorId, message.author.username);
    const bet = parseBet(args, user);
    const choice = (args[1] ?? '').toLowerCase();

    if (!bet || bet <= 0) { await message.reply('❌ Usage: `$roulette <amount> <number 0-36 | red | black | even | odd>`'); return true; }
    if (user.coins < bet) { await message.reply(`❌ Not enough coins.`); return true; }

    const spin = Math.floor(Math.random() * 37); // 0-36
    const reds = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
    const isRed = reds.includes(spin);
    const color = spin === 0 ? 'green' : isRed ? 'red' : 'black';

    let multiplier = 0;
    if (!isNaN(Number(choice)) && parseInt(choice) === spin) multiplier = 36;
    else if (choice === 'red' && color === 'red') multiplier = 2;
    else if (choice === 'black' && color === 'black') multiplier = 2;
    else if (choice === 'even' && spin !== 0 && spin % 2 === 0) multiplier = 2;
    else if (choice === 'odd' && spin % 2 === 1) multiplier = 2;

    const winnings = Math.floor(bet * multiplier);
    user.coins = user.coins - bet + winnings;
    saveUser(guildId, user);

    const colorEmoji = color === 'red' ? '🔴' : color === 'black' ? '⚫' : '🟢';
    const embed = new EmbedBuilder()
      .setColor(multiplier > 0 ? config.embedColor : 0xff0000)
      .setTitle('🎡 Roulette')
      .setDescription(`The ball landed on **${colorEmoji} ${spin}**!`)
      .addFields(
        { name: 'Your Bet', value: `${choice} — ${formatCoins(bet)}`, inline: true },
        { name: 'Result', value: multiplier > 0 ? `🎉 +${formatCoins(winnings - bet)}` : `😢 -${formatCoins(bet)}`, inline: true },
        { name: 'Balance', value: formatCoins(user.coins), inline: true },
      );
    await message.reply({ embeds: [embed] });
    return true;
  }

  // ── trivia ────────────────────────────────────────────────────────────────
  if (cmd === 'trivia') {
    const q = triviaQuestions[Math.floor(Math.random() * triviaQuestions.length)];
    const reward = 200;

    const embed = new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🧠 Trivia Time!')
      .setDescription(`**${q.q}**\nType your answer in 30 seconds. Correct answer earns ${formatCoins(reward)}!`);
    await message.reply({ embeds: [embed] });

    const filter = (m: Message) => m.author.id === authorId;
    try {
      const collected = await message.channel.awaitMessages({ filter, max: 1, time: 30000, errors: ['time'] });
      const answer = collected.first()!.content.trim().toLowerCase();
      const correct = q.a.toLowerCase();

      if (answer === correct || answer.includes(correct)) {
        const user = getUser(guildId, authorId, message.author.username);
        user.coins += reward;
        saveUser(guildId, user);
        const winEmbed = new EmbedBuilder()
          .setColor(config.embedColor)
          .setTitle('✅ Correct!')
          .setDescription(`The answer was **${q.a}**! You earned ${formatCoins(reward)}.`);
        await message.channel.send({ embeds: [winEmbed] });
      } else {
        const loseEmbed = new EmbedBuilder()
          .setColor(0xff0000)
          .setTitle('❌ Wrong!')
          .setDescription(`The correct answer was **${q.a}**.`);
        await message.channel.send({ embeds: [loseEmbed] });
      }
    } catch {
      await message.channel.send(`⏰ Time's up! The answer was **${q.a}**.`);
    }
    return true;
  }

  // ── hangman ───────────────────────────────────────────────────────────────
  if (cmd === 'hangman') {
    const word = hangmanWords[Math.floor(Math.random() * hangmanWords.length)];
    const reward = 300;
    let lives = 3;
    const guessed = new Set<string>();

    const display = () => word.split('').map(c => guessed.has(c) ? c : '_').join(' ');
    const isWon = () => word.split('').every(c => guessed.has(c));

    const makeEmbed = () => new EmbedBuilder()
      .setColor(config.embedColor)
      .setTitle('🪢 Hangman')
      .setDescription(`\`${display()}\``)
      .addFields(
        { name: '❤️ Lives', value: '❤️'.repeat(lives) + '🖤'.repeat(3 - lives), inline: true },
        { name: '📝 Guessed', value: guessed.size > 0 ? [...guessed].join(', ') : 'None', inline: true },
      )
      .setFooter({ text: 'Type a single letter to guess!' });

    await message.reply({ embeds: [makeEmbed()] });

    const filter = (m: Message) => m.author.id === authorId && /^[a-z]$/i.test(m.content.trim());
    while (lives > 0 && !isWon()) {
      let collected;
      try {
        collected = await message.channel.awaitMessages({ filter, max: 1, time: 30000, errors: ['time'] });
      } catch {
        await message.channel.send(`⏰ Time's up! The word was **${word}**.`);
        return true;
      }
      const letter = collected.first()!.content.trim().toLowerCase();
      if (guessed.has(letter)) {
        await message.channel.send(`You already guessed **${letter}**!`);
        continue;
      }
      guessed.add(letter);
      if (!word.includes(letter)) {
        lives--;
        if (lives === 0) {
          const loseEmbed = new EmbedBuilder().setColor(0xff0000).setTitle('💀 Game Over!')
            .setDescription(`You ran out of lives! The word was **${word}**.`);
          await message.channel.send({ embeds: [loseEmbed] });
          return true;
        }
      }
      if (isWon()) break;
      await message.channel.send({ embeds: [makeEmbed()] });
    }

    if (isWon()) {
      const user = getUser(guildId, authorId, message.author.username);
      user.coins += reward;
      saveUser(guildId, user);
      const winEmbed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle('🎉 You Won!')
        .setDescription(`The word was **${word}**! You earned ${formatCoins(reward)}.`);
      await message.channel.send({ embeds: [winEmbed] });
    }
    return true;
  }

  return false;
}
