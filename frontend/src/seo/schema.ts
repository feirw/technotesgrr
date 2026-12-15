import type { BreadcrumbItem, PageSeo } from '@/seo/seoConfig';
import { HOME_FAQ } from '@/data/homeFaq';
import { flattenFaqSections, PANELLINIES_FAQ } from '@/data/panelliniesFaq';
import {
  DEFAULT_SITE_ORIGIN,
  LOGO_URL,
  SITE_NAME,
  SITE_NAME_FULL,
  SOCIAL_LINKS,
  absoluteUrl,
  canonicalUrl,
} from '@/seo/siteMeta';

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: SITE_NAME,
    alternateName: SITE_NAME_FULL,
    url: DEFAULT_SITE_ORIGIN,
    logo: LOGO_URL,
    description:
      'Online πλατφόρμα προετοιμασίας για Πανελλήνιες Πληροφορικής: quiz, flashcards, δομές δεδομένων, αλγόριθμοι, παλιά θέματα και ασκήσεις.',
    areaServed: {
      '@type': 'Country',
      name: 'Greece',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Αθήνα',
      addressRegion: 'Αττική',
      addressCountry: 'GR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 37.9838,
      longitude: 23.7275,
    },
    inLanguage: 'el-GR',
    sameAs: [...SOCIAL_LINKS],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['Greek'],
      url: SOCIAL_LINKS[0],
    },
  };
}

export function buildCourseSchema(pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: 'Προετοιμασία Πανελληνίων Πληροφορικής',
    description:
      'Δωρεάν online προετοιμασία Πληροφορικής Γ\' Λυκείου: quiz, flashcards, δομές δεδομένων, αλγόριθμοι, παλιά θέματα και ασκήσεις.',
    provider: {
      '@type': 'EducationalOrganization',
      name: SITE_NAME,
      url: DEFAULT_SITE_ORIGIN,
    },
    url: pageUrl,
    inLanguage: 'el-GR',
    educationalLevel: 'Secondary education',
    teaches: [
      'Quiz Πληροφορικής',
      'Flashcards',
      'Δομές Δεδομένων',
      'Αλγόριθμοι',
      'Παλιά Θέματα Πανελληνίων',
      'Πληροφορική Πανελλήνιες',
    ],
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      courseWorkload: 'P1Y',
    },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildFaqPageSchema(items: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

function faqItemsForPage(page: PageSeo): Array<{ question: string; answer: string }> | null {
  if (page.faq === 'home') return HOME_FAQ;
  if (page.faq === 'panellinies') return flattenFaqSections(PANELLINIES_FAQ);
  return null;
}

export function buildStructuredData(page: PageSeo, pathname: string): object[] {
  const pageUrl = canonicalUrl(pathname);
  const graphs: object[] = [buildOrganizationSchema()];

  if (page.includeCourseSchema) {
    graphs.push(buildCourseSchema(pageUrl));
  }

  const faqItems = faqItemsForPage(page);
  if (faqItems && faqItems.length > 0) {
    graphs.push(buildFaqPageSchema(faqItems));
  }

  if (page.breadcrumbs && page.breadcrumbs.length > 0) {
    graphs.push(buildBreadcrumbSchema(page.breadcrumbs));
  }

  if (page.path === '/community') {
    graphs.push({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: '1ο Technotes Meetup',
      description:
        'Meetup για μαθητές Πανελληνίων και φοιτητές: Technotes, καριέρες, διάβασμα και τεχνητή νοημοσύνη. Sui Hub Athens, 7 Δεκεμβρίου 2026.',
      startDate: '2026-12-07',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      image: absoluteUrl('/images/photos/technotes-meetup.png'),
      url: 'https://luma.com/ot03om4c',
      sameAs: [pageUrl, 'https://luma.com/ot03om4c'],
      organizer: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: DEFAULT_SITE_ORIGIN,
      },
      location: {
        '@type': 'Place',
        name: 'Sui Hub Athens',
        url: 'https://suihubathens.io/',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Agiou Markou 22',
          addressLocality: 'Αθήνα',
          postalCode: '105 60',
          addressCountry: 'GR',
        },
      },
    });
  }

  return graphs;
}
