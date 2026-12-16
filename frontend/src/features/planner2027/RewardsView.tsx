import React from 'react';
import { Lock } from 'lucide-react';
import { REWARDS, XP, type RewardId } from './data';
import { PixelCat } from './PixelArt';
import { computeAchievements, levelFromXp } from './state';
import { Card, ProgressBar, usePlanner } from './ui';

const XP_RULES: { label: string; xp: number }[] = [
  { label: 'Daily task ή to-do', xp: XP.dailyTask },
  { label: 'Habit για μία ημέρα', xp: XP.habitCheck },
  { label: 'Study block', xp: XP.studyBlock },
  { label: 'Κεφάλαιο ύλης', xp: XP.lesson },
  { label: 'Weekly goal', xp: XP.weekGoal },
  { label: 'Monthly goal ή study goal', xp: XP.monthGoal },
  { label: 'Καταγραφή διαγωνίσματος', xp: XP.exam },
];

const RewardsView: React.FC = () => {
  const { habits, setHabits, stats } = usePlanner();
  const { level, current, next } = levelFromXp(stats.xp);
  const achievements = computeAchievements(stats);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const equipped = habits.cat.equipped;
  const nextReward = REWARDS.find((r) => stats.xp < r.xp);

  const toggleEquip = (id: RewardId) =>
    setHabits((prev) => {
      const list = prev.cat.equipped.includes(id)
        ? prev.cat.equipped.filter((x) => x !== id)
        : [...prev.cat.equipped, id];
      return { ...prev, cat: { ...prev.cat, equipped: list } };
    });

  return (
    <div className="space-y-6">
      <div className="pp-card grid grid-cols-1 items-center gap-6 p-5 sm:p-7 md:grid-cols-[auto_1fr]">
        <div className="pp-card-soft mx-auto flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
          <PixelCat size={170} equipped={equipped} title={`Η μαθήτρια ${habits.cat.name}`} />
        </div>
        <div>
          <label
            htmlFor="pp-cat-name"
            className="block text-xs font-black uppercase tracking-[0.2em] text-[color:var(--pp-pink-3)]"
          >
            Η μαθήτριά σου
          </label>
          <input
            id="pp-cat-name"
            className="mt-1 w-full max-w-xs rounded-xl border border-[color:var(--pp-pink-3)]/40 bg-[color:var(--pp-surface)] px-3 py-2 text-2xl font-black text-[color:var(--pp-ink)] outline-none focus:border-[color:var(--pp-pink-3)]"
            value={habits.cat.name}
            maxLength={20}
            onChange={(e) =>
              setHabits((prev) => ({ ...prev, cat: { ...prev.cat, name: e.target.value } }))
            }
            onBlur={(e) =>
              !e.target.value.trim() &&
              setHabits((prev) => ({ ...prev, cat: { ...prev.cat, name: 'Πίξελ' } }))
            }
          />
          <p className="mt-3 flex items-baseline gap-3">
            <span className="pp-digits text-4xl font-black text-[color:var(--pp-pink-3)]">
              LV {level}
            </span>
            <span className="pp-digits text-lg font-black text-[color:var(--pp-muted)]">
              {stats.xp} XP
            </span>
          </p>
          <div className="mt-3 max-w-md">
            <ProgressBar label="Μέχρι το επόμενο level" value={current} max={next} />
          </div>
          <p className="mt-3 text-sm font-semibold">
            {nextReward
              ? `Επόμενο δώρο: ${nextReward.title} σε ${nextReward.xp - stats.xp} XP.`
              : 'Ξεκλείδωσες όλα τα δώρα! Είσαι θρύλος. 👑'}
          </p>
        </div>
      </div>

      <Card title="Rewards για τη μαθήτρια" emoji="🎁" id="pp-rewards">
        <p className="mb-4 text-sm text-[color:var(--pp-muted)]">
          Κάθε δώρο ξεκλειδώνει όταν μαζέψεις τα XP του. Πάτα σε όποιο έχεις ξεκλειδώσει για να το
          φορέσει ή να το βγάλει.
        </p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {REWARDS.map((r) => {
            const unlocked = stats.xp >= r.xp;
            const on = equipped.includes(r.id);
            return (
              <li key={r.id}>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => toggleEquip(r.id)}
                  aria-pressed={unlocked ? on : undefined}
                  className={`flex h-full w-full flex-col items-center gap-1 p-3 text-center transition-transform ${
                    on ? 'pp-card' : 'pp-card-soft'
                  } ${unlocked ? 'hover:-translate-y-0.5' : 'cursor-not-allowed'}`}
                >
                  <div className={`relative ${unlocked ? '' : 'opacity-30 grayscale'}`}>
                    <PixelCat size={64} equipped={[r.id]} />
                  </div>
                  <span className="text-sm font-black">{r.title}</span>
                  <span className="text-[11px] leading-tight text-[color:var(--pp-muted)]">
                    {r.description}
                  </span>
                  <span className="mt-auto pt-1 text-xs font-black text-[color:var(--pp-pink-3)]">
                    {unlocked ? (
                      on ? (
                        'Το φοράει'
                      ) : (
                        'Ξεκλειδώθηκε'
                      )
                    ) : (
                      <span className="pp-digits inline-flex items-center gap-1">
                        <Lock className="h-3 w-3" aria-hidden /> {r.xp} XP
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card
        title="Achievements"
        emoji="🏅"
        id="pp-achievements"
        action={
          <span className="pp-digits text-sm font-black text-[color:var(--pp-muted)]">
            {unlockedCount}/{achievements.length}
          </span>
        }
      >
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((a) => (
            <li
              key={a.id}
              className={`flex items-center gap-3 p-3 ${a.unlocked ? 'pp-card' : 'pp-card-soft opacity-60'}`}
            >
              <span className={`text-2xl ${a.unlocked ? '' : 'grayscale'}`} aria-hidden>
                {a.unlocked ? a.emoji : '🔒'}
              </span>
              <span>
                <span className="block text-sm font-black">{a.title}</span>
                <span className="block text-xs text-[color:var(--pp-muted)]">{a.description}</span>
              </span>
              <span className="sr-only">{a.unlocked ? 'Ξεκλειδώθηκε' : 'Κλειδωμένο'}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Πώς κερδίζεις XP" emoji="✨" id="pp-xp">
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {XP_RULES.map((rule) => (
            <li
              key={rule.label}
              className="flex items-center justify-between border-b border-[color:var(--pp-pink-1)]/70 py-1.5"
            >
              <span>{rule.label}</span>
              <span className="pp-digits font-black text-[color:var(--pp-pink-3)]">
                +{rule.xp} XP
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default RewardsView;
