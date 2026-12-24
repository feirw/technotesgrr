import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MENU_ICONS, MenuIconImg } from '@/data/menuIcons';
import { OptimizedImg } from '@/components/shared/OptimizedImg';
import { getPreferredTheme } from '@/utils/theme';
import { HOME_FAQ } from '@/data/homeFaq';
import { useAuth } from '@/context/AuthContext';
// Newsletter: κρυμμένο μέχρι να ολοκληρωθεί η ρύθμιση. Για να ξαναμπεί, βγάλε τα σχόλια εδώ και πιο κάτω.
// import NewsletterSignup from '@/components/newsletter/NewsletterSignup';

// --- Types & Interfaces ---

interface Review {
  name: string;
  rating: number;
  description: string;
}

interface FeatureCategoryItem {
  label: string;
  path: string;
  iconSrc: string;
}

interface FeatureCategory {
  title: string;
  desc: string;
  items: FeatureCategoryItem[];
}

// ---------- MOCK DATA ----------

const HERO_LIGHT_SRC = '/images/home%20page/pixel-bg-light-4k.png';
const HERO_DARK_SRC = '/images/home%20page/pixel-bg-dark-4k.png';
const HERO_LIGHT_WEBP =
  '/images/home%20page/pixel-bg-light-828.webp 828w, /images/home%20page/pixel-bg-light-1600.webp 1600w';
const HERO_DARK_WEBP =
  '/images/home%20page/pixel-bg-dark-828.webp 828w, /images/home%20page/pixel-bg-dark-1600.webp 1600w';
const HERO_LIGHT_AVIF =
  '/images/home%20page/pixel-bg-light-828.avif 828w, /images/home%20page/pixel-bg-light-1600.avif 1600w';
const HERO_DARK_AVIF =
  '/images/home%20page/pixel-bg-dark-828.avif 828w, /images/home%20page/pixel-bg-dark-1600.avif 1600w';

const reviewsData: Review[] = [
  {
    name: 'Ρία Κ. Απόφοιτη 2025',
    rating: 5,
    description:
      'Οι σημειώσεις είναι εξαιρετικές! Με βοήθησαν πάρα πολύ να κατανοήσω την ύλη της πληροφορικής. Το quiz είναι διασκεδαστικό και εκπαιδευτικό!',
  },
  {
    name: "Χριστίνα Σ. Μαθήτρια Γ' Λυκείου",
    rating: 5,
    description:
      'Φανταστικό site! Οι flashcards με βοήθησαν να επαναλάβω γρήγορα όλες τις έννοιες. Τώρα νιώθω πιο σίγουρος για τις πανελλαδικές!',
  },
  {
    name: "Ντέμυ Λ. Μαθήτρια Γ' Λυκείου",
    rating: 5,
    description:
      'Πολύ καλή πλατφόρμα για προετοιμασία! Οι οπτικοποιήσεις των αλγορίθμων είναι πολύ χρήσιμες. Συνιστώ ανεπιφύλακτα!',
  },
  {
    name: "Βικτώρια Κ. Μαθητρια Γ' Λυκείου",
    rating: 5,
    description: 'Οι ερωτήσεις είναι πολύ καλά δομημένες και με προετοιμάζουν σωστά.',
  },
  {
    name: "Αγγελική Β. Μαθήτρια Β' Λυκείου",
    rating: 5,
    description:
      'Εξαιρετικό εργαλείο μελέτης! Τα παιχνίδια οπτικοποίησης με βοήθησαν να καταλάβω καλύτερα τους αλγορίθμους. Ευχαριστώ πολύ!',
  },
];

