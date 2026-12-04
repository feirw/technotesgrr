# For Juniors

Οι σελίδες διαβάζουν μόνο το `frontend/src/data/juniors.ts`. Δεν χρειάζεται αλλαγή σε component για νέο κεφάλαιο.

1. Διάλεξε βαθμίδα (`gymnasio` ή `lykeio`) και τάξη. Στο γυμνάσιο υπάρχουν `a`, `b` και `c`. Στο λύκειο υπάρχει μόνο η `a`.
2. Πρόσθεσε αντικείμενο στον πίνακα `chapters` της τάξης:

```ts
{
  slug: 'algorithmoi',
  title: 'Αλγόριθμοι',
  quizPath: '/quiz',
  blocks: [
    { type: 'heading', text: 'Τι είναι αλγόριθμος' },
    { type: 'paragraph', text: 'Εδώ μπαίνει το κείμενό σου.' },
  ],
}
```

- Το `slug` γίνεται κομμάτι του URL: `/for-juniors/gymnasio/a/algorithmoi`.
- Άδειος πίνακας `blocks` δείχνει «Σύντομα κοντά σας».
- Το `quizPath` είναι προαιρετικό και πρέπει να είναι εσωτερικό μονοπάτι που υπάρχει ήδη.
- Οι σημειώσεις μιας τάξης μπαίνουν ως `notesPdf`, με το αρχείο μέσα στο `frontend/public/pdfs/juniors/`.
- Νέα βαθμίδα ή τάξη μπαίνει στον ίδιο πίνακα `JUNIOR_LEVELS`, με `id` στα λατινικά.
