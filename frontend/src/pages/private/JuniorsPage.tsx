import React from 'react';
import { Link, useParams } from 'react-router-dom';
import PixelSprite from '@/components/shared/PixelSprite';
import {
  findJuniorChapter,
  findJuniorGrade,
  findJuniorLevel,
  JUNIOR_LEVELS,
  type JuniorChapter,
  type JuniorGrade,
  type JuniorLevel,
} from '@/data/juniors';
import { MASCOT } from '@/pixel/sprites';

const shell =
  'min-h-screen bg-[#ff97b2] px-4 py-10 text-gray-900 dark:bg-[#2d1c48] dark:text-gray-100 sm:px-6 sm:py-14';
const card =
  'border-4 border-[#2d1c48] bg-white p-5 shadow-[6px_6px_0_#2d1c48] dark:bg-[#3a2658] dark:text-white';

const Soon: React.FC<{ title: string; body: string }> = ({ title, body }) => (
  <div className={`${card} mx-auto max-w-lg text-center`}>
    <PixelSprite sprite={MASCOT} scale={6} label="Η Νότα, η μασκότ του technotesgr" className="mx-auto" />
    <h2 className="mt-4 text-2xl font-black">{title}</h2>
    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{body}</p>
    <p className="mt-4 inline-block bg-[#e06d88] px-4 py-2 text-sm font-black text-white">Σύντομα κοντά σας</p>
  </div>
);

const Crumb: React.FC<{ items: Array<{ to: string; label: string }> }> = ({ items }) => (
  <nav aria-label="Διαδρομή" className="mb-6 text-sm font-bold text-[#2d1c48] dark:text-[#fff5f8]">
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

const Landing: React.FC = () => (
  <div className={shell}>
    <div className="mx-auto max-w-4xl">
      <header className="mb-8 text-center">
        <PixelSprite sprite={MASCOT} scale={5} label="Η Νότα" className="mx-auto" />
        <h1 className="mt-4 text-3xl font-black sm:text-4xl">For Juniors</h1>
        <p className="mt-2 text-sm sm:text-base">Πληροφορική για γυμνάσιο και λύκειο.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {JUNIOR_LEVELS.map((level) => (
          <Link key={level.id} to={`/for-juniors/${level.id}`} className={`${card} block hover:bg-[#fff5f8] dark:hover:bg-white/10`}>
            <h2 className="text-2xl font-black">{level.title}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{level.description}</p>
          </Link>
        ))}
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
      <h1 className="mb-6 text-3xl font-black">{level.title}</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {level.grades.map((grade) => (
          <Link
            key={grade.id}
            to={`/for-juniors/${level.id}/${grade.id}`}
            className={`${card} block text-center hover:bg-[#fff5f8] dark:hover:bg-white/10`}
          >
            <h2 className="text-xl font-black">{grade.title}</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {grade.chapters.length === 0 ? 'Σύντομα κοντά σας' : `${grade.chapters.length} κεφάλαια`}
            </p>
          </Link>
        ))}
      </div>
    </div>
  </div>
);

const GradeView: React.FC<{ level: JuniorLevel; grade: JuniorGrade }> = ({ level, grade }) => (
  <div className={shell}>
    <div className="mx-auto max-w-3xl">
      <Crumb
        items={[
          { to: '/for-juniors', label: 'For Juniors' },
          { to: `/for-juniors/${level.id}`, label: level.title },
          { to: `/for-juniors/${level.id}/${grade.id}`, label: grade.title },
        ]}
      />
      <h1 className="mb-6 text-3xl font-black">{grade.title}</h1>
      {grade.chapters.length === 0 ? (
        <Soon title={grade.title} body="Τα κεφάλαια αυτής της τάξης δεν έχουν μπει ακόμα." />
      ) : (
        <ul className="grid gap-3">
          {grade.chapters.map((chapter) => (
            <li key={chapter.slug}>
              <Link
                to={`/for-juniors/${level.id}/${grade.id}/${chapter.slug}`}
                className={`${card} block hover:bg-[#fff5f8] dark:hover:bg-white/10`}
              >
                <span className="font-black">{chapter.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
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
      <h1 className="mb-6 text-3xl font-black">{chapter.title}</h1>
      {chapter.blocks.length === 0 ? (
        <Soon title={chapter.title} body="Οι σημειώσεις αυτού του κεφαλαίου δεν έχουν γραφτεί ακόμα." />
      ) : (
        <article className={`${card} space-y-4`}>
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
            <Link to={chapter.quizPath} className="inline-flex min-h-11 items-center bg-[#e06d88] px-4 py-3 font-bold text-white">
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