const featureCategoriesData: FeatureCategory[] = [
  {
    title: 'Για πριν τις πανελλήνιες',
    desc: 'Όλα τα εργαλεία μελέτης και εξάσκησης για να φτάσεις προετοιμασμένος/η στις εξετάσεις.',
    items: [
      { label: 'Online Μαθήματα', path: '/online-mathimata', iconSrc: MENU_ICONS.onlineLessons },
      { label: 'Flashcards', path: '/flashcards', iconSrc: MENU_ICONS.flashcards },
      { label: 'Quiz', path: '/quiz', iconSrc: MENU_ICONS.quiz },
      { label: 'Ασκήσεις', path: '/askiseis', iconSrc: MENU_ICONS.askiseis },
      { label: 'Παλιά Θέματα', path: '/paliathemata', iconSrc: MENU_ICONS.paliathemata },
      { label: 'Μεθοδολογίες', path: '/methodologies', iconSrc: MENU_ICONS.methodologies },
      { label: 'Οπτικοποίηση δομών', path: '/domes-dedomenon', iconSrc: MENU_ICONS.dataStructures },
      { label: 'Διερμηνευτής ΓΛΩΣΣΑΣ', path: '/gloglossa', iconSrc: MENU_ICONS.gloglossa },
      { label: 'Σχολικά βιβλία', path: '/vivlia', iconSrc: MENU_ICONS.vivlia },
      { label: 'Χρονόμετρο μελέτης', path: '/study-timer', iconSrc: MENU_ICONS.studyTimer },
      { label: 'Planner 2027', path: '/planner-2027', iconSrc: MENU_ICONS.planner2027 },
      {
        label: 'Παρακολούθηση ύλης',
        path: '/progress-tracker',
        iconSrc: MENU_ICONS.progressTracker,
      },
    ],
  },
  {
    title: 'Για μετά τις πανελλήνιες',
    desc: 'Οδηγός για σχολές, μόρια και τα επόμενα βήματα μετά τις εξετάσεις.',
    items: [
      { label: 'Σχολές', path: '/sxoles', iconSrc: MENU_ICONS.schools },
      {
        label: 'Βάσεις Σχολών',
        path: '/ypologismos-morion',
        iconSrc: MENU_ICONS.ypologismosMorion,
      },
      { label: 'Συντελεστές', path: '/syntelestes-sxolon', iconSrc: MENU_ICONS.syntelestesSxolon },
      {
        label: 'Αντιστοιχίες Σχολών',
        path: '/antistoixies-sxolon',
        iconSrc: MENU_ICONS.antistixia,
      },
      { label: 'Μετεγγραφές', path: '/meteggrafes', iconSrc: MENU_ICONS.meteggrafes },
      {
        label: 'Μελλοντικές Καριέρες & Προσανατολισμός',
        path: '/prosanatolismos',
        iconSrc: MENU_ICONS.prosanatolismos,
      },
      {
        label: 'Προσανατολισμός Πληροφορικής',
        path: '/prosanatolismos-pliroforikis',
        iconSrc: MENU_ICONS.prosanatolismosPliroforikis,
      },
      { label: 'ΣΑΕΚ', path: '/saek', iconSrc: MENU_ICONS.saek },
      { label: 'Πρόβα Μηχανογραφικού', path: '/mixanografiko', iconSrc: MENU_ICONS.mixanografiko },
    ],
  },
];

const faqData = HOME_FAQ;

/** Κοραλί (ζεστό): κύριο `#ff8f8e`, accent `#ff6b7a`, hover `#e85563`, ανοιχτό `#ffb0a4`. */

/** Διεύθυνση: +1 = επόμενη κριτική (μπαίνει από δεξιά), -1 = προηγούμενη (από αριστερά). */
const reviewCarouselVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 64 : -64,
    opacity: 0,
    scale: 0.97,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -64 : 64,
    opacity: 0,
    scale: 0.97,
  }),
};

// ---------- Sub-Components ----------

