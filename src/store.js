/* In-memory demo state for the AOT student portal.

   Nothing here is written to localStorage, sessionStorage, cookies or a server:
   the state lives only while the tab is open. That is deliberate while there is no
   secure backend, and it is why no JAMB credential is ever placed in this object.

   Demo-only account password on the signup step is held in memory for this tab and
   is never rendered back, logged or persisted. Real authentication, one-time codes
   and passkeys belong to the backend phase. */

import {
  DEMO_STUDENT,
  INSTITUTION_LIMIT,
  COURSE_LIMIT,
  PROGRESS_STEPS,
  coursesForType,
  demoFeeBreakdown,
} from './data.js';

export const WIZARD_STEPS = [
  'Account & contact',
  'Profile image',
  'Institutions & courses',
  'Services & fees',
  'Review & demo checkout',
];

export function emptyPicker(type = 'university') {
  return { type, query: '', institutions: [] };
}

export function emptyEntry(name, type, location = '') {
  return { name, type, location, courses: [], courseQuery: '' };
}

export function createInitialState() {
  return {
    view: 'home',
    menu: false,
    notice: '',
    auth: '',
    otp: false,
    signedIn: false,
    user: { ...DEMO_STUDENT },
    selected: [],
    research: emptyPicker(),
    admission: {
      step: 0,
      profile: { name: '', email: '', phone: '', state: '', password: '' },
      exam: { year: '2026', score: '', regNo: '' },
      photo: { name: '', url: '' },
      picker: emptyPicker(),
      services: [],
      payment: { paid: false, reference: '', method: '', total: 0, at: '' },
      submitted: false,
      stage: 0,
    },
    activeStage: 0,
    adminStages: [1, 2, 0],
    checklists: {},
    sentContact: false,
    appData: { name: '', email: '', utme: '', year: '', olevel: '', school: '', course: '', second: '' },
  };
}

export function pickerFor(state, key) {
  return key === 'research' ? state.research : state.admission.picker;
}

function normalized(name) {
  return String(name || '').trim().toLowerCase();
}

export function addInstitution(picker, name, type) {
  if (!name) return { ok: false, message: 'Choose an institution first.' };
  if (picker.institutions.length >= INSTITUTION_LIMIT) {
    return { ok: false, message: `You can add up to ${INSTITUTION_LIMIT} institutions.` };
  }
  if (picker.institutions.some((i) => normalized(i.name) === normalized(name))) {
    return { ok: false, message: `${name} is already on your list.` };
  }
  picker.institutions.push(emptyEntry(name, type));
  return { ok: true, message: `${name} added.` };
}

export function removeInstitution(picker, index) {
  if (index < 0 || index >= picker.institutions.length) return { ok: false, message: '' };
  const [removed] = picker.institutions.splice(index, 1);
  return { ok: true, message: `${removed.name} removed.` };
}

export function addCourse(picker, index, course) {
  const entry = picker.institutions[index];
  if (!entry) return { ok: false, message: 'Choose an institution first.' };
  if (!course) return { ok: false, message: 'Choose a course first.' };
  const valid = coursesForType(entry.type).some((c) => normalized(c) === normalized(course));
  if (!valid) return { ok: false, message: 'That course is not in the sample catalogue.' };
  if (entry.courses.length >= COURSE_LIMIT) {
    return { ok: false, message: `You can pick up to ${COURSE_LIMIT} courses per institution.` };
  }
  if (entry.courses.some((c) => normalized(c) === normalized(course))) {
    return { ok: false, message: `${course} is already selected for ${entry.name}.` };
  }
  entry.courses.push(course);
  return { ok: true, message: `${course} added to ${entry.name}.` };
}

export function removeCourse(picker, index, course) {
  const entry = picker.institutions[index];
  if (!entry) return { ok: false, message: '' };
  entry.courses = entry.courses.filter((c) => c !== course);
  return { ok: true, message: `${course} removed from ${entry.name}.` };
}

export function setType(picker, type) {
  picker.type = type;
  picker.query = '';
  return picker;
}

export function toggleService(admission, id) {
  admission.services = admission.services.includes(id)
    ? admission.services.filter((s) => s !== id)
    : [...admission.services, id];
  return admission.services;
}

export function totalSelectedCourses(picker) {
  return picker.institutions.reduce((sum, entry) => sum + entry.courses.length, 0);
}

export function shortlistIsComplete(picker) {
  return picker.institutions.length > 0 &&
    picker.institutions.every((entry) => entry.courses.length > 0);
}

export function mockReference() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const salt = Math.floor(Math.random() * 46656).toString(36).toUpperCase().padStart(3, '0');
  return `AOT-DEMO-${stamp}${salt}`;
}

/* Demo fee sheet total for the admission flow: selected services plus a
   per-institution processing fee. Illustrative amounts only. */
export function admissionTotals(admission) {
  return demoFeeBreakdown(admission.picker.institutions.length, admission.services);
}

export function contactIsComplete(profile) {
  return Boolean(
    String(profile.name || '').trim() &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(profile.email || '').trim()) &&
    String(profile.phone || '').replace(/\D/g, '').length >= 7 &&
    String(profile.state || '').trim() &&
    String(profile.password || '').length >= 8
  );
}

export function canCheckout(admission) {
  return contactIsComplete(admission.profile) &&
    shortlistIsComplete(admission.picker) &&
    admission.services.length > 0;
}

export function stepGate(admission, step) {
  if (step === 0) {
    return contactIsComplete(admission.profile)
      ? { ok: true, message: '' }
      : { ok: false, message: 'Add your name, a valid email, phone number, state and a demo password of at least 8 characters.' };
  }
  if (step === 1) return { ok: true, message: '' };
  if (step === 2) {
    return shortlistIsComplete(admission.picker)
      ? { ok: true, message: '' }
      : { ok: false, message: 'Add at least one institution and choose at least one course for each one.' };
  }
  if (step === 3) {
    return admission.services.length
      ? { ok: true, message: '' }
      : { ok: false, message: 'Select at least one service so the demo checkout has a total.' };
  }
  return { ok: true, message: '' };
}

export function goToStep(admission, step) {
  admission.step = Math.max(0, Math.min(WIZARD_STEPS.length - 1, Number(step) || 0));
  return admission.step;
}

export function completeMockPayment(admission, method = 'Demo card') {
  const totals = admissionTotals(admission);
  admission.payment = {
    paid: true,
    reference: mockReference(),
    method,
    total: totals.total,
    at: new Date().toISOString().slice(0, 10),
  };
  admission.submitted = true;
  admission.stage = Math.max(1, admission.stage);
  return admission.payment;
}

/* Progress view for the dashboard. Status is derived, never stored twice. */
export function progressFor(admission) {
  const reached = admission.submitted ? 1 + Number(admission.stage || 0) : 0;
  return PROGRESS_STEPS.map((step, index) => ({
    ...step,
    index,
    status: index < reached ? 'done' : index === reached ? 'active' : 'todo',
  }));
}

export function advanceStage(admission) {
  if (!admission.submitted) return admission.stage;
  admission.stage = Math.min(PROGRESS_STEPS.length - 1, Number(admission.stage || 0) + 1);
  return admission.stage;
}
