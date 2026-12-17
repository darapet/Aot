/* AOT demo data.
   Everything in this file is fictional sample data used by the frontend-only demo mode.
   No live institution lookup, no verified admission requirements, no real prices. */

export const DEMO_MODE = true;

export const INSTITUTION_LIMIT = 5;
export const COURSE_LIMIT = 10;

/* Fake credentials printed on the sign-in screen so the flow can be tested safely. */
export const DEMO_CREDENTIALS = {
  email: 'demo.student@aot.test',
  password: 'demo-pass-2026',
};

export const DEMO_STUDENT = {
  name: 'Ada Demo Student',
  email: DEMO_CREDENTIALS.email,
  phone: '0800 000 0000',
  state: 'Lagos',
  examYear: '2026',
};

export const INSTITUTION_TYPES = [
  { id: 'university', label: 'University' },
  { id: 'polytechnic', label: 'Polytechnic' },
  { id: 'college', label: 'College of Education' },
];

/* Sample catalogue only. Names are invented so nothing here can be mistaken for a real school. */
export const SAMPLE_INSTITUTIONS = [
  { name: 'Greenfield University of Technology', type: 'university', location: 'Lagos' },
  { name: 'Riverside University, Ibadan', type: 'university', location: 'Oyo' },
  { name: 'Northgate University, Kano', type: 'university', location: 'Kano' },
  { name: 'Hillcrest University of Health Sciences', type: 'university', location: 'Enugu' },
  { name: 'Delta Crest University', type: 'university', location: 'Delta' },
  { name: 'Sunrise University, Abuja', type: 'university', location: 'FCT' },
  { name: 'Maritime University of the South', type: 'university', location: 'Rivers' },
  { name: 'Golden Gate University, Ilorin', type: 'university', location: 'Kwara' },
  { name: 'Harmony Polytechnic, Ikeja', type: 'polytechnic', location: 'Lagos' },
  { name: 'Coastal Polytechnic, Uyo', type: 'polytechnic', location: 'Akwa Ibom' },
  { name: 'Unity Polytechnic, Kaduna', type: 'polytechnic', location: 'Kaduna' },
  { name: 'Pinnacle Polytechnic, Benin', type: 'polytechnic', location: 'Edo' },
  { name: 'Crossroads Polytechnic, Abeokuta', type: 'polytechnic', location: 'Ogun' },
  { name: 'Beacon College of Education, Ilesa', type: 'college', location: 'Osun' },
  { name: 'Meridian College of Education, Jos', type: 'college', location: 'Plateau' },
  { name: 'Grace College of Education, Awka', type: 'college', location: 'Anambra' },
  { name: 'Legacy College of Education, Sokoto', type: 'college', location: 'Sokoto' },
];

export const SAMPLE_COURSES = {
  university: [
    'Accounting',
    'Architecture',
    'Biochemistry',
    'Business Administration',
    'Civil Engineering',
    'Computer Science',
    'Economics',
    'Electrical/Electronic Engineering',
    'English and Literary Studies',
    'Law',
    'Mass Communication',
    'Mechanical Engineering',
    'Medicine and Surgery',
    'Microbiology',
    'Nursing Science',
    'Pharmacy',
    'Political Science',
    'Psychology',
    'Public Administration',
    'Statistics',
  ],
  polytechnic: [
    'Accountancy (ND)',
    'Agricultural Technology (ND)',
    'Business Administration (ND)',
    'Computer Science (ND)',
    'Electrical/Electronic Engineering (ND)',
    'Estate Management (ND)',
    'Mass Communication (ND)',
    'Mechanical Engineering (ND)',
    'Quantity Surveying (ND)',
    'Science Laboratory Technology (ND)',
    'Surveying and Geo-Informatics (ND)',
    'Urban and Regional Planning (ND)',
  ],
  college: [
    'Education and Accounting',
    'Education and Biology',
    'Education and Chemistry',
    'Education and Economics',
    'Education and English',
    'Education and Mathematics',
    'Education and Physics',
    'Early Childhood Care Education',
    'Guidance and Counselling',
    'Integrated Science Education',
    'Primary Education Studies',
    'Special Needs Education',
  ],
};