interface SectionProps {
  id: string;
  title?: string;
  subtitle?: string;
  className?: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ id, title, subtitle, className = '', children }) => (
  <section
    id={id}
    className={`py-20 relative overflow-hidden ${className}`}
    style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 480px' }}
  >
    <div className="container mx-auto px-6 relative z-10">
      {title && (
        <header className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight text-[#2d1c48] dark:text-[#faf5ef] mb-4 drop-shadow-sm">
            {title}
          </h2>

          {subtitle && (
            <p className="text-lg text-[#3a2658] dark:text-[#fffdfb] max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
        </header>
      )}
      {children}
    </div>
  </section>
);

const CategoryCard: React.FC<FeatureCategory> = ({ title, desc, items }) => (
  <motion.div
    className="group relative bg-white dark:bg-[#3a2658] rounded-3xl shadow-xl p-8 sm:p-10 border border-[#f07f97]/35 dark:border-[#f07f97]/25 overflow-hidden"
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    transition={{ duration: 0.6 }}
    whileHover={{
      y: -6,
      boxShadow: '0 25px 50px -12px rgba(232, 86, 100, 0.26)',
      transition: { duration: 0.3 },
    }}
  >
    <div className="absolute -inset-0.5 bg-[#f07f97] rounded-3xl blur opacity-0 group-hover:opacity-15 transition duration-500 pointer-events-none" />

    <div className="relative z-10">
      <h3 className="text-2xl sm:text-3xl font-black mb-3 text-[#f07f97]">{title}</h3>
      <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-8">{desc}</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {items.map((item) => (
          <Link
            key={item.label}
            to={item.path}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-2 rounded-2xl border border-[#f07f97]/25 dark:border-white/10 bg-coral-wash/60 dark:bg-white/5 hover:bg-[#f07f97]/15 dark:hover:bg-[#f07f97]/15 hover:border-[#f07f97] px-3 py-4 text-center transition-colors"
          >
            <MenuIconImg
              src={item.iconSrc}
              className="w-10 h-10 sm:w-12 sm:h-12"
              loading="lazy"
              fetchPriority="low"
            />
            <span className="text-base lg:text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  </motion.div>
);

const HeroBackground: React.FC = () => {
  const [isDark, setIsDark] = useState(() => getPreferredTheme() === 'dark');

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden>
      <picture key={isDark ? 'dark' : 'light'}>
        <source type="image/avif" srcSet={isDark ? HERO_DARK_AVIF : HERO_LIGHT_AVIF} sizes="100vw" />
        <source type="image/webp" srcSet={isDark ? HERO_DARK_WEBP : HERO_LIGHT_WEBP} sizes="100vw" />
        <img
          src={isDark ? HERO_DARK_SRC : HERO_LIGHT_SRC}
          width={3840}
          height={2160}
          alt=""
          className="h-full w-full object-cover object-bottom"
          decoding="async"
          loading="eager"
          fetchPriority="high"
        />
      </picture>
    </div>
  );
};

const REVIEW_STARS_IMG = '/images/home%20page/stars-removebg-preview.png';

const StarRating: React.FC<{ value?: number }> = ({ value = 0 }) => {
  const clamped = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div className="flex justify-center gap-2 sm:gap-3" aria-label={`Βαθμολογία ${clamped} από 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <motion.span
          key={i}
          className="inline-flex"
          aria-hidden="true"
          initial={{ scale: 0, rotate: -180, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{
            type: 'spring',
            stiffness: 260,
            damping: 20,
            delay: i * 0.08,
          }}
        >
          <OptimizedImg
            src={REVIEW_STARS_IMG}
            alt=""
            loading="lazy"
            className={`w-16 h-16 sm:w-20 sm:h-20 object-contain ${i < clamped ? 'opacity-100' : 'opacity-25 grayscale'}`}
          />
        </motion.span>
      ))}
    </div>
  );
};

interface FAQItemProps {
  question: string;
  answer: string;
  index: number;
}

const FAQItem: React.FC<FAQItemProps> = ({ question, answer, index }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <motion.div
      className="bg-white/80 dark:bg-[#3a2658]/90 backdrop-blur-xl rounded-2xl shadow-lg border border-gray-200/50 dark:border-white/15 overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay: index * 0.1 }}
    >
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-5 flex items-center justify-between text-left group"
        whileHover={{ backgroundColor: 'rgba(240, 127, 151, 0.1)' }}
      >
        <h3 className="text-lg font-bold text-gray-900 dark:text-white pr-8 group-hover:text-[#f07f97] transition-colors">
          {question}
        </h3>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.3 }}
          className="flex-shrink-0"
        >
          <svg
            className="w-6 h-6 text-[#f07f97]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </motion.div>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="px-6 pt-3 pb-5 text-gray-600 dark:text-gray-300 leading-relaxed">
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ---------- Main Component ----------

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isMobile;
}

const HomePage: React.FC = () => {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewDirection, setReviewDirection] = useState(1);

  const reviewCount = reviewsData.length;
  const goNextReview = useCallback(() => {
    setReviewDirection(1);
    setReviewIndex((i) => (i + 1) % reviewCount);
  }, [reviewCount]);
  const goPrevReview = useCallback(() => {
    setReviewDirection(-1);
    setReviewIndex((i) => (i - 1 + reviewCount) % reviewCount);
  }, [reviewCount]);

  return (
    <MotionConfig reducedMotion={isMobile ? 'always' : 'user'}>
      <div className="min-h-screen transition-colors duration-500 bg-[#fe89b4] dark:bg-[#41245c]">
        {/* 🚀 HERO SECTION 🚀 */}
        <section className="relative flex min-h-[calc(100svh-5rem)] w-full items-center justify-center md:min-h-[calc(100dvh-5rem)]">
          <HeroBackground />
          <div className="container mx-auto px-4 sm:px-6 relative z-10 text-center py-16 sm:py-20 -translate-y-16 sm:-translate-y-24 md:-translate-y-28">
            <h1 className="text-5xl sm:text-6xl md:text-8xl lg:text-9xl font-black mb-4 sm:mb-6 text-[#2d1c48] dark:text-[#f07f97] drop-shadow-lg leading-tight tracking-tight">
              Technotes
            </h1>

            <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-[#3a2658] dark:text-gray-200 mb-8 md:mb-12 max-w-3xl mx-auto leading-relaxed">
              Η <span className="font-bold text-[#2d1c48] dark:text-white">ιδανική πλατφόρμα</span>{' '}
              προετοιμασίας για τις Πανελλήνιες Πληροφορικής, εντελώς{' '}
              <span className="font-bold text-[#2d1c48] dark:text-white">ΔΩΡΕΑΝ!</span>
            </p>

            <div className="flex items-center justify-center">
              <motion.div whileTap={{ scale: 0.98 }}>
                <Link
                  to={user ? '/proetoimasia' : '/login?redirect=%2Fproetoimasia'}
                  className="hero-cta-glow relative inline-flex items-center gap-3 px-10 py-5 text-lg sm:text-xl bg-white hover:bg-[#fff5f8] text-[#e06d88] font-extrabold rounded-full transition-colors transition-transform hover:-translate-y-1"
                >
                  <span>Ξεκίνα την προετοιμασία</span>
                </Link>
              </motion.div>
            </div>
          </div>
        </section>

        <Section id="features" title="Τι προσφέρουμε:">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 max-w-5xl mx-auto">
            {featureCategoriesData.map((category) => (
              <CategoryCard key={category.title} {...category} />
            ))}
          </div>
        </Section>

        {/* Reviews Section */}
        <Section id="reviews" title="Τι λένε οι μαθητές μας;">
          <motion.div
            className="max-w-2xl mx-auto px-2 sm:px-0"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="relative pt-3 pb-1">
              {/* «Δεύτερη κάρτα» πίσω για αίσθηση στοίβας */}
              <div
                className="pointer-events-none absolute left-3 right-3 top-5 bottom-0 rounded-3xl bg-white/70 dark:bg-[#2d1c48]/55 border border-[#f07f97]/20 dark:border-white/15 shadow-lg scale-[0.97] -z-10"
                aria-hidden
              />
              <div className="relative min-h-[320px] sm:min-h-[290px] md:min-h-[250px]">
                <AnimatePresence initial={false} custom={reviewDirection} mode="wait">
                  <motion.div
                    key={reviewIndex}
                    custom={reviewDirection}
                    variants={reviewCarouselVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 flex flex-col justify-center rounded-3xl border-2 border-[#f07f97]/35 dark:border-[#f07f97]/25 bg-white dark:bg-[#2d1c48] p-8 sm:p-10 shadow-[0_20px_50px_-12px_rgba(240,127,151,0.28),0_8px_24px_-8px_rgba(0,0,0,0.12)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] ring-1 ring-black/5 dark:ring-white/10"
                  >
                    <div
                      className="absolute top-0 left-6 right-6 h-1 rounded-full bg-gradient-to-r from-transparent via-[#f07f97] to-transparent opacity-80"
                      aria-hidden
                    />
                    <StarRating value={reviewsData[reviewIndex].rating} />
                    <p className="text-gray-700 dark:text-gray-200 mt-4 text-base sm:text-lg leading-relaxed italic">
                      "{reviewsData[reviewIndex].description}"
                    </p>
                    <p className="text-[#f07f97] font-bold mt-4 mb-1 text-right">
                      {reviewsData[reviewIndex].name}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div
              className="flex justify-center items-center gap-4 mt-10"
              aria-label="Πλοήγηση κριτικών"
            >
              <button
                type="button"
                onClick={goPrevReview}
                aria-label="Προηγούμενη κριτική"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#2d1c48]/25 bg-white/50 text-[#2d1c48] shadow-sm transition hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d1c48]/40 dark:border-white/70 dark:bg-white/15 dark:text-white dark:hover:bg-white/25 dark:focus-visible:ring-white/80"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden />
              </button>
              <button
                type="button"
                onClick={goNextReview}
                aria-label="Επόμενη κριτική"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#2d1c48]/25 bg-white/50 text-[#2d1c48] shadow-sm transition hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d1c48]/40 dark:border-white/70 dark:bg-white/15 dark:text-white dark:hover:bg-white/25 dark:focus-visible:ring-white/80"
              >
                <ChevronRight className="h-6 w-6" aria-hidden />
              </button>
            </div>
          </motion.div>
        </Section>

        {/* <NewsletterSignup /> */}

        {/* FAQ Section */}
        <Section id="faq" title="Συχνές Ερωτήσεις">
          <div className="max-w-3xl mx-auto space-y-4">
            {faqData.map((faq, index) => (
              <FAQItem key={index} {...faq} index={index} />
            ))}
          </div>
        </Section>
      </div>
    </MotionConfig>
  );
};

export default HomePage;
