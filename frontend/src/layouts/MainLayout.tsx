import React, { useState, useMemo, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import {
  Menu,
  X,
  // ShoppingBag,
  LucideIcon,
  ChevronDown,
  Instagram,
  Linkedin,
  Youtube,
  Music2,
  // LogIn,
  // LogOut,
} from 'lucide-react';
import { toggleTheme, getPreferredTheme, THEME_EVENT, type Theme } from '@/utils/theme';
import { loadPlanner2027Page, prefetchCriticalPrivateRoutes } from '@/routes/routes';
import { getBackendUrlCandidates } from '@/utils/backendUrl';
import CookieConsent from '@/components/shared/CookieConsent';
import { MENU_ICONS, MenuNavIcon, prefetchAllMenuIcons, prefetchMenuIcons } from '@/data/menuIcons';
import { TERMS_LAST_UPDATED } from '@/data/legalDates';
import { PREP_TOOLS } from '@/data/prepTools';
import { DISCORD_INVITE_URL } from '@/seo/siteMeta';
import { OptimizedImg } from '@/components/shared/OptimizedImg';
import { AuthNavDesktop, AuthNavMobile } from '@/components/auth/AuthNavMenu';
import { useAuth } from '@/context/AuthContext';

const Snowfall = React.lazy(() => import('@/components/shared/Snowfall'));

const DiscordIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 640 512" aria-hidden="true" fill="currentColor">
    <path d="M524.5 69.8a1.5 1.5 0 0 0-.8-.7A485.1 485.1 0 0 0 404.1 32a1.8 1.8 0 0 0-1.9.9 337.5 337.5 0 0 0-14.9 30.6 447.8 447.8 0 0 0-134.4 0 309.5 309.5 0 0 0-15.1-30.6 1.9 1.9 0 0 0-1.9-.9A483.7 483.7 0 0 0 116.1 69.1a1.7 1.7 0 0 0-.8.7C39.1 183.7 18.2 294.7 28.4 404.4a2 2 0 0 0 .8 1.4A487.7 487.7 0 0 0 176 479.9a1.9 1.9 0 0 0 2.1-.7 348.2 348.2 0 0 0 30-48.8 1.9 1.9 0 0 0-1-2.6 321.2 321.2 0 0 1-45.9-21.9 1.9 1.9 0 0 1-.2-3.1c3.1-2.3 6.2-4.7 9.1-7.1a1.8 1.8 0 0 1 1.9-.3c96.2 43.9 200.4 43.9 295.5 0a1.8 1.8 0 0 1 1.9.2c2.9 2.4 6 4.9 9.1 7.2a1.9 1.9 0 0 1-.2 3.1 301.4 301.4 0 0 1-45.9 21.8 1.9 1.9 0 0 0-1 2.6 391.1 391.1 0 0 0 30 48.8 1.9 1.9 0 0 0 2.1.7A486 486 0 0 0 610.7 405.7a1.9 1.9 0 0 0 .8-1.4c12.2-126.7-20.6-236.8-87-334.5zM222.5 337.6c-29 0-52.8-26.6-52.8-59.2s23.4-59.2 52.8-59.2c29.7 0 53.3 26.8 52.8 59.2 0 32.7-23.4 59.2-52.8 59.2zm195.4 0c-29 0-52.8-26.6-52.8-59.2s23.4-59.2 52.8-59.2c29.7 0 53.3 26.8 52.8 59.2 0 32.7-23.2 59.2-52.8 59.2z" />
  </svg>
);

const DARK_THEME_ICON = '/images/home%20page/starr.png';
const LIGHT_THEME_ICON = '/images/home%20page/sun.png';

// --- Constants & Animations ---

const fadeIn = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6 },
};

// --- Interfaces ---
interface NavButtonProps {
  to: string;
  children: React.ReactNode;
  iconSrc?: string;
  iconLabel?: string;
}

interface MobileNavButtonProps {
  to: string;
  children: React.ReactNode;
  icon?: LucideIcon;
  iconSrc?: string;
  iconLabel?: string;
  onClick: () => void;
  /** Παράκαμψη isActive (π.χ. `/methodologies?t=...`). */
  isActiveOverride?: boolean;
}

interface MainLayoutProps {
  children?: React.ReactNode;
}

// --- Components ---

// --- Menu structure ---