export function coursesForType(type) {
  return SAMPLE_COURSES[type] || [];
}

export function institutionTypeLabel(type) {
  return (INSTITUTION_TYPES.find((t) => t.id === type) || INSTITUTION_TYPES[0]).label;
}

export function searchInstitutions(type, query) {
  const q = String(query || '').trim().toLowerCase();
  return SAMPLE_INSTITUTIONS.filter((i) => {
    if (i.type !== type) return false;
    if (!q) return true;
    return `${i.name} ${i.location}`.toLowerCase().includes(q);
  });
}

export function searchCourses(type, query) {
  const q = String(query || '').trim().toLowerCase();
  return coursesForType(type).filter((c) => !q || c.toLowerCase().includes(q));
}

/* Demo fee sheet. In the real build these amounts come from an admin screen plus a backend;
   here they are a local constant so the checkout flow can be tested. */
export const SERVICE_CATALOGUE = [
  {
    id: 'profile-setup',
    name: 'Application profile setup',
    note: 'Guided profile, document checklist and file naming.',
    fee: 5000,
  },
  {
    id: 'institution-shortlist',
    name: 'Institution shortlisting',
    note: 'Course and subject-combination review for your shortlist.',
    fee: 7500,
  },
  {
    id: 'jamb-guidance',
    name: 'JAMB / UTME profile guidance',
    note: 'Advisor support while you use your own JAMB profile.',
    fee: 4000,
  },
  {
    id: 'post-utme',
    name: 'Post-UTME preparation',
    note: 'Screening and post-UTME practice guidance.',
    fee: 9000,
  },
  {
    id: 'olevel-upload',
    name: "O'Level result upload support",
    note: 'Checklist review before results are submitted.',
    fee: 3500,
  },
  {
    id: 'admission-monitoring',
    name: 'Admission monitoring',
    note: 'Follow-up through screening, offer and clearance.',
    fee: 12000,
  },
];

export const INSTITUTION_PROCESSING_FEE = 2500;

export function serviceById(id) {
  return SERVICE_CATALOGUE.find((s) => s.id === id) || null;
}

export function money(amount) {
  const value = Number(amount) || 0;
  return '₦' + value.toLocaleString('en-NG');
}

export function demoFeeBreakdown(institutionCount, serviceIds) {
  const services = (serviceIds || []).map(serviceById).filter(Boolean);
  const serviceTotal = services.reduce((sum, s) => sum + s.fee, 0);
  const processingTotal = Math.max(0, institutionCount) * INSTITUTION_PROCESSING_FEE;
  return {
    services,
    serviceTotal,
    processingTotal,
    total: serviceTotal + processingTotal,
  };
}

export const PROGRESS_STEPS = [
  {
    title: 'Profile submitted',
    detail: 'Your contact details and profile picture were captured in this browser tab.',
  },
  {
    title: 'Institution and course review',
    detail: 'An advisor would confirm your shortlist against published requirements.',
  },
  {
    title: 'Application submission',
    detail: 'Your application would be filed with each institution.',
  },
  {
    title: 'Screening and post-UTME',
    detail: 'Advisor updates would appear here as each school screens candidates.',
  },
  {
    title: 'Admission decision',
    detail: 'Offer, acceptance and clearance guidance would be tracked here.',
  },
];

/* Illustrative only. These are generic shapes of typical requirements, not verified per-school facts. */
export function illustrativeRequirements(course, type) {
  const shared = [
    "Five O'Level credits including English Language and Mathematics (illustrative minimum)",
    'UTME result for the current year, used with your chosen subject combination (illustrative)',
    `${institutionTypeLabel(type)} screening or post-UTME as announced by the school (illustrative)`,
  ];
  const byType = {
    university: `UTME subject combination usually tied to ${course || 'your course'}; confirm on the school's own page (illustrative)`,
    polytechnic: `ND entry for ${course || 'your course'} usually accepts UTME or a school-specific screening route (illustrative)`,
    college: `NCE entry for ${course || 'your course'} usually follows UTME or a college screening route (illustrative)`,
  };
  return [...shared, byType[type] || byType.university];
}
