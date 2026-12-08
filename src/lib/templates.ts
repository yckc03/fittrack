// ============================================
// KANT-EN-KLARE PROGRAMMA'S (ingebouwd)
// Leden kunnen een sjabloon met één tik kopiëren naar hun eigen programma's.
// Oefeningen worden op naam (Engels) gekoppeld aan de oefeningenbibliotheek.
// ============================================

export type TemplateExercise = {
  nameEn: string; // moet overeenkomen met exercises.name_en uit de seed
  sets: number;
  reps: number;
};
export type TemplateDay = { name: { tr: string; en: string; nl: string }; exercises: TemplateExercise[] };
export type ProgramTemplate = {
  id: string;
  name: { tr: string; en: string; nl: string };
  description: { tr: string; en: string; nl: string };
  level: 'beginner' | 'intermediate' | 'advanced';
  daysPerWeek: number;
  days: TemplateDay[];
};

const D = (tr: string, en: string, nl: string) => ({ tr, en, nl });

export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
  {
    id: 'fullbody-3',
    name: D('Tüm Vücut 3 Gün', 'Full Body 3×', 'Full Body 3×'),
    description: D(
      'Yeni başlayanlar için haftada 3 gün tüm vücut. Basit ve etkili.',
      'Full body 3 days a week for beginners. Simple and effective.',
      'Full body, 3 dagen per week, voor beginners. Simpel en effectief.'
    ),
    level: 'beginner',
    daysPerWeek: 3,
    days: [
      {
        name: D('A Günü', 'Day A', 'Dag A'),
        exercises: [
          { nameEn: 'Back Squat', sets: 3, reps: 8 },
          { nameEn: 'Bench Press (Barbell)', sets: 3, reps: 8 },
          { nameEn: 'Barbell Row', sets: 3, reps: 10 },
          { nameEn: 'Overhead Press (Barbell)', sets: 2, reps: 10 },
          { nameEn: 'Plank', sets: 3, reps: 1 },
        ],
      },
      {
        name: D('B Günü', 'Day B', 'Dag B'),
        exercises: [
          { nameEn: 'Deadlift', sets: 3, reps: 5 },
          { nameEn: 'Incline Dumbbell Press', sets: 3, reps: 10 },
          { nameEn: 'Lat Pulldown', sets: 3, reps: 10 },
          { nameEn: 'Leg Press', sets: 3, reps: 12 },
          { nameEn: 'Standing Calf Raise', sets: 3, reps: 15 },
        ],
      },
      {
        name: D('C Günü', 'Day C', 'Dag C'),
        exercises: [
          { nameEn: 'Goblet Squat', sets: 3, reps: 12 },
          { nameEn: 'Dumbbell Bench Press', sets: 3, reps: 10 },
          { nameEn: 'Seated Cable Row', sets: 3, reps: 10 },
          { nameEn: 'Lateral Raise', sets: 3, reps: 15 },
          { nameEn: 'Barbell Curl', sets: 2, reps: 12 },
          { nameEn: 'Triceps Pushdown (Cable)', sets: 2, reps: 12 },
        ],
      },
    ],
  },
  {
    id: 'ppl-6',
    name: D('Push Pull Legs', 'Push Pull Legs', 'Push Pull Legs'),
    description: D(
      'Her gün başka kas grupları: itiş (göğüs, omuz, triceps), çekiş (sırt, biceps), bacak. 6 gün: İtiş-Çekiş-Bacak iki kez, her kas haftada 2 kez ve asla arka arkaya değil.',
      'Each day different muscle groups: push (chest, shoulders, triceps), pull (back, biceps), legs. 6 days: Push-Pull-Legs twice, every muscle 2x a week and never on back-to-back days.',
      'Elke dag andere spiergroepen: push (borst, schouders, triceps), pull (rug, biceps), legs (benen). 6 dagen: Push-Pull-Legs twee keer, elke spier 2× per week en nooit twee dagen na elkaar.'
    ),
    level: 'intermediate',
    daysPerWeek: 6,
    days: [
      {
        name: D('İtiş A (Push)', 'Push A', 'Push A'),
        exercises: [
          { nameEn: 'Bench Press (Barbell)', sets: 4, reps: 6 },
          { nameEn: 'Overhead Press (Barbell)', sets: 3, reps: 8 },
          { nameEn: 'Incline Dumbbell Press', sets: 3, reps: 10 },
          { nameEn: 'Lateral Raise', sets: 3, reps: 15 },
          { nameEn: 'Triceps Pushdown (Cable)', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Çekiş A (Pull)', 'Pull A', 'Pull A'),
        exercises: [
          { nameEn: 'Deadlift', sets: 3, reps: 5 },
          { nameEn: 'Pull-up', sets: 3, reps: 8 },
          { nameEn: 'Seated Cable Row', sets: 3, reps: 10 },
          { nameEn: 'Face Pull', sets: 3, reps: 15 },
          { nameEn: 'Barbell Curl', sets: 3, reps: 10 },
        ],
      },
      {
        name: D('Bacak A (Legs)', 'Legs A', 'Legs A'),
        exercises: [
          { nameEn: 'Back Squat', sets: 4, reps: 6 },
          { nameEn: 'Leg Press', sets: 3, reps: 10 },
          { nameEn: 'Lying Leg Curl', sets: 3, reps: 12 },
          { nameEn: 'Leg Extension', sets: 3, reps: 12 },
          { nameEn: 'Standing Calf Raise', sets: 4, reps: 12 },
        ],
      },
      {
        name: D('İtiş B (Push)', 'Push B', 'Push B'),
        exercises: [
          { nameEn: 'Incline Bench Press (Barbell)', sets: 4, reps: 8 },
          { nameEn: 'Dumbbell Shoulder Press', sets: 3, reps: 10 },
          { nameEn: 'Dumbbell Bench Press', sets: 3, reps: 10 },
          { nameEn: 'Lateral Raise', sets: 4, reps: 15 },
          { nameEn: 'Overhead Triceps Extension', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Çekiş B (Pull)', 'Pull B', 'Pull B'),
        exercises: [
          { nameEn: 'Barbell Row', sets: 4, reps: 8 },
          { nameEn: 'Lat Pulldown', sets: 3, reps: 10 },
          { nameEn: 'Seated Cable Row', sets: 3, reps: 12 },
          { nameEn: 'Face Pull', sets: 3, reps: 15 },
          { nameEn: 'Hammer Curl', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Bacak B (Legs)', 'Legs B', 'Legs B'),
        exercises: [
          { nameEn: 'Front Squat', sets: 3, reps: 8 },
          { nameEn: 'Romanian Deadlift', sets: 3, reps: 10 },
          { nameEn: 'Bulgarian Split Squat', sets: 3, reps: 10 },
          { nameEn: 'Seated Leg Curl', sets: 3, reps: 12 },
          { nameEn: 'Seated Calf Raise', sets: 4, reps: 15 },
        ],
      },
    ],
  },
  {
    id: 'upper-lower-4',
    name: D('Üst / Alt 4 Gün', 'Upper / Lower 4×', 'Upper / Lower 4×'),
    description: D(
      'Üst vücut ve alt vücut ayrı günlerde, haftada 4 gün.',
      'Upper body and lower body on separate days, 4 days a week.',
      'Bovenlichaam en onderlichaam apart, 4 dagen per week.'
    ),
    level: 'intermediate',
    daysPerWeek: 4,
    days: [
      {
        name: D('Üst A', 'Upper A', 'Boven A'),
        exercises: [
          { nameEn: 'Bench Press (Barbell)', sets: 4, reps: 8 },
          { nameEn: 'Barbell Row', sets: 4, reps: 8 },
          { nameEn: 'Overhead Press (Barbell)', sets: 3, reps: 10 },
          { nameEn: 'Lat Pulldown', sets: 3, reps: 12 },
          { nameEn: 'Barbell Curl', sets: 3, reps: 12 },
          { nameEn: 'Triceps Pushdown (Cable)', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Alt A', 'Lower A', 'Onder A'),
        exercises: [
          { nameEn: 'Back Squat', sets: 4, reps: 8 },
          { nameEn: 'Romanian Deadlift', sets: 3, reps: 10 },
          { nameEn: 'Leg Press', sets: 3, reps: 12 },
          { nameEn: 'Seated Leg Curl', sets: 3, reps: 12 },
          { nameEn: 'Standing Calf Raise', sets: 4, reps: 15 },
        ],
      },
      {
        name: D('Üst B', 'Upper B', 'Boven B'),
        exercises: [
          { nameEn: 'Incline Bench Press (Barbell)', sets: 4, reps: 10 },
          { nameEn: 'Seated Cable Row', sets: 4, reps: 10 },
          { nameEn: 'Dumbbell Shoulder Press', sets: 3, reps: 12 },
          { nameEn: 'Pull-up', sets: 3, reps: 8 },
          { nameEn: 'Lateral Raise', sets: 3, reps: 15 },
          { nameEn: 'Hammer Curl', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Alt B', 'Lower B', 'Onder B'),
        exercises: [
          { nameEn: 'Deadlift', sets: 3, reps: 5 },
          { nameEn: 'Front Squat', sets: 3, reps: 10 },
          { nameEn: 'Bulgarian Split Squat', sets: 3, reps: 12 },
          { nameEn: 'Leg Extension', sets: 3, reps: 15 },
          { nameEn: 'Seated Calf Raise', sets: 4, reps: 15 },
        ],
      },
    ],
  },
];
