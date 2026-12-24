import React from 'react';
import NotesFrame from './NotesFrame';

/** Οι σημειώσεις Άλγεβρας Γυμνασίου είναι αυτόνομη σελίδα HTML στο public/ και εμφανίζονται μέσα σε iframe. */
export const ALGEBRA_NOTES_SRC = '/alla-mathimata/algebra-gymnasiou-simeioseis.html';
export const ALGEBRA_PAGE_PATH = '/alla-mathimata/algebra-gymnasiou';

const AlgebraGymnasiouPage: React.FC = () => (
  <NotesFrame
    src={ALGEBRA_NOTES_SRC}
    title="Άλγεβρα Γυμνασίου"
    pagePath={ALGEBRA_PAGE_PATH}
    back={{ to: '/for-juniors', label: 'For Juniors' }}
  />
);

export default AlgebraGymnasiouPage;
