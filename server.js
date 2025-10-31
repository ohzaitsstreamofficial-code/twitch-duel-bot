import express from "express";
import fs from "fs";

const app = express();
const PORT = process.env.PORT || 3000;
const FILE = "./duel_stats.json";

let stats = {};
if (fs.existsSync(FILE)) stats = JSON.parse(fs.readFileSync(FILE));
if (!stats.__record__) stats.__record__ = { holder: null, value: 0, date: null };

const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
const phrases = [
  "{winner} ловко увернулся и всадил критический удар по {loser} 💥",
  "{winner} не оставил {loser} ни единого шанса ⚡",
  "{loser} пытался бежать, но {winner} настиг его и победил 🗡️",
  "После долгой схватки {loser} пал от руки {winner} 🩸",
  "{winner} победил {loser} при поддержке чата 📣",
  "{winner} использовал ультимейт и уничтожил {loser} 💫",
  "{loser} споткнулся, а {winner} воспользовался моментом 🤺",
  "{winner} провёл безупречный финт и победил {loser}!",
  "{loser} был слишком самоуверен… {winner} показал, кто здесь чемпион 🏆",
  "Эпичная битва! {winner} выходит победителем, {loser} отправляется отдыхать 😴"
];
const legendary = [
  "🔥 Внезапно вмешался дракон! {winner} оседлал чудовище и спалил {loser} до тла!",
  "⚡ Молния ударила прямо в арену, и {winner} использовал хаос, чтобы повергнуть {loser}!",
  "💀 Арена взорвалась, но {winner} чудом выжил, а {loser} исчез в дыму!",
  "🕶 {winner} достал артефакт и стёр {loser} из реальности.",
  "🤯 {loser} внезапно понял смысл жизни и отказался драться. {winner} победил морально."
];

app.get("/duel", (req, res) => {
  const user = (req.query.user || "Игрок").toLowerCase();
  const target = (req.query.target || "Бот").toLowerCase();
  if (user === target) return res.send(`${user}, ты не можешь драться сам с собой 😅`);

  for (const p of [user, target]) {
    if (!stats[p]) stats[p] = { wins: 0, losses: 0, streak: 0, maxStreak: 0 };
  }

  const winner = Math.random() < 0.5 ? user : target;
  const loser = winner === user ? target : user;

  stats[winner].wins++;
  stats[loser].losses++;
  stats[winner].streak++;
  if (stats[winner].streak > stats[winner].maxStreak)
    stats[winner].maxStreak = stats[winner].streak;
  stats[loser].streak = 0;

  if (stats[winner].streak > (stats.__record__.value || 0)) {
    stats.__record__ = {
      holder: winner,
      value: stats[winner].streak,
      date: new Date().toLocaleDateString("ru-RU"),
    };
  }

  fs.writeFileSync(FILE, JSON.stringify(stats, null, 2));

  const text = random(Math.random() < 0.05 ? legendary : phrases)
    .replaceAll("{winner}", winner)
    .replaceAll("{loser}", loser);
  const streakText =
    stats[winner].streak > 2 ? `🔥 Серия ${stats[winner].streak} побед подряд!` : "";
  res.send(`${text} ${streakText}`);
});

app.get("/rating", (req, res) => {
  const players = Object.entries(stats).filter(([k]) => k !== "__record__");
  if (!players.length) return res.send("Пока никто не участвовал 😴");
  const top = players
    .sort((a, b) => b[1].wins - a[1].wins)
    .slice(0, 3)
    .map(([n, d], i) => `${i + 1}. ${n} — ${d.wins} побед, ${d.losses} поражений`)
    .join(" | ");
  res.send(`🏅 ТОП дуэлянтов: ${top}`);
});

app.get("/stat", (req, res) => {
  const user = (req.query.user || "").toLowerCase();
  if (!user || !stats[user]) return res.send(`${user} ещё не участвовал в дуэлях 😴`);
  const s = stats[user];
  res.send(
    `${user}: ${s.wins} побед, ${s.losses} поражений | Макс стрик: ${s.maxStreak} 🔥`
  );
});

app.get("/streak", (req, res) => {
  const user = (req.query.user || "").toLowerCase();
  if (!user || !stats[user]) return res.send(`${user} ещё не участвовал 😴`);
  res.send(`${user}: текущая серия — ${stats[user].streak} побед 🔥`);
});

app.get("/record", (req, res) => {
  const r = stats.__record__;
  if (!r.holder) return res.send("⚔️ Ещё никто не установил рекорд арены!");
  res.send(`⚡ Рекорд арены: ${r.holder} — ${r.value} побед подряд (${r.date})`);
});

app.get("/", (req, res) => res.send("🤖 Duel bot online!"));
app.listen(PORT, () => console.log("Running on port " + PORT));
