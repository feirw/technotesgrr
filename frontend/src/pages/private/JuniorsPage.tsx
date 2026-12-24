import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Download, ExternalLink } from 'lucide-react';
import {
  findJuniorChapter,
  findJuniorGrade,
  findJuniorLevel,
  JUNIOR_LEVELS,
  type JuniorChapter,
  type JuniorGrade,
  type JuniorLevel,
} from '@/data/juniors';

const shell =
  'min-h-screen bg-[#ff97b2] px-4 py-10 text-gray-900 dark:bg-[#2d1c48] dark:text-gray-100 sm:px-6 sm:py-14';
const card =
  'block rounded-2xl border-2 border-[#f07f97]/30 bg-white/90 px-4 py-5 shadow-md transition-colors hover:border-[#f07f97] hover:bg-[#fff5f8] dark:border-white/15 dark:bg-[#3a2658]/90 dark:hover:bg-white/10';
const softButton =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#f07f97]/30 bg-white px-4 py-2 font-semibold text-[#c2185b] hover:border-[#f07f97] dark:border-white/15 dark:bg-[#3a2658] dark:text-[#ffc4d6]';

const Soon: React.FC<{ title: string; body: string }> = ({ title, body }) => (
  <div className="mx-auto max-w-lg rounded-2xl border-2 border-[#f07f97]/30 bg-white/90 px-6 py-8 text-center shadow-md dark:border-white/15 dark:bg-[#3a2658]/90">
    <h2 className="text-2xl font-black">{title}</h2>
    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{body}</p>
    <p className="mt-4 inline-flex rounded-full bg-[#f07f97] px-4 py-2 text-sm font-bold text-white">
      Σύντομα κοντά σας
    </p>
  </div>
);

const Crumb: React.FC<{ items: Array<{ to: string; label: string }> }> = ({ items }) => (
  <nav aria-label="Διαδρομή" className="mb-6 text-sm font-bold text-gray-800 dark:text-[#fff5f8]">
    <ol className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <li key={item.to} className="flex gap-2">
          {index > 0 ? <span aria-hidden>/</span> : null}
          <Link to={item.to} className="underline decoration-[#e06d88] underline-offset-4">
            {item.label}
          </Link>
        </li>
      ))}
    </ol>
  </nav>
);

const NotesPdf: React.FC<{ title: string; path: string }> = ({ title, path }) => {
  const fileUrl = useMemo(() => new URL(path, window.location.origin).href, [path]);
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className={softButton}>
          Άνοιγμα σε νέα καρτέλα
          <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
        <a href={fileUrl} download className={softButton}>
          Λήψη
          <Download className="h-4 w-4" aria-hidden />
        </a>
      </div>
      <div className="relative h-[min(82vh,880px)] overflow-hidden rounded-2xl border-2 border-[#f07f97]/25 bg-white shadow-xl dark:border-white/15 dark:bg-[#3a2658]">
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
            <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">
              Δεν ήταν δυνατή η προβολή του PDF. Άνοιξέ το σε νέα καρτέλα ή κατέβασέ το.
            </p>
          </div>
        ) : (
          <iframe
            title={title}
            src={`${fileUrl}#view=FitH&toolbar=1`}
            className="block h-full w-full border-0 bg-white"
            onError={() => setFailed(true)}
          />
        )}
      </div>
    </div>
  );
};

const Landing: React.FC = () => (
  <div className={shell}>
    <div className="mx-auto max-w-4xl">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">For Juniors</h1>
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 sm:text-base">
          Πληροφορική και Μαθηματικά για γυμνάσιο και λύκειο.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {JUNIOR_LEVELS.map((level) => (
          <Link key={level.id} to={`/for-juniors/${level.id}`} className={card}>
            <h2 className="text-2xl font-black">{level.title}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{level.description}</p>
          </Link>
        ))}
        <Link to="/for-juniors/algebra-gymnasiou" className={card}>
          <span className="inline-flex rounded-full bg-[#f07f97] px-3 py-0.5 text-xs font-bold text-white">
            Μαθηματικά
          </span>
          <h2 className="mt-2 text-2xl font-black">Άλγεβρα Γυμνασίου</h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            Α΄, Β΄ και Γ΄ Γυμνασίου: θεωρία σε ερωτήσεις, διαδραστικά, κουίζ και λυμένες ασκήσεις.
          </p>
        </Link>
      </div>
    </div>
  </div>
);

const LevelView: React.FC<{ level: JuniorLevel }> = ({ level }) => (
  <div className={shell}>
    <div className="mx-auto max-w-4xl">
      <Crumb
        items={[
          { to: '/for-juniors', label: 'For Juniors' },
          { to: `/for-juniors/${level.id}`, label: level.title },
        ]}
      />
      <h1 className="mb-6 text-3xl font-black tracking-tight">{level.title}</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {level.grades.map((grade) => (
          <Link
            key={grade.id}
            to={`/for-juniors/${level.id}/${grade.id}`}
            className={`${card} text-center`}
          >
            <h2 className="text-xl font-black">{grade.title}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {grade.notesPdf
                ? 'Σημειώσεις'
                : grade.chapters.length === 0
                  ? 'Σύντομα κοντά σας'
                  : `${grade.chapters.length} κεφάλαια`}
            </p>
          </Link>
        ))}
      </div>
    </div>
  </div>
);

