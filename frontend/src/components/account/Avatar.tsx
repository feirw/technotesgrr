import React from 'react';

const initialsOf = (name: string, email: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0]?.slice(0, 2) ?? '');
  return (letters || email.slice(0, 1) || '?').toUpperCase();
};

/** Avatar με αρχικά: δεν ανεβάζουμε φωτογραφίες, άρα δεν αποθηκεύουμε επιπλέον προσωπικά δεδομένα. */
const Avatar: React.FC<{ name: string; email: string; size?: 'md' | 'lg' }> = ({
  name,
  email,
  size = 'md',
}) => (
  <span
    aria-hidden
    className={`inline-flex shrink-0 select-none items-center justify-center rounded-full bg-gradient-to-br from-[#f07f97] to-[#e06d88] font-black text-white shadow-md ${
      size === 'lg' ? 'h-20 w-20 text-3xl' : 'h-12 w-12 text-lg'
    }`}
  >
    {initialsOf(name, email)}
  </span>
);

export default Avatar;
