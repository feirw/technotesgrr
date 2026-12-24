import React from 'react';
import NotesFrame from './NotesFrame';

/** Οι σημειώσεις ΑΟΘ είναι αυτόνομη σελίδα HTML στο public/ και εμφανίζονται μέσα σε iframe. */
export const AOTH_NOTES_SRC = '/alla-mathimata/aoth-simeioseis.html';

const AothPage: React.FC = () => (
  <NotesFrame src={AOTH_NOTES_SRC} title="Αρχές Οικονομικής Θεωρίας σε ερωτήσεις" />
);

export default AothPage;