const GradeView: React.FC<{ level: JuniorLevel; grade: JuniorGrade }> = ({ level, grade }) => (
  <div className={shell}>
    <div className="mx-auto max-w-5xl">
      <Crumb
        items={[
          { to: '/for-juniors', label: 'For Juniors' },
          { to: `/for-juniors/${level.id}`, label: level.title },
          { to: `/for-juniors/${level.id}/${grade.id}`, label: grade.title },
        ]}
      />
      <h1 className="mb-6 text-3xl font-black tracking-tight">{grade.title}</h1>
      {grade.notesPdf ? (
        <NotesPdf title={`Σημειώσεις ${grade.title}`} path={grade.notesPdf} />
      ) : null}
      {grade.chapters.length > 0 ? (
        <ul className={`grid gap-3 ${grade.notesPdf ? 'mt-6' : ''}`}>
          {grade.chapters.map((chapter) => (
            <li key={chapter.slug}>
              <Link to={`/for-juniors/${level.id}/${grade.id}/${chapter.slug}`} className={card}>
                <span className="font-black">{chapter.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {!grade.notesPdf && grade.chapters.length === 0 ? (
        <Soon title={grade.title} body="Τα κεφάλαια αυτής της τάξης δεν έχουν μπει ακόμα." />
      ) : null}
    </div>
  </div>
);

const ChapterView: React.FC<{ level: JuniorLevel; grade: JuniorGrade; chapter: JuniorChapter }> = ({
  level,
  grade,
  chapter,
}) => (
  <div className={shell}>
    <div className="mx-auto max-w-3xl">
      <Crumb
        items={[
          { to: '/for-juniors', label: 'For Juniors' },
          { to: `/for-juniors/${level.id}`, label: level.title },
          { to: `/for-juniors/${level.id}/${grade.id}`, label: grade.title },
          { to: `/for-juniors/${level.id}/${grade.id}/${chapter.slug}`, label: chapter.title },
        ]}
      />
      <h1 className="mb-6 text-3xl font-black tracking-tight">{chapter.title}</h1>
      {chapter.blocks.length === 0 ? (
        <Soon
          title={chapter.title}
          body="Οι σημειώσεις αυτού του κεφαλαίου δεν έχουν γραφτεί ακόμα."
        />
      ) : (
        <article className="space-y-4 rounded-2xl border-2 border-[#f07f97]/30 bg-white/90 p-5 shadow-md dark:border-white/15 dark:bg-[#3a2658]/90">
          {chapter.blocks.map((block, index) =>
            block.type === 'heading' ? (
              <h2 key={index} className="text-xl font-black">
                {block.text}
              </h2>
            ) : (
              <p key={index} className="text-base leading-7">
                {block.text}
              </p>
            )
          )}
          {chapter.quizPath ? (
            <Link
              to={chapter.quizPath}
              className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#f07f97] to-[#e06d88] px-5 py-3 font-bold text-white shadow-lg"
            >
              Quiz κεφαλαίου
            </Link>
          ) : null}
        </article>
      )}
    </div>
  </div>
);

const JuniorsPage: React.FC = () => {
  const params = useParams<{ level?: string; grade?: string; chapter?: string }>();
  const level = params.level ? findJuniorLevel(params.level) : null;
  const grade = level && params.grade ? findJuniorGrade(level, params.grade) : null;
  const chapter = grade && params.chapter ? findJuniorChapter(grade, params.chapter) : null;

  if (params.chapter) {
    if (!level || !grade || !chapter) {
      return (
        <div className={shell}>
          <Soon title="Δεν βρέθηκε" body="Αυτό το κεφάλαιο δεν υπάρχει στη λίστα." />
        </div>
      );
    }
    return <ChapterView level={level} grade={grade} chapter={chapter} />;
  }
  if (params.grade) {
    if (!level || !grade) {
      return (
        <div className={shell}>
          <Soon title="Δεν βρέθηκε" body="Αυτή η τάξη δεν υπάρχει στη λίστα." />
        </div>
      );
    }
    return <GradeView level={level} grade={grade} />;
  }
  if (params.level === 'algebra-gymnasiou-simeioseis.html') {
    return <Navigate to="/for-juniors/algebra-gymnasiou" replace />;
  }
  if (params.level) {
    if (!level) {
      return (
        <div className={shell}>
          <Soon title="Δεν βρέθηκε" body="Αυτή η βαθμίδα δεν υπάρχει στη λίστα." />
        </div>
      );
    }
    return <LevelView level={level} />;
  }
  return <Landing />;
};

export default JuniorsPage;
