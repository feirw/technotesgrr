import React from 'react';
import { MONTH_NAMES, PLANNER_YEAR, WEEKDAY_SHORT, monthGrid } from './calendar';
import { MONTH_EMOJI } from './data';
import { useDayMarks } from './MonthView';
import { emptyMonth } from './state';
import { usePlanner } from './ui';

type Props = { onOpenMonth: (m: number) => void };

/** Όλο το 2027 με μια ματιά: 12 μικρά ημερολόγια. */
const YearView: React.FC<Props> = ({ onOpenMonth }) => {
  const { months, realToday } = usePlanner();
  const marks = useDayMarks();

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {MONTH_NAMES.map((name, m) => {
        const data = months.months[m] ?? emptyMonth();
        const goalsDone = data.goals.filter((g) => g.done).length;
        return (
          <button
            key={name}
            type="button"
            onClick={() => onOpenMonth(m)}
            className="pp-card group p-4 text-left transition-transform hover:-translate-y-1 focus-visible:outline-dashed focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[color:var(--pp-pink-3)]"
            aria-label={`Άνοιγμα ${name} ${PLANNER_YEAR}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-lg font-black">
                <span aria-hidden>{MONTH_EMOJI[m]} </span>
                {name}
              </h3>
              <span className="pp-digits text-xs font-black text-[color:var(--pp-muted)]">
                {String(m + 1).padStart(2, '0')}/{PLANNER_YEAR}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center" aria-hidden>
              {WEEKDAY_SHORT.map((d, i) => (
                <span
                  key={d}
                  className={`text-[10px] font-black ${i >= 5 ? 'text-[color:var(--pp-pink-3)]' : 'text-[color:var(--pp-muted)]'}`}
                >
                  {d.slice(0, 2)}
                </span>
              ))}
              {monthGrid(PLANNER_YEAR, m)
                .flat()
                .map((cell) => {
                  if (!cell.inMonth) return <span key={cell.key} />;
                  const dayMarks = marks[cell.key] ?? [];
                  const holiday = dayMarks.some((x) => x.kind === 'holiday');
                  const exam = dayMarks.some((x) => x.kind === 'exam');
                  const custom = dayMarks.some((x) => x.kind === 'event' || x.kind === 'reminder');
                  return (
                    <span
                      key={cell.key}
                      className={`pp-digits relative py-0.5 text-[12px] leading-5 ${
                        exam
                          ? 'bg-[color:var(--pp-pink-3)] font-black text-white'
                          : holiday
                            ? 'font-black text-[color:var(--pp-pink-3)]'
                            : cell.weekday >= 5
                              ? 'bg-[color:var(--pp-surface-2)]'
                              : ''
                      } ${cell.key === realToday ? 'outline outline-2 outline-dashed outline-[color:var(--pp-ink)]' : ''}`}
                    >
                      {cell.day}
                      {custom && (
                        <span className="absolute bottom-0 left-1/2 block h-1 w-1 -translate-x-1/2 bg-sky-400" />
                      )}
                    </span>
                  );
                })}
            </div>
            <p className="mt-3 text-xs font-bold text-[color:var(--pp-muted)]">
              {data.goals.length
                ? `Στόχοι: ${goalsDone}/${data.goals.length}`
                : 'Πάτα για στόχους, to-do και study planner'}
            </p>
          </button>
        );
      })}
    </div>
  );
};

export default YearView;
