import React from 'react';
import type { LucideIcon } from 'lucide-react';

type SectionProps = {
  id: string;
  title: string;
  description?: string;
  icon: LucideIcon;
  tone?: 'brand' | 'danger';
  children: React.ReactNode;
};

const Section: React.FC<SectionProps> = ({
  id,
  title,
  description,
  icon: Icon,
  tone = 'brand',
  children,
}) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className={`scroll-mt-28 rounded-3xl border bg-white p-5 shadow-xl sm:p-7 dark:bg-[#3a2658] ${
      tone === 'danger'
        ? 'border-red-300 dark:border-red-400/40'
        : 'border-[#f07f97]/35 dark:border-[#f07f97]/25'
    }`}
  >
    <div className="flex items-start gap-3 sm:gap-4">
      <span
        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
          tone === 'danger'
            ? 'bg-red-50 text-red-600 dark:bg-red-400/15 dark:text-red-300'
            : 'bg-coral-wash text-[#e06d88] dark:bg-white/10 dark:text-coral-light'
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h2
          id={`${id}-title`}
          className="text-xl font-black tracking-tight text-gray-900 sm:text-2xl dark:text-[#faf5ef]"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-relaxed text-gray-600 sm:text-base dark:text-gray-300">
            {description}
          </p>
        )}
      </div>
    </div>
    <div className="mt-6 space-y-6">{children}</div>
  </section>
);

/** Υπο-ενότητα μέσα σε section, με διαχωριστική γραμμή. */
export const SubSection: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div className="border-t border-gray-200 pt-6 first:border-t-0 first:pt-0 dark:border-white/10">
    <h3 className="mb-3 text-base font-extrabold text-gray-900 dark:text-[#faf5ef]">{title}</h3>
    <div className="space-y-4">{children}</div>
  </div>
);

export default Section;
