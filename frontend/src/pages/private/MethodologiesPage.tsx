import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import Palia from '@/components/private/Palia';
import {
  METHODOLOGY_TOPICS,
  METHODOLOGY_BY_TOPIC,
  type MethodologyTopicId,
  type OsoExample,
} from '@/data/methodologies';
import { PageMenuIcon } from '@/data/menuIcons';

const CodeBlock: React.FC<{ code: string }> = ({ code }) => (
  <div className="mt-3 mb-2 min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900/95">
    <div className="flex items-center gap-2 border-b border-white/10 bg-slate-800/90 px-4 py-2">
      <span className="h-2 w-2 rounded-full bg-[#fea2bb]" aria-hidden />
      <span className="text-[11px] font-black tracking-wide text-[#fea2bb]">ΓΛΩΣΣΑ</span>
    </div>
    <pre className="max-w-full overflow-x-auto overscroll-x-contain p-4 font-mono text-sm leading-relaxed whitespace-pre text-slate-100">
      {code}
    </pre>
  </div>
);

const sectionHeadingClass =
  'scroll-mt-8 mt-12 first:mt-8 break-words text-xl sm:text-2xl font-black text-[#fea2bb] border-b border-[#fea2bb]/30 pb-3';

const blockTitleClass =
  'scroll-mt-6 mt-8 first:mt-0 flex w-full min-w-0 items-start gap-2.5 text-lg font-black tracking-tight text-gray-900 sm:text-xl dark:text-white before:mt-1 before:h-7 before:w-1 before:shrink-0 before:rounded-full before:bg-[#fea2bb]/90';

