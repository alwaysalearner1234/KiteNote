import type { LessonPackage } from '../types/lesson';

export function slugifyLessonId(title: string): string {
  const clean = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || 'untitled-lesson';
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const SAMPLE_LESSONS: LessonPackage[] = [
  {
    schemaVersion: '1.0',
    lessonId: 'photosynthesis-basics',
    title: 'Photosynthesis Basics: How Plants Make Food',
    subject: 'Biology · Grades 7–9',
    summary:
      'Green plants use sunlight, water, and air to make their own food. This process gives plants energy and releases fresh oxygen into the air.',
    attribution:
      'Synthetic open educational sample written for Zero-Signal Lesson Packager. Licensed under CC BY 4.0 — free to retain, reuse, revise, remix, and redistribute with credit.',
    chunks: [
      {
        id: 'photo-1',
        heading: 'What Plants Need',
        body: 'Plants cannot walk to find food. Instead, they collect three simple ingredients. Their roots drink water from the soil. Tiny holes in their leaves take in carbon dioxide from the air. Sunlight gives the plant energy to mix them.',
      },
      {
        id: 'photo-2',
        heading: 'Inside the Leaf',
        body: 'Leaves look green because they contain a pigment called chlorophyll. Chlorophyll acts like a tiny solar panel inside leaf cells. It captures light energy from the sun. That energy powers the step that turns water and gas into food.',
      },
      {
        id: 'photo-3',
        heading: 'Sugar and Oxygen',
        body: 'The plant makes two products during photosynthesis. First, it builds a simple sugar called glucose to grow stems, roots, and new leaves. Second, it releases oxygen gas back into the air. People and animals breathe that oxygen to stay alive.',
      },
      {
        id: 'photo-4',
        heading: 'Day and Night',
        body: 'Photosynthesis needs light, so it mostly happens during the daytime. At night, plants stop capturing sunlight. They still use the sugar they stored earlier to stay healthy and grow slowly until morning returns.',
      },
    ],
    vocabulary: [
      {
        id: 'v-photo-1',
        term: 'Photosynthesis',
        definition: 'The process plants use to turn sunlight, water, and carbon dioxide into food.',
      },
      {
        id: 'v-photo-2',
        term: 'Chlorophyll',
        definition: 'The green pigment inside leaves that catches energy from sunlight.',
      },
      {
        id: 'v-photo-3',
        term: 'Carbon Dioxide',
        definition: 'A gas in the air that plants take in through small leaf openings.',
      },
      {
        id: 'v-photo-4',
        term: 'Glucose',
        definition: 'A simple sugar that plants make and use as food for growth.',
      },
      {
        id: 'v-photo-5',
        term: 'Oxygen',
        definition: 'A gas released by plants that humans and animals need to breathe.',
      },
    ],
    quiz: [
      {
        id: 'q-photo-1',
        question: 'Which three ingredients does a plant need for photosynthesis?',
        options: [
          'Sunlight, water, and carbon dioxide',
          'Sand, salt, and wind',
          'Oxygen, sugar, and rocks',
          'Soil, rain, and moonlight',
        ],
        correctIndex: 0,
        explanation:
          'Plants gather water through their roots, carbon dioxide from the air, and energy from sunlight.',
      },
      {
        id: 'q-photo-2',
        question: 'Why are most plant leaves green?',
        options: [
          'They reflect oxygen gas',
          'They hold a pigment called chlorophyll',
          'They absorb water from rain',
          'They store extra dirt from soil',
        ],
        correctIndex: 1,
        explanation: 'Chlorophyll gives leaves their green color and captures energy from sunlight.',
      },
      {
        id: 'q-photo-3',
        question: 'What food does photosynthesis build for the plant?',
        options: [
          'Carbon dioxide',
          'Chlorophyll',
          'A simple sugar called glucose',
          'Salt crystals',
        ],
        correctIndex: 2,
        explanation: 'Plants make glucose sugar so they can grow stems, roots, and leaves.',
      },
      {
        id: 'q-photo-4',
        question: 'Which helpful gas do plants release into the air?',
        options: ['Oxygen', 'Nitrogen smoke', 'Carbon dioxide', 'Steam'],
        correctIndex: 0,
        explanation: 'Oxygen is released as a second product and helps animals and people breathe.',
      },
      {
        id: 'q-photo-5',
        question: 'When does photosynthesis mostly take place?',
        options: [
          'Only underground',
          'Only during strong storms',
          'At night when leaves are cool',
          'During the day when sunlight is present',
        ],
        correctIndex: 3,
        explanation: 'Sunlight provides the energy for photosynthesis, so it happens during daylight hours.',
      },
    ],
    createdAt: '2026-12-19T08:00:00.000Z',
  },
  {
    schemaVersion: '1.0',
    lessonId: 'fractions-everyday-life',
    title: 'Fractions in Everyday Life',
    subject: 'Mathematics · Grades 5–7',
    summary:
      'A fraction shows equal parts of one whole item, like slices of bread or minutes in an hour. You can read every fraction by looking at its top and bottom numbers.',
    attribution:
      'Synthetic open educational sample written for Zero-Signal Lesson Packager. Licensed under CC BY 4.0.',
    chunks: [
      {
        id: 'frac-1',
        heading: 'Equal Parts of a Whole',
        body: 'Imagine one flatbread cut into 4 equal pieces. Each single piece is one-fourth of the bread. All 4 pieces must be the same size for the fraction to be fair and true.',
      },
      {
        id: 'frac-2',
        heading: 'Top and Bottom Numbers',
        body: 'A fraction has two numbers separated by a line. The bottom number (denominator) tells how many equal parts make the whole. The top number (numerator) tells how many parts you count or take.',
      },
      {
        id: 'frac-3',
        heading: 'Sharing and Comparing',
        body: 'If you eat 2 slices from a loaf cut into 4 equal slices, you ate 2/4. Notice that 2/4 covers the same amount as 1/2. Two different fractions can name the exact same size.',
      },
      {
        id: 'frac-4',
        heading: 'Adding Like Fractions',
        body: 'When two fractions share the same bottom number, add only the top numbers. For example, 1/8 + 3/8 equals 4/8. The piece size stays eighths because the whole is still cut into 8 equal parts.',
      },
    ],
    vocabulary: [
      {
        id: 'v-frac-1',
        term: 'Fraction',
        definition: 'A number that shows equal parts of one whole object or group.',
      },
      {
        id: 'v-frac-2',
        term: 'Numerator',
        definition: 'The top number of a fraction. It counts the parts you have.',
      },
      {
        id: 'v-frac-3',
        term: 'Denominator',
        definition: 'The bottom number of a fraction. It shows how many equal parts make one whole.',
      },
      {
        id: 'v-frac-4',
        term: 'Equivalent Fractions',
        definition: 'Two fractions that look different but show the same exact amount, like 1/2 and 2/4.',
      },
    ],
    quiz: [
      {
        id: 'q-frac-1',
        question: 'In the fraction 3/5, what does the number 5 tell you?',
        options: [
          'How many equal parts make one whole',
          'How many parts are missing',
          'How many wholes you own',
          'The weight of the object',
        ],
        correctIndex: 0,
        explanation: 'The bottom number is the denominator. It counts the total equal parts in one whole.',
      },
      {
        id: 'q-frac-2',
        question: 'A fruit bar is cut into 6 equal pieces. You eat 2 pieces. Which fraction did you eat?',
        options: ['6/2', '2/6', '4/6', '2/4'],
        correctIndex: 1,
        explanation: 'You ate 2 counted parts out of 6 equal total parts, which is 2/6.',
      },
      {
        id: 'q-frac-3',
        question: 'Which fraction is equal to 1/2?',
        options: ['1/4', '3/8', '2/4', '2/3'],
        correctIndex: 2,
        explanation: 'Two out of 4 equal pieces covers exactly half of the whole.',
      },
      {
        id: 'q-frac-4',
        question: 'What is 1/5 + 2/5?',
        options: ['3/10', '2/5', '1/10', '3/5'],
        correctIndex: 3,
        explanation: 'When the bottom numbers match, add the top numbers (1 + 2 = 3) and keep 5 on the bottom.',
      },
      {
        id: 'q-frac-5',
        question: 'What rule must parts follow to represent a true fraction?',
        options: [
          'All parts must be equal in size',
          'Parts must be colored blue',
          'There must be at least 10 parts',
          'Parts must be triangles',
        ],
        correctIndex: 0,
        explanation: 'Fractions only work correctly when every part of the whole has the exact same size.',
      },
    ],
    createdAt: '2026-12-19T08:00:00.000Z',
  },
  {
    schemaVersion: '1.0',
    lessonId: 'clean-water-filtration',
    title: 'Clean Water & Simple Sand Filtration',
    subject: 'Environmental Science · Grades 8–10',
    summary:
      'Clean drinking water protects communities from illness. Simple layered filters remove visible dirt first, and boiling or disinfection kills tiny germs.',
    attribution:
      'Synthetic open educational sample written for Zero-Signal Lesson Packager. Licensed under CC BY 4.0.',
    chunks: [
      {
        id: 'water-1',
        heading: 'Two Kinds of Pollution',
        body: 'Dirty water can hold two separate dangers. First are visible bits like mud, sand, and leaves. Second are invisible germs such as bacteria and viruses. Clear-looking water can still carry harmful germs.',
      },
      {
        id: 'water-2',
        heading: 'How Layers Trap Dirt',
        body: 'A simple sand filter stacks materials from large to small. Gravel on the bottom stops sand from washing out. Fine sand traps smaller particles of mud. Charcoal reduces some bad smells and tastes.',
      },
      {
        id: 'water-3',
        heading: 'Making Filtered Water Safe to Drink',
        body: 'Filtering alone does not remove every germ. After water passes through sand and looks clear, heat it to a rolling boil for at least 1 minute. Wait for it to cool in a clean, covered pot before drinking.',
      },
    ],
    vocabulary: [
      {
        id: 'v-water-1',
        term: 'Filtration',
        definition: 'Passing water through sand, cloth, or gravel to trap solid dirt and mud.',
      },
      {
        id: 'v-water-2',
        term: 'Disinfection',
        definition: 'A treatment step, like boiling, that kills harmful germs in water.',
      },
      {
        id: 'v-water-3',
        term: 'Turbidity',
        definition: 'How cloudy or muddy water looks because of floating particles.',
      },
      {
        id: 'v-water-4',
        term: 'Potable Water',
        definition: 'Water that is safe for people to drink without getting sick.',
      },
    ],
    quiz: [
      {
        id: 'q-water-1',
        question: 'If filtered water looks completely clear, is it automatically safe to drink?',
        options: [
          'Yes, clear water never has germs',
          'No, invisible germs can still be inside',
          'Yes, if it feels cold',
          'Only if it came from a stream',
        ],
        correctIndex: 1,
        explanation: 'Germs are too small to see. Water should be filtered and disinfected before drinking.',
      },
      {
        id: 'q-water-2',
        question: 'What does fine sand trap inside a layered water filter?',
        options: [
          'All viruses immediately',
          'Sunlight energy',
          'Small particles of mud and dirt',
          'Oxygen bubbles',
        ],
        correctIndex: 2,
        explanation: 'Tightly packed fine sand catches small bits of floating dirt and lowers cloudiness.',
      },
      {
        id: 'q-water-3',
        question: 'How long should filtered water stay at a rolling boil to disinfect it?',
        options: ['5 seconds', '10 seconds', '30 seconds', 'At least 1 minute'],
        correctIndex: 3,
        explanation: 'A rolling boil for at least 1 full minute kills harmful bacteria and viruses.',
      },
      {
        id: 'q-water-4',
        question: 'Which layer keeps the fine sand from falling out the bottom of a filter?',
        options: ['Gravel', 'Dry leaves', 'Sugar', 'Air gap'],
        correctIndex: 0,
        explanation: 'Coarse gravel holds the fine sand layer in place while letting water flow out.',
      },
      {
        id: 'q-water-5',
        question: 'How should safe drinking water be stored after it cools?',
        options: [
          'In an open bucket outdoors',
          'In a clean, covered container',
          'Mixed with river mud',
          'In a dirty cup near animals',
        ],
        correctIndex: 1,
        explanation: 'A clean, covered container keeps dust, insects, and new germs out of the water.',
      },
    ],
    createdAt: '2026-12-19T08:00:00.000Z',
  },
];

export function createBlankLesson(): LessonPackage {
  const uid = Date.now().toString(36);
  return {
    schemaVersion: '1.0',
    lessonId: `lesson-${uid}`,
    title: 'New Offline Lesson',
    subject: 'Subject · Grade Level',
    summary: '',
    attribution: 'Open Educational Resource — CC BY 4.0',
    chunks: [
      {
        id: createId('chunk'),
        heading: 'Introduction',
        body: 'Write one short, plain-language idea here. Aim for 3 to 5 short sentences so learners can read comfortably on a small phone screen.',
      },
    ],
    vocabulary: [
      {
        id: createId('vocab'),
        term: 'Key Term',
        definition: 'Short definition in everyday words.',
      },
    ],
    quiz: [
      {
        id: createId('quiz'),
        question: 'Write your first comprehension question here.',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctIndex: 0,
        explanation: 'Explain the answer in one or two clear, friendly sentences.',
      },
    ],
    createdAt: new Date().toISOString(),
  };
}
