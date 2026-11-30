/**
 * Τα generated αρχεία αυτού του φακέλου (scripts/generate_*_curriculum.py) κάνουν import των τύπων από
 * './schoolCurricula', δηλαδή σχετικά με τον φάκελο `curricula/`. Ο πραγματικός ορισμός ζει στο
 * `src/data/schoolCurricula.ts`· εδώ τον επανεξάγουμε ώστε τα generated αρχεία να περνούν το type check
 * χωρίς να χρειάζεται να ξαναγραφτούν τα scripts.
 */
export type { CourseHours, SchoolCurriculum } from '../schoolCurricula';