const TopicList: React.FC<{
  active: MethodologyTopicId;
  onPick: (id: MethodologyTopicId) => void;
}> = ({ active, onPick }) => (
  <ul className="flex flex-col gap-1">
    {METHODOLOGY_TOPICS.map((topic, index) => {
      const selected = active === topic.id;
      return (
        <li key={topic.id}>
          <button
            type="button"
            onClick={() => onPick(topic.id)}
            aria-current={selected ? 'page' : undefined}
            className={`flex min-h-11 w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-base font-bold leading-snug transition-colors touch-manipulation lg:text-sm ${
              selected
                ? 'border border-[#fea2bb] bg-[#fea2bb] text-gray-900 shadow-md'
                : 'border border-transparent text-gray-800 hover:bg-[#fea2bb]/15 dark:text-gray-100 dark:hover:bg-white/10'
            }`}
          >
            <span
              className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                selected ? 'bg-white/80 text-gray-900' : 'bg-[#fea2bb]/25 text-gray-800 dark:text-gray-100'
              }`}
              aria-hidden
            >
              {index + 1}
            </span>
            {topic.menuLabel}
          </button>
        </li>
      );
    })}
  </ul>
);

const ExampleList: React.FC<{ examples: OsoExample[] }> = ({ examples }) => (
  <div className="mt-6 flex min-w-0 flex-col gap-8 text-gray-800 dark:text-gray-100">
    {examples.map((example, index) => (
      <section key={`${index}-${example.sectionHeading ?? ''}-${example.title ?? ''}`} className="min-w-0">
        {example.sectionHeading && <h3 className={sectionHeadingClass}>{example.sectionHeading}</h3>}
        {example.title && (
          <h4 className={blockTitleClass}>
            <span className="min-w-0 break-words">
              {index + 1}. {example.title}
            </span>
          </h4>
        )}
        {example.parts?.map((part, partIndex) => (
          <div key={`${part.subtitle ?? partIndex}`} className="min-w-0">
            {part.subtitle && (
              <p className="mt-4 break-words text-base font-bold whitespace-pre-line text-gray-800 dark:text-gray-100">
                {part.subtitle}
              </p>
            )}
            {part.code && <CodeBlock code={part.code} />}
          </div>
        ))}
        {example.code && <CodeBlock code={example.code} />}
      </section>
    ))}
  </div>
);

const MethodologiesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('t') || '';
  const active: MethodologyTopicId = useMemo(() => {
    const ok = METHODOLOGY_TOPICS.some((x) => x.id === raw);
    return ok ? (raw as MethodologyTopicId) : METHODOLOGY_TOPICS[0].id;
  }, [raw]);
  const articleRef = useRef<HTMLElement>(null);
  const picked = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (raw && !METHODOLOGY_TOPICS.some((x) => x.id === raw)) {
      setSearchParams({ t: METHODOLOGY_TOPICS[0].id }, { replace: true });
    }
  }, [raw, setSearchParams]);

  useEffect(() => {
    if (!picked.current || !articleRef.current) return;
    if (window.matchMedia('(max-width: 1023px)').matches) {
      articleRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [active]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const setTopic = (id: MethodologyTopicId) => {
    picked.current = true;
    setMenuOpen(false);
    setSearchParams({ t: id }, { replace: true });
  };
  const content = METHODOLOGY_BY_TOPIC[active];
  const activeLabel = METHODOLOGY_TOPICS.find((topic) => topic.id === active)?.menuLabel;

  return (
    <div className="min-h-[100dvh] bg-[#fff5f4] px-3 py-6 sm:px-6 sm:py-8 dark:bg-[#2d1c48]">
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <header className="mb-6 flex items-center gap-4">
          <PageMenuIcon
            icon="methodologies"
            wrapperClassName="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ff97b2]/15 dark:bg-white/10"
            className="h-9 w-9"
          />
          <div>
            <h1 className="text-3xl font-black tracking-tight text-gray-900 sm:text-4xl dark:text-[#faf5ef]">
              Μεθοδολογίες
            </h1>
            <p className="mt-1 text-base text-gray-600 dark:text-gray-400">
              Τυπικά παραδείγματα σε ψευδογλώσσα (ΓΛΩΣΣΑ).
            </p>
          </div>
        </header>

        <div className="mb-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-[#fea2bb]/40 bg-white px-4 py-3 text-left shadow-md dark:border-white/15 dark:bg-[#3a2658]"
            aria-expanded={menuOpen}
            aria-controls="methodology-menu"
          >
            <span>
              <span className="block text-[11px] font-black tracking-wide text-[#fea2bb] uppercase">
                Θέματα
              </span>
              <span className="mt-0.5 block text-sm font-bold text-gray-900 dark:text-[#faf5ef]">
                {activeLabel}
              </span>
            </span>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200" aria-hidden>
              Μενού
            </span>
          </button>
        </div>

        {menuOpen &&
          createPortal(
            <div className="lg:hidden">
              <button
                type="button"
                className="fixed inset-0 z-[100] bg-[#2d1c48]/45"
                aria-label="Κλείσιμο μενού"
                onClick={() => setMenuOpen(false)}
              />
              <div
                id="methodology-menu"
                role="dialog"
                aria-modal="true"
                aria-label="Θέματα μεθοδολογιών"
                className="fixed inset-0 z-[110] flex flex-col bg-[#fff5f4] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] dark:bg-[#2d1c48] sm:inset-y-4 sm:left-4 sm:right-auto sm:w-[min(100vw-2rem,22rem)] sm:rounded-2xl sm:border sm:border-[#fea2bb]/30 sm:shadow-2xl sm:pt-0 dark:sm:border-white/15"
              >
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#fea2bb]/30 px-4 py-3 dark:border-white/15">
                  <p className="text-lg font-black text-gray-900 dark:text-white">Θέματα</p>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-[#fea2bb] text-gray-900"
                    aria-label="Κλείσιμο μενού"
                  >
                    <X size={22} aria-hidden />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
                  <TopicList active={active} onPick={setTopic} />
                </div>
              </div>
            </div>,
            document.body
          )}

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <nav
            aria-label="Θέματα μεθοδολογιών"
            className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto lg:block"
          >
            <div className="rounded-2xl border border-[#fea2bb]/30 bg-white/95 p-3 shadow-md dark:border-white/15 dark:bg-[#3a2658]/95">
              <p className="px-2 pb-2 text-[11px] font-black tracking-wide text-gray-500 uppercase dark:text-gray-400">
                Θέματα
              </p>
              <TopicList active={active} onPick={setTopic} />
            </div>
          </nav>

          <motion.article
            ref={articleRef}
            key={active}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="min-w-0 max-w-full scroll-mt-24 overflow-hidden rounded-2xl border border-[#fea2bb]/30 bg-white/95 p-5 shadow-xl sm:p-8 dark:border-white/15 dark:bg-[#3a2658]/95"
          >
            <p className="text-xs font-black tracking-wide text-[#fea2bb] uppercase">
              {METHODOLOGY_TOPICS.find((topic) => topic.id === active)?.menuLabel}
            </p>
            <h2 className="mt-2 break-words border-b border-[#fea2bb]/35 pb-3 text-2xl font-black tracking-tight text-gray-900 sm:text-3xl dark:border-white/15 dark:text-white">
              {content.theoryTitle}
            </h2>
            <p className="mt-4 rounded-xl bg-[#fea2bb]/15 px-4 py-3 text-base leading-6 text-gray-700 dark:bg-white/10 dark:text-gray-200">
              {content.description}
            </p>
            {content.pdfPath ? (
              <div className="mt-6">
                <Palia pdfPath={content.pdfPath} fileName="Από το ερώτημα στη μεθοδολογία.pdf" />
              </div>
            ) : (
              <ExampleList examples={content.examples} />
            )}
          </motion.article>
        </div>
      </div>
    </div>
  );
};

export default MethodologiesPage;
