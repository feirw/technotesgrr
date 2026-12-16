import React, { createContext, useContext, useState } from 'react';
import { Pencil, Plus, Trash2, Check } from 'lucide-react';
import type { ProgressMap } from '@/data/syllabusLessons';
import {
  newId,
  type CheckItem,
  type HabitsState,
  type MonthsState,
  type PanState,
  type PlannerStats,
} from './state';

type Setter<T> = (updater: (prev: T) => T) => void;

export type PlannerContextValue = {
  months: MonthsState;
  setMonths: Setter<MonthsState>;
  pan: PanState;
  setPan: Setter<PanState>;
  habits: HabitsState;
  setHabits: Setter<HabitsState>;
  syllabus: ProgressMap;
  setSyllabus: Setter<ProgressMap>;
  stats: PlannerStats;
  /** Σημερινή ημέρα μέσα στο 2027 (ή η πλησιέστερη άκρη του έτους). */
  focusDate: string;
  /** Η πραγματική σημερινή ημερομηνία της συσκευής. */
  realToday: string;
};

export const PlannerContext = createContext<PlannerContextValue | null>(null);

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerContext');
  return ctx;
}

type CardProps = {
  title: string;
  emoji?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
  id?: string;
};

export const Card: React.FC<CardProps> = ({
  title,
  emoji,
  icon,
  action,
  className,
  children,
  id,
}) => (
  <section
    className={`pp-card p-4 sm:p-5 ${className ?? ''}`}
    aria-labelledby={id ? `${id}-title` : undefined}
  >
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3
        id={id ? `${id}-title` : undefined}
        className="flex items-center gap-2 text-base font-black sm:text-lg"
      >
        {icon}
        {emoji && (
          <span aria-hidden className="text-lg">
            {emoji}
          </span>
        )}
        {title}
      </h3>
      {action}
    </div>
    {children}
  </section>
);

type ProgressBarProps = { value: number; max: number; label: string; showNumbers?: boolean };

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max,
  label,
  showNumbers = true,
}) => {
  const pct = max > 0 ? Math.round((Math.min(value, max) / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-bold text-[color:var(--pp-muted)]">
        <span>{label}</span>
        {showNumbers && (
          <span className="pp-digits text-sm">
            {value}/{max} · {pct}%
          </span>
        )}
      </div>
      <div
        className="pp-bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="pp-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

type CheckListProps = {
  items: CheckItem[];
  onChange: (items: CheckItem[]) => void;
  placeholder: string;
  emptyText?: string;
  label: string;
};

/** Λίστα με τσεκ, προσθήκη, επεξεργασία και διαγραφή. */
export const CheckList: React.FC<CheckListProps> = ({
  items,
  onChange,
  placeholder,
  emptyText,
  label,
}) => {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onChange([...items, { id: newId(), text, done: false }]);
    setDraft('');
  };

  const saveEdit = (id: string) => {
    const text = editText.trim();
    onChange(
      text ? items.map((i) => (i.id === id ? { ...i, text } : i)) : items.filter((i) => i.id !== id)
    );
    setEditing(null);
  };

  return (
    <div>
      {items.length === 0 && emptyText && (
        <p className="mb-2 text-sm text-[color:var(--pp-muted)]">{emptyText}</p>
      )}
      <ul className="space-y-1.5" aria-label={label}>
        {items.map((item) => (
          <li key={item.id} className="group flex items-center gap-2">
            <input
              type="checkbox"
              className="pp-check"
              checked={item.done}
              onChange={() =>
                onChange(items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))
              }
              aria-label={`Ολοκληρώθηκε: ${item.text}`}
            />
            {editing === item.id ? (
              <form
                className="flex flex-1 items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEdit(item.id);
                }}
              >
                <input
                  className="pp-input !min-h-9 !py-1"
                  value={editText}
                  autoFocus
                  maxLength={200}
                  onChange={(e) => setEditText(e.target.value)}
                  onBlur={() => saveEdit(item.id)}
                  aria-label="Επεξεργασία"
                />
                <button type="submit" className="pp-ghost !min-h-9" aria-label="Αποθήκευση">
                  <Check className="h-4 w-4" aria-hidden />
                </button>
              </form>
            ) : (
              <>
                <span
                  className={`flex-1 break-words text-sm sm:text-[15px] ${
                    item.done
                      ? 'text-[color:var(--pp-muted)] line-through decoration-[color:var(--pp-pink-3)] decoration-2'
                      : ''
                  }`}
                >
                  {item.text}
                </span>
                <span className="flex shrink-0 gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <button
                    type="button"
                    className="p-1.5 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                    onClick={() => {
                      setEditing(item.id);
                      setEditText(item.text);
                    }}
                    aria-label={`Επεξεργασία: ${item.text}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="p-1.5 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                    onClick={() => onChange(items.filter((i) => i.id !== item.id))}
                    aria-label={`Διαγραφή: ${item.text}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input
          className="pp-input"
          value={draft}
          maxLength={200}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        <button
          type="submit"
          className="pp-btn shrink-0"
          aria-label="Προσθήκη"
          disabled={!draft.trim()}
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </div>
  );
};

export const FieldLabel: React.FC<{ children: React.ReactNode; htmlFor?: string }> = ({
  children,
  htmlFor,
}) => (
  <label
    htmlFor={htmlFor}
    className="mb-1 block text-xs font-black uppercase tracking-wide text-[color:var(--pp-muted)]"
  >
    {children}
  </label>
);
