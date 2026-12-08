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
      'İtiş / Çekiş / Bacak. Haftada 3 veya 6 gün yapılabilir. Orta seviye için ideal.',
      'Push / Pull / Legs. Run it 3 or 6 days a week. Great for intermediates.',
      'Push / Pull / Legs. 3 of 6 dagen per week. Ideaal voor gevorderden.'
    ),
    level: 'intermediate',
    daysPerWeek: 6,
    days: [
      {
        name: D('İtiş (Push)', 'Push', 'Push'),
        exercises: [
          { nameEn: 'Bench Press (Barbell)', sets: 4, reps: 8 },
          { nameEn: 'Overhead Press (Barbell)', sets: 3, reps: 10 },
          { nameEn: 'Incline Dumbbell Press', sets: 3, reps: 10 },
          { nameEn: 'Lateral Raise', sets: 4, reps: 15 },
          { nameEn: 'Triceps Pushdown (Cable)', sets: 3, reps: 12 },
          { nameEn: 'Overhead Triceps Extension', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Çekiş (Pull)', 'Pull', 'Pull'),
        exercises: [
          { nameEn: 'Deadlift', sets: 3, reps: 5 },
          { nameEn: 'Pull-up', sets: 3, reps: 8 },
          { nameEn: 'Barbell Row', sets: 4, reps: 10 },
          { nameEn: 'Seated Cable Row', sets: 3, reps: 12 },
          { nameEn: 'Face Pull', sets: 3, reps: 15 },
          { nameEn: 'Barbell Curl', sets: 3, reps: 12 },
        ],
      },
      {
        name: D('Bacak (Legs)', 'Legs', 'Legs'),
        exercises: [
          { nameEn: 'Back Squat', sets: 4, reps: 8 },
          { nameEn: 'Romanian Deadlift', sets: 3, reps: 10 },
          { nameEn: 'Leg Press', sets: 3, reps: 12 },
          { nameEn: 'Lying Leg Curl', sets: 3, reps: 12 },
          { nameEn: 'Standing Calf Raise', sets: 4, reps: 15 },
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