type MenuLinkItem = {
  to: string;
  label: string;
  iconSrc?: string;
  onPrefetch?: () => void;
};

const PREP_MENU_ITEMS: MenuLinkItem[] = PREP_TOOLS.map((item) => {
  if (item.to === '/planner-2027') {
    return { ...item, onPrefetch: () => void loadPlanner2027Page().catch(() => {}) };
  }
  if (item.to === '/vivlia') {
    return {
      ...item,
      onPrefetch: () => {
        void import('@/pages/public/VivliaPage').then((m) => m.prefetchVivliaPdfs());
      },
    };
  }
  return item;
});

const SCHOOLS_MENU_ITEMS: MenuLinkItem[] = [
  { to: '/sxoles', label: 'Σχολές', iconSrc: MENU_ICONS.schools },
  { to: '/syntelestes-sxolon', label: 'Συντελεστές Σχολών', iconSrc: MENU_ICONS.syntelestesSxolon },
  { to: '/prosanatolismos', label: 'Προσανατολισμός', iconSrc: MENU_ICONS.prosanatolismos },
  { to: '/ypologismos-morion', label: 'Υπολογισμός Μορίων', iconSrc: MENU_ICONS.ypologismosMorion },
  { to: '/mixanografiko', label: 'Μηχανογραφικό (Πρόβα)', iconSrc: MENU_ICONS.mixanografiko },
  { to: '/antistoixies-sxolon', label: 'Αντιστοιχίες Σχολών', iconSrc: MENU_ICONS.antistixia },
  { to: '/meteggrafes', label: 'Μετεγγραφές', iconSrc: MENU_ICONS.meteggrafes },
  { to: '/saek', label: 'ΣΑΕΚ', iconSrc: MENU_ICONS.saek },
];

const MobileMenuSectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="px-4 pt-4 pb-1 text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-gray-400">
    {children}
  </p>
);

const JUNIOR_MENU_ITEMS: MenuLinkItem[] = [
  { to: '/for-juniors/gymnasio', label: 'Γυμνάσιο', iconSrc: MENU_ICONS.gymnasio },
  { to: '/for-juniors/lykeio', label: 'Λύκειο', iconSrc: MENU_ICONS.lykeio },
  {
    to: '/for-juniors/algebra-gymnasiou',
    label: 'Άλγεβρα Γυμνασίου',
    iconSrc: MENU_ICONS.algebraGymnasiou,
  },
];

const PROJECT_MENU_ITEMS: MenuLinkItem[] = [
  { to: 'https://www.learnglossa.gr/', label: 'Μάθε ΓΛΩΣΣΑ', iconSrc: MENU_ICONS.learnGlossa },
  {
    to: 'https://www.didactics.gr/glossa',
    label: 'Διερμηνευτής ΓΛΩΣΣΑΣ',
    iconSrc: MENU_ICONS.gloglossa,
  },
  {
    to: 'https://cscareerpath.vercel.app/',
    label: 'Προσανατολισμός Πληροφορικής',
    iconSrc: MENU_ICONS.prosanatolismosPliroforikis,
  },
  { to: 'https://aeppmax.gr/', label: 'AEPP Max', iconSrc: MENU_ICONS.aeppMax },
];

