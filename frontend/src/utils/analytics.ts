import { getCookieConsent } from '@/utils/cookieConsent';

declare global {
  interface Window {
    __ENV__?: Record<string, string | undefined>;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export const GA_MEASUREMENT_ID = 'G-V5G4FP7F9Z';

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent()?.status === 'accepted';
}

function ensureGtag(): void {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // Το gtag.js διαβάζει το αντικείμενο arguments, όχι έναν κανονικό πίνακα.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
}

/** Loads the Google tag only after the visitor chooses Αποδοχή. */
export function loadGoogleAnalytics(): void {
  if (!hasAnalyticsConsent() || typeof document === 'undefined') return;
  ensureGtag();
  window.gtag?.('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  window.gtag?.('consent', 'update', { analytics_storage: 'granted' });
  window.gtag?.('js', new Date());
  window.gtag?.('config', GA_MEASUREMENT_ID);
  const src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

export function grantAnalyticsConsent(): void {
  loadGoogleAnalytics();
}

export function denyAnalyticsConsent(): void {
  if (!window.gtag) return;
  window.gtag('consent', 'update', { analytics_storage: 'denied' });
}

export function initGoogleAnalytics(): void {
  if (hasAnalyticsConsent()) loadGoogleAnalytics();
}

export function trackPageView(path: string): void {
  if (!window.gtag || !hasAnalyticsConsent()) return;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export function trackEvent(name: string, params?: Record<string, string | number>): void {
  if (!window.gtag || !hasAnalyticsConsent()) return;
  window.gtag('event', name, params);
}
