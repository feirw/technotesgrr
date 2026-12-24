import React from 'react';
import NotesFrame from './NotesFrame';

/** Οι σημειώσεις Άλγεβρας Γυμνασίου είναι αυτόνομη σελίδα HTML στο public/ και εμφανίζονται μέσα σε iframe. */
export const ALGEBRA_NOTES_SRC = '/alla-mathimata/algebra-gymnasiou-simeioseis.html';

const AlgebraGymnasiouPage: React.FC = () => (
  <NotesFrame src={ALGEBRA_NOTES_SRC} title="Άλγεβρα Γυμνασίου σε ερωτήσεις" />
);

export default AlgebraGymnasiouPage;