const NavDropdown: React.FC<{
  title: string;
  items: MenuLinkItem[];
  to?: string;
  activeFromItems?: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}> = ({ title, items, to, activeFromItems = false, open, onOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  // Μικρή καθυστέρηση στο κλείσιμο, ώστε το μενού να μην εξαφανίζεται όταν ο δείκτης
  // περνά για λίγο έξω από την περιοχή του (π.χ. γρήγορη κίνηση προς τις επιλογές).
  const closeTimerRef = React.useRef<number | null>(null);
  const cancelClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };
  const handleEnter = () => {
    cancelClose();
    onOpen();
  };
  const handleLeave = () => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 250);
  };
  React.useEffect(() => cancelClose, []);
  const sectionActive =
    Boolean(to && (location.pathname === to || location.pathname.startsWith(`${to}/`))) ||
    (activeFromItems &&
      items.some(
        (item) =>
          item.to.startsWith('/') &&
          (location.pathname === item.to || location.pathname.startsWith(`${item.to}/`))
      ));

  const triggerClass = `py-2 px-3 rounded-xl font-semibold text-sm xl:text-base inline-flex items-center gap-1 ${
    sectionActive
      ? 'bg-[#e06d88] text-white'
      : 'text-gray-700 dark:text-gray-200 hover:text-coral-accent dark:hover:text-coral-light'
  }`;

  const LinkItem: React.FC<MenuLinkItem> = ({ to: itemTo, label, iconSrc, onPrefetch }) => {
    const className =
      'flex w-full min-h-11 items-center gap-3 px-3 py-2 rounded-lg hover:bg-coral-wash dark:hover:bg-[#2d1c48] text-sm text-gray-700 dark:text-gray-200 text-left';
    const content = (
      <>
        {iconSrc ? <MenuNavIcon src={iconSrc} /> : null}
        <span className="font-semibold leading-tight">{label}</span>
      </>
    );
    if (itemTo.startsWith('http')) {
      return (
        <a
          href={itemTo}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
          onClick={onClose}
        >
          {content}
        </a>
      );
    }
    return (
      <button
        type="button"
        onClick={() => {
          onClose();
          navigate(itemTo);
        }}
        onMouseEnter={() => onPrefetch?.()}
        className={className}
      >
        {content}
      </button>
    );
  };

  return (
    <div className="relative" onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      {to ? (
        <NavLink to={to} className={triggerClass} onClick={onClose}>
          {title}
          <ChevronDown className="w-4 h-4" />
        </NavLink>
      ) : (
        <button type="button" className={triggerClass}>
          {title}
          <ChevronDown className="w-4 h-4" />
        </button>
      )}
      {open && (
        // Το pt-2 είναι διάφανη «γέφυρα» ανάμεσα στο κουμπί και στο μενού, ώστε ο δείκτης
        // να μη βγαίνει από την περιοχή hover όταν κατεβαίνει στις επιλογές.
        <div className="absolute right-0 top-full pt-2 w-[min(20rem,calc(100vw-1.5rem))] z-50">
          <motion.div
            className="bg-white dark:bg-[#3a2658] rounded-2xl shadow-2xl border border-coral-accent/15 dark:border-white/10 p-3"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex flex-col gap-1">
              {items.map((item) => (
                <LinkItem key={item.to} {...item} />
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const NavButton: React.FC<NavButtonProps> = ({ to, children, iconSrc, iconLabel }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `relative py-2 px-3 rounded-xl font-semibold text-sm xl:text-base transition-all duration-200 whitespace-nowrap ${
        isActive
          ? 'text-white'
          : 'text-gray-700 dark:text-gray-200 hover:text-coral-accent dark:hover:text-coral-light'
      }`
    }
  >
    {({ isActive }) => (
      <>
        {isActive && (
          <motion.div
            className="absolute inset-0 rounded-xl bg-coral-accent"
            layoutId="activeNav"
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          />
        )}
        <span className="relative z-10 inline-flex items-center gap-2">
          {iconSrc ? <MenuNavIcon src={iconSrc} compact label={iconLabel} /> : null}
          {children}
        </span>
      </>
    )}
  </NavLink>
);

const MobileNavButton: React.FC<MobileNavButtonProps> = ({
  to,
  children,
  icon: Icon,
  iconSrc,
  iconLabel,
  onClick,
  isActiveOverride,
}) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) => {
      const active = isActiveOverride !== undefined ? isActiveOverride : isActive;
      return `relative block w-full text-left min-h-11 py-3.5 px-4 rounded-xl transition-all touch-manipulation border border-transparent ${
        active
          ? 'border-coral-accent/25 shadow-sm'
          : 'text-gray-700 dark:text-gray-200 hover:bg-rose-50/90 dark:hover:bg-[#2d1c48]/90'
      }`;
    }}
  >
    {({ isActive }) => {
      const active = isActiveOverride !== undefined ? isActiveOverride : isActive;
      return (
        <>
          {active && (
            <motion.div
              className="absolute inset-0 rounded-xl bg-rose-50 dark:bg-[rgba(255,107,122,0.14)] border border-coral-accent/20"
              layoutId="mobileActiveNav"
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            />
          )}
          <div className="flex items-center gap-3 relative z-10">
            {iconSrc ? (
              <MenuNavIcon src={iconSrc} label={iconLabel} />
            ) : Icon ? (
              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center"
                aria-hidden
              >
                <Icon
                  className={`h-7 w-7 ${active ? 'text-coral-accent dark:text-coral-light' : 'text-gray-500 dark:text-gray-400'}`}
                />
              </span>
            ) : null}
            <span
              className={`font-semibold leading-tight ${active ? 'text-slate-800 dark:text-gray-50' : ''}`}
            >
              {children}
            </span>
          </div>
        </>
      );
    }}
  </NavLink>
);

const ThemeToggleButton: React.FC<{
  isDark: boolean;
  onToggle: () => void;
  className?: string;
}> = ({ isDark, onToggle, className = '' }) => (
  <button
    type="button"
    aria-label={isDark ? 'Εναλλαγή σε φωτεινό θέμα' : 'Εναλλαγή σε σκοτεινό θέμα'}
    aria-pressed={isDark}
    onClick={onToggle}
    className={`min-h-11 min-w-11 p-1.5 rounded-xl border border-coral-accent/35 text-coral-accent hover:bg-coral-wash transition-colors touch-manipulation inline-flex items-center justify-center ${className}`}
    title={isDark ? 'Φωτεινό θέμα' : 'Σκοτεινό θέμα'}
  >
    {isDark ? (
      <OptimizedImg
        src={LIGHT_THEME_ICON}
        alt=""
        loading="eager"
        className="w-8 h-8 object-contain [image-rendering:pixelated]"
      />
    ) : (
      <OptimizedImg
        src={DARK_THEME_ICON}
        alt=""
        loading="eager"
        className="w-8 h-8 object-contain"
      />
    )}
  </button>
);

// --- Main Layout Component ---

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const { user } = useAuth();
  const isHomePage = location.pathname === '/';
  const isSchoolsPage = location.pathname === '/sxoles';
  const isAboutPage = location.pathname === '/about';
  const isNotesPage =
    location.pathname === '/alla-mathimata/aoth' ||
    location.pathname === '/for-juniors/algebra-gymnasiou';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => getPreferredTheme() === 'dark');
  const [showSnow, setShowSnow] = useState(false);

  useEffect(() => {
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const enable = () => setShowSnow(true);
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(enable, { timeout: 2500 });
    } else {
      timeoutId = window.setTimeout(enable, 1200);
    }
    return () => {
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  // Το θέμα αλλάζει και από τη σελίδα λογαριασμού: το κουμπί εδώ μένει συγχρονισμένο.
  useEffect(() => {
    const onTheme = (event: Event) => setIsDark((event as CustomEvent<Theme>).detail === 'dark');
    window.addEventListener(THEME_EVENT, onTheme);
    return () => window.removeEventListener(THEME_EVENT, onTheme);
  }, []);
  const [showNavbar, setShowNavbar] = useState(false);
  const lastScrollYRef = React.useRef(0);
  const navbarRef = React.useRef<HTMLDivElement>(null);
  // Στις σημειώσεις (iframe) το περιεχόμενο ξεκινά ακριβώς κάτω από τη μπάρα, που σε μεσαίες οθόνες πιάνει δύο γραμμές.
  const [navbarHeight, setNavbarHeight] = useState<number | null>(null);

  useEffect(() => {
    const el = navbarRef.current;
    if (!el || !isNotesPage) return;
    const update = () => setNavbarHeight(Math.ceil(el.getBoundingClientRect().height));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNotesPage]);
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    setOpenDesktopMenu(null);
  }, [location.pathname]);

  useEffect(() => {
    if (isMenuOpen) prefetchAllMenuIcons();
  }, [isMenuOpen]);

  // Defer API warm-up + route prefetch until after first paint / LCP window —
  // early network contention was hurting mobile PageSpeed (LCP ~10s).
  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    let postLoadTimeoutId: number | undefined;

    const warmAndPrefetch = () => {
      if (cancelled) return;
      prefetchMenuIcons();
      for (const base of getBackendUrlCandidates()) {
        fetch(`${base}/api/health`).catch(() => {});
      }
      // Τα quiz/flashcards είναι προστατευμένα: μην προφορτώνεις σελίδες και δεδομένα για επισκέπτη.
      if (user) prefetchCriticalPrivateRoutes();
    };

    const schedule = () => {
      if (cancelled) return;
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(warmAndPrefetch, { timeout: 12000 });
      } else {
        timeoutId = window.setTimeout(warmAndPrefetch, 4000);
      }
    };

    const onLoad = () => {
      postLoadTimeoutId = window.setTimeout(schedule, 1500);
    };

    if (document.readyState === 'complete') {
      postLoadTimeoutId = window.setTimeout(schedule, 1500);
    } else {
      window.addEventListener('load', onLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', onLoad);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (postLoadTimeoutId !== undefined) window.clearTimeout(postLoadTimeoutId);
    };
  }, [user]);

  // Chatbot — προσωρινά απενεργοποιημένο
  // useEffect(() => {
  //   if (!chatPathAllowed) return;
  //   const idle = (window as any).requestIdleCallback as
  //     | ((cb: () => void, opts?: { timeout: number }) => number)
  //     | undefined;
  //   let timeoutId: number | undefined;
  //   let idleId: number | undefined;
  //   if (idle) {
  //     idleId = idle(() => setShouldLoadChat(true), { timeout: 1500 });
  //   } else {
  //     timeoutId = window.setTimeout(() => setShouldLoadChat(true), 900);
  //   }
  //   return () => {
  //     if (timeoutId) window.clearTimeout(timeoutId);
  //     if (idleId && (window as any).cancelIdleCallback) {
  //       (window as any).cancelIdleCallback(idleId);
  //     }
  //   };
  // }, [chatPathAllowed]);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      const prevY = lastScrollYRef.current;
      const atTop = currentY <= 8;
      const scrollingUp = currentY < prevY;
      setShowNavbar(atTop || scrollingUp);
      lastScrollYRef.current = currentY;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className={`relative isolate overflow-x-hidden text-gray-900 dark:text-gray-100 flex flex-col ${
        isNotesPage ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } ${
        isHomePage
          ? 'bg-[#F1A3B5] dark:bg-[#2d1c48]'
          : isSchoolsPage || isAboutPage
            ? 'bg-[#ff97b2] dark:bg-[#2d1c48]'
            : 'bg-coral-wash dark:bg-gradient-to-br dark:from-[#2d1c48] dark:via-[#2d1c48] dark:to-[#1a1028]'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-base focus:font-bold focus:text-[#e06d88] focus:shadow-lg"
      >
        Μετάβαση στο περιεχόμενο
      </a>
      {/* Navbar Container */}
      <motion.div
        ref={navbarRef}
        initial={false}
        animate={{
          y: showNavbar ? 0 : -96,
          opacity: showNavbar ? 1 : 0,
          pointerEvents: showNavbar ? 'auto' : 'none',
        }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="bg-white/55 dark:bg-[#3a2658]/85 backdrop-blur-md fixed top-0 left-0 right-0 z-[60] pt-[env(safe-area-inset-top,0px)]"
      >
        <div className="container mx-auto px-3 sm:px-6 max-w-[100vw]">
          <div className="flex justify-between items-center gap-2 py-3 sm:py-4 min-h-[3.25rem]">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <NavLink to="/" className="flex items-center gap-3 group shrink-0">
                <motion.img
                  src="/images/brand/logo-80.webp"
                  alt="Λογότυπο Technotes, Πληροφορική Πανελλήνιες"
                  width={40}
                  height={40}
                  decoding="async"
                  loading="eager"
                  fetchPriority="high"
                  className="w-10 h-10 object-contain bg-transparent p-0 m-0"
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.6 }}
                />
                <span className="font-bold text-gray-800 dark:text-white hidden sm:block">
                  technotesgr
                </span>
              </NavLink>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1 xl:gap-2 flex-wrap justify-end">
              <NavButton to="/">Αρχική</NavButton>
              {user && (
                <>
                  <NavDropdown
                    title="Προετοιμασία"
                    items={PREP_MENU_ITEMS}
                    to="/proetoimasia"
                    open={openDesktopMenu === 'prep'}
                    onOpen={() => setOpenDesktopMenu('prep')}
                    onClose={() =>
                      setOpenDesktopMenu((current) => (current === 'prep' ? null : current))
                    }
                  />
                  <NavDropdown
                    title="Σχολές"
                    items={SCHOOLS_MENU_ITEMS}
                    open={openDesktopMenu === 'schools'}
                    onOpen={() => setOpenDesktopMenu('schools')}
                    onClose={() =>
                      setOpenDesktopMenu((current) => (current === 'schools' ? null : current))
                    }
                  />
                  <NavDropdown
                    title="For Juniors"
                    items={JUNIOR_MENU_ITEMS}
                    to="/for-juniors"
                    activeFromItems
                    open={openDesktopMenu === 'juniors'}
                    onOpen={() => setOpenDesktopMenu('juniors')}
                    onClose={() =>
                      setOpenDesktopMenu((current) => (current === 'juniors' ? null : current))
                    }
                  />
                  <NavDropdown
                    title="Projects"
                    items={PROJECT_MENU_ITEMS}
                    open={openDesktopMenu === 'projects'}
                    onOpen={() => setOpenDesktopMenu('projects')}
                    onClose={() =>
                      setOpenDesktopMenu((current) => (current === 'projects' ? null : current))
                    }
                  />
                </>
              )}
              <NavButton to="/technotes-jump">technotes jump</NavButton>
              <NavButton to="/community">Community</NavButton>
              <NavButton to="/announcements">Ανακοινώσεις</NavButton>
              <NavButton to="/faq">FAQ</NavButton>
              <ThemeToggleButton
                isDark={isDark}
                onToggle={() => setIsDark(toggleTheme() === 'dark')}
                className="ml-2"
              />
              <AuthNavDesktop />
              {/* Σύνδεση/Αποσύνδεση — προσωρινά απενεργοποιημένη
              {user ? (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="ml-2 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-coral-accent/35 text-coral-strong dark:text-coral-light hover:bg-coral-wash dark:hover:bg-coral-accent/10 transition-colors touch-manipulation"
                  title="Αποσύνδεση"
                >
                  <LogOut className="w-4.5 h-4.5" aria-hidden />
                  <span className="max-w-[8rem] truncate text-sm font-semibold">{user.email}</span>
                </button>
              ) : (
                <NavLink
                  to="/login"
                  className="ml-2 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-coral-accent hover:bg-coral-strong text-white font-bold shadow touch-manipulation transition-colors"
                >
                  <LogIn className="w-4.5 h-4.5" aria-hidden />
                  Σύνδεση
                </NavLink>
              )}
              */}
            </div>

            {/* Mobile header actions */}
            <div className="lg:hidden flex items-center gap-2 shrink-0">
              <ThemeToggleButton
                isDark={isDark}
                onToggle={() => setIsDark(toggleTheme() === 'dark')}
                className="bg-white/80 dark:bg-[#2d1c48]/80 shadow-sm"
              />
              <motion.button
                type="button"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={isMenuOpen ? 'Κλείσιμο μενού' : 'Άνοιγμα μενού'}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="min-h-11 min-w-11 p-3 rounded-xl text-white bg-coral-accent hover:bg-coral-strong shadow-lg touch-manipulation inline-flex items-center justify-center transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {isMenuOpen ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[85]"
              onClick={closeMenu}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Κύριο μενού"
              className="lg:hidden fixed top-0 right-0 h-[100dvh] max-h-[100dvh] w-[min(100vw-2.5rem,20rem)] max-w-sm bg-white dark:bg-[#3a2658] z-[90] shadow-2xl overflow-y-auto overscroll-contain pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] border-l-[3px] border-blue-500/85 dark:border-blue-400/70"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-6">
                  <span className="text-lg sm:text-xl font-black text-coral-accent dark:text-coral-light">
                    Μενού
                  </span>
                  <button
                    type="button"
                    onClick={closeMenu}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-gray-600 dark:text-gray-300 hover:bg-coral-wash dark:hover:bg-[#2d1c48] touch-manipulation"
                    aria-label="Κλείσιμο μενού"
                  >
                    <X className="w-6 h-6" aria-hidden />
                  </button>
                </div>

                <div className="space-y-2">
                  <MobileNavButton to="/" onClick={closeMenu}>
                    Αρχική
                  </MobileNavButton>

                  <MobileMenuSectionTitle>Extras</MobileMenuSectionTitle>
                  <MobileNavButton to="/technotes-jump" onClick={closeMenu}>
                    technotes jump
                  </MobileNavButton>
                  <MobileNavButton to="/community" onClick={closeMenu}>
                    Community
                  </MobileNavButton>
                  <MobileNavButton to="/announcements" onClick={closeMenu}>
                    Ανακοινώσεις
                  </MobileNavButton>
                  <MobileNavButton to="/faq" onClick={closeMenu}>
                    FAQ
                  </MobileNavButton>

                  {user && (
                    <>
                      <MobileMenuSectionTitle>Προετοιμασία</MobileMenuSectionTitle>
                      {PREP_MENU_ITEMS.map((item) => (
                        <MobileNavButton
                          key={item.to}
                          to={item.to}
                          iconSrc={item.iconSrc}
                          onClick={closeMenu}
                          isActiveOverride={
                            item.to === '/methodologies'
                              ? location.pathname === '/methodologies'
                              : undefined
                          }
                        >
                          {item.label}
                        </MobileNavButton>
                      ))}

                      <MobileMenuSectionTitle>Σχολές</MobileMenuSectionTitle>
                      {SCHOOLS_MENU_ITEMS.map((item) => (
                        <MobileNavButton
                          key={item.to}
                          to={item.to}
                          iconSrc={item.iconSrc}
                          onClick={closeMenu}
                        >
                          {item.label}
                        </MobileNavButton>
                      ))}

                      <MobileMenuSectionTitle>For Juniors</MobileMenuSectionTitle>
                      {JUNIOR_MENU_ITEMS.map((item) => (
                        <MobileNavButton
                          key={item.to}
                          to={item.to}
                          iconSrc={item.iconSrc}
                          onClick={closeMenu}
                          isActiveOverride={
                            location.pathname === item.to ||
                            location.pathname.startsWith(`${item.to}/`)
                          }
                        >
                          {item.label}
                        </MobileNavButton>
                      ))}

                      <MobileMenuSectionTitle>Projects</MobileMenuSectionTitle>
                      {PROJECT_MENU_ITEMS.map((item) =>
                        item.to.startsWith('http') ? (
                          <a
                            key={item.to}
                            href={item.to}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={closeMenu}
                            className="relative block w-full text-left min-h-11 py-3.5 px-4 rounded-xl transition-all touch-manipulation border border-transparent text-gray-700 dark:text-gray-200 hover:bg-rose-50/90 dark:hover:bg-[#2d1c48]/90"
                          >
                            <div className="flex items-center gap-3 relative z-10">
                              {item.iconSrc ? <MenuNavIcon src={item.iconSrc} /> : null}
                              <span className="font-semibold leading-tight">{item.label}</span>
                            </div>
                          </a>
                        ) : (
                          <MobileNavButton
                            key={item.to}
                            to={item.to}
                            iconSrc={item.iconSrc}
                            onClick={closeMenu}
                          >
                            {item.label}
                          </MobileNavButton>
                        )
                      )}
                    </>
                  )}

                  <AuthNavMobile onNavigate={closeMenu} />

                  {/* Σύνδεση/Αποσύνδεση — προσωρινά απενεργοποιημένη
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                        closeMenu();
                      }}
                      className="w-full flex min-h-11 items-center gap-3 py-3.5 px-4 rounded-xl text-coral-strong dark:text-coral-light border border-coral-accent/30 dark:border-coral-accent/35 font-bold touch-manipulation"
                    >
                      <LogOut className="w-5 h-5 shrink-0" aria-hidden />
                      <span className="truncate">{user.email}</span>
                    </button>
                  ) : (
                    <MobileNavButton to="/login" onClick={closeMenu}>
                      <span className="inline-flex items-center gap-3">
                        <LogIn className="w-5 h-5 shrink-0" aria-hidden />
                        Σύνδεση
                      </span>
                    </MobileNavButton>
                  )}
                  */}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className={
          isNotesPage
            ? 'relative isolate flex min-h-0 flex-1 flex-col overflow-hidden pt-[4.5rem] outline-none sm:pt-[4.85rem]'
            : 'relative isolate flex-grow pb-[env(safe-area-inset-bottom,0px)] pt-20 outline-none'
        }
        style={isNotesPage && navbarHeight ? { paddingTop: navbarHeight } : undefined}
      >
        {showSnow && (
          <React.Suspense fallback={null}>
            <Snowfall />
          </React.Suspense>
        )}
        {children}
      </main>

      {/* Footer */}
      {!isNotesPage && (
        <footer className="relative z-20 overflow-hidden border-0 bg-[#faf5ef] dark:bg-[#2d1c48]">
          <div className="relative container mx-auto px-4 sm:px-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 items-start w-full max-w-[100vw]">
            <motion.div {...fadeIn} className="text-center md:text-left md:pr-6">
              <h3 className="text-lg font-extrabold text-black dark:text-gray-100 mb-3">Νομικά</h3>
              <div className="flex flex-col gap-2 text-black dark:text-gray-100 text-base lg:text-sm md:items-start md:mx-0 mx-auto max-w-xs md:max-w-none">
                <NavLink
                  to="/privacy-policy"
                  className="inline-flex min-h-11 items-center justify-center hover:opacity-80 transition-opacity lg:min-h-6 md:justify-start"
                >
                  Όροι Χρήσης & Πολιτική Απορρήτου
                </NavLink>
                <NavLink
                  to="/data"
                  className="inline-flex min-h-11 items-center justify-center hover:opacity-80 transition-opacity lg:min-h-6 md:justify-start"
                >
                  Προστασία Προσωπικών Δεδομένων
                </NavLink>
                <span className="text-base text-black dark:text-gray-100 lg:text-xs">
                  Τελευταία ενημέρωση: {TERMS_LAST_UPDATED}
                </span>
              </div>
            </motion.div>

            <motion.div
              {...fadeIn}
              transition={{ delay: 0.15 }}
              className="text-center md:px-6 flex flex-col items-center"
            >
              <h3 className="text-lg font-extrabold text-black dark:text-gray-100 mb-3 w-full">
                Socials
              </h3>
              <div className="flex flex-col gap-2 text-base text-black dark:text-gray-100 lg:text-sm items-center">
                <a
                  href="https://instagram.com/technotesgr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 hover:opacity-80 transition-opacity justify-center lg:min-h-6"
                >
                  <Instagram className="w-4 h-4" /> <span>Instagram</span>
                </a>
                <a
                  href="https://tiktok.com/@technotesgr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 hover:opacity-80 transition-opacity justify-center lg:min-h-6"
                >
                  <Music2 className="w-4 h-4" /> <span>TikTok</span>
                </a>
                <a
                  href="https://www.linkedin.com/company/technotesgr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 hover:opacity-80 transition-opacity justify-center lg:min-h-6"
                >
                  <Linkedin className="w-4 h-4" /> <span>LinkedIn</span>
                </a>
                <a
                  href="https://www.youtube.com/@technotesgr-elenizafeiri"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 hover:opacity-80 transition-opacity justify-center lg:min-h-6"
                >
                  <Youtube className="w-4 h-4" /> <span>YouTube</span>
                </a>
                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 hover:opacity-80 transition-opacity justify-center lg:min-h-6"
                >
                  <DiscordIcon className="w-4 h-4" /> <span>Discord</span>
                </a>
              </div>
            </motion.div>

            <motion.div
              {...fadeIn}
              transition={{ delay: 0.25 }}
              className="text-center md:text-right md:pl-6 flex flex-col items-center md:items-end"
            >
              <h3 className="text-lg font-extrabold text-black dark:text-gray-100 mb-3 w-full md:w-auto">
                Τοποθεσία
              </h3>
              <div className="flex flex-col gap-2 text-base text-black dark:text-gray-100 lg:text-sm items-center md:items-end">
                <NavLink
                  to="/about"
                  className="inline-flex min-h-11 items-center justify-center hover:opacity-80 transition-opacity lg:min-h-6"
                >
                  Σχετικά με εμένα
                </NavLink>
                <div className="inline-flex items-center gap-2 justify-center md:justify-end">
                  <span role="img" aria-label="location">
                    📍
                  </span>
                  <span>Αθήνα, Ελλάδα</span>
                </div>
                <p className="text-base text-black/80 dark:text-gray-200 max-w-xs lg:text-xs">
                  Απάντηση σε μηνύματα εντός <strong className="font-semibold">48 ωρών</strong>{' '}
                  (εργάσιμες).
                </p>
              </div>
            </motion.div>
          </div>

          <div className="relative z-10 py-4">
            <div className="container mx-auto px-6 text-center text-base text-gray-600 dark:text-gray-700 lg:text-xs">
              <span>All Rights Reserved © technotesgr • {currentYear}</span>
            </div>
          </div>
        </footer>
      )}

      <CookieConsent />
    </div>
  );
};

export default MainLayout;
