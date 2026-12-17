import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  DEMO_CREDENTIALS,
  INSTITUTION_LIMIT,
  COURSE_LIMIT,
  SERVICE_CATALOGUE,
  searchInstitutions,
  searchCourses,
  illustrativeRequirements,
  money,
} from '../src/data.js';
import {
  createInitialState,
  addInstitution,
  addCourse,
  removeInstitution,
  removeCourse,
  setType,
  toggleService,
  contactIsComplete,
  shortlistIsComplete,
  canCheckout,
  stepGate,
  goToStep,
  completeMockPayment,
  admissionTotals,
  progressFor,
  advanceStage,
  mockReference,
  WIZARD_STEPS,
} from '../src/store.js';
import { admissionView } from '../src/admission-view.js';
import { dashboardView, researchView } from '../src/dashboard-view.js';

const run = promisify(execFile);

function filledState() {
  const state = createInitialState();
  state.admission.profile = {
    name: 'Ada Demo Student',
    email: 'ada@example.test',
    phone: '0800 000 0000',
    state: 'Lagos',
    password: 'demo-pass-2026',
  };
  const picker = state.admission.picker;
  addInstitution(picker, 'Greenfield University of Technology', 'university');
  addCourse(picker, 0, 'Computer Science');
  addCourse(picker, 0, 'Law');
  toggleService(state.admission, 'profile-setup');
  toggleService(state.admission, 'admission-monitoring');
  return state;
}

test('demo credentials and sample data are fictional', () => {
  assert.equal(DEMO_CREDENTIALS.email, 'demo.student@aot.test');
  assert.ok(DEMO_CREDENTIALS.password.length >= 8);
  assert.match(DEMO_CREDENTIALS.email, /\.test$/);
  assert.ok(illustrativeRequirements('Law', 'university').every((line) => /illustrative/.test(line)));
});

test('consultation and admission shortlists cap at 5 institutions and 10 courses each', () => {
  const state = createInitialState();
  const picker = state.research;
  const names = searchInstitutions('university', '').slice(0, INSTITUTION_LIMIT);
  assert.equal(names.length, INSTITUTION_LIMIT);
  names.forEach((row) => assert.equal(addInstitution(picker, row.name, row.type).ok, true));
  assert.equal(picker.institutions.length, INSTITUTION_LIMIT);
  const extra = searchInstitutions('university', '').find((row) => !names.some((n) => n.name === row.name));
  const blocked = addInstitution(picker, extra.name, extra.type);
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /up to 5 institutions/);
  assert.equal(addInstitution(picker, names[0].name, names[0].type).ok, false);

  const courses = searchCourses('university', '').slice(0, COURSE_LIMIT);
  assert.equal(courses.length, COURSE_LIMIT);
  courses.forEach((course) => assert.equal(addCourse(picker, 0, course).ok, true));
  assert.equal(picker.institutions[0].courses.length, COURSE_LIMIT);
  const eleventh = searchCourses('university', '').find((course) => !courses.includes(course));
  const courseBlocked = addCourse(picker, 0, eleventh);
  assert.equal(courseBlocked.ok, false);
  assert.match(courseBlocked.message, /up to 10 courses/);
  assert.equal(addCourse(picker, 0, 'Not A Real Course').ok, false);
});

test('picker search filters by name, state and institution type', () => {
  const lagos = searchInstitutions('university', 'lagos');
  assert.ok(lagos.length > 0);
  lagos.forEach((row) => assert.equal(row.type, 'university'));
  assert.equal(searchInstitutions('polytechnic', 'lagos').every((row) => row.type === 'polytechnic'), true);
  assert.ok(searchInstitutions('university', 'nowhere-at-all').length === 0);
  assert.ok(searchCourses('polytechnic', 'computer').some((course) => /Computer Science/.test(course)));
  assert.equal(searchCourses('university', 'education').every((c) => /education/i.test(c)), true);
  const picker = createInitialState().research;
  setType(picker, 'college');
  assert.equal(picker.type, 'college');
  assert.equal(picker.query, '');
});

test('wizard gates, fees and mock checkout behave as a demo', () => {
  const state = createInitialState();
  assert.equal(contactIsComplete(state.admission.profile), false);
  assert.equal(stepGate(state.admission, 0).ok, false);
  assert.equal(stepGate(state.admission, 2).ok, false);
  assert.equal(stepGate(state.admission, 3).ok, false);

  const ready = filledState();
  assert.equal(contactIsComplete(ready.admission.profile), true);
  assert.equal(shortlistIsComplete(ready.admission.picker), true);
  assert.equal(canCheckout(ready.admission), true);

  const totals = admissionTotals(ready.admission);
  const serviceTotal = SERVICE_CATALOGUE
    .filter((s) => ready.admission.services.includes(s.id))
    .reduce((sum, s) => sum + s.fee, 0);
  assert.equal(totals.serviceTotal, serviceTotal);
  assert.equal(totals.processingTotal, 2500 * ready.admission.picker.institutions.length);
  assert.equal(totals.total, serviceTotal + totals.processingTotal);

  goToStep(ready.admission, 99);
  assert.equal(ready.admission.step, WIZARD_STEPS.length - 1);

  assert.equal(ready.admission.payment.paid, false);
  const payment = completeMockPayment(ready.admission, 'Demo card');
  assert.equal(ready.admission.payment.paid, true);
  assert.equal(ready.admission.submitted, true);
  assert.match(payment.reference, /^AOT-DEMO-[A-Z0-9]+$/);
  assert.equal(payment.total, totals.total);
  assert.notEqual(mockReference(), mockReference());
});

test('unpaid or incomplete shortlists cannot reach checkout', () => {
  const state = createInitialState();
  state.admission.profile = filledState().admission.profile;
  assert.equal(canCheckout(state.admission), false);
  addInstitution(state.admission.picker, 'Harmony Polytechnic, Ikeja', 'polytechnic');
  assert.equal(canCheckout(state.admission), false, 'no course yet');
  addCourse(state.admission.picker, 0, 'Computer Science (ND)');
  assert.equal(canCheckout(state.admission), false, 'no service yet');
  toggleService(state.admission, 'post-utme');
  assert.equal(canCheckout(state.admission), true);
  removeCourse(state.admission.picker, 0, 'Computer Science (ND)');
  assert.equal(canCheckout(state.admission), false);
  removeInstitution(state.admission.picker, 0);
  assert.equal(state.admission.picker.institutions.length, 0);
});

test('admission wizard renders every step with demo-only wording', () => {
  const state = filledState();
  const steps = [];
  for (let step = 0; step < WIZARD_STEPS.length; step += 1) {
    state.admission.step = step;
    steps.push(admissionView(state));
  }
  assert.match(steps[0], /Never enter your JAMB password/);
  assert.match(steps[0], /Demo-only credential/);
  assert.match(steps[0], /data-field="profile\.email"/);
  assert.match(steps[1], /type="file" accept="image\/\*" data-photo/);
  assert.match(steps[2], /data-picker-search="admission"/);
  assert.match(steps[2], /Illustrative only|ILLUSTRATIVE REQUIREMENTS/);
  steps[2].match(/data-add-course="[^"]*"/g).forEach((token) => assert.ok(token));
  assert.match(steps[3], /data-service="profile-setup"/);
  assert.match(steps[3], /Demo total/);
  assert.match(steps[4], /Pay .*\(demo\)/);
  assert.match(steps[4], /No card is charged/);
  assert.equal((steps[0].match(/type="password"/g) || []).length, 1, 'only the demo account password, no JAMB field');
  assert.doesNotMatch(steps.join(''), /type="password"[^>]*data-field="exam/i);
});

test('submitted application shows a demo receipt and dashboard progress', () => {
  const state = filledState();
  completeMockPayment(state.admission);
  const confirmation = admissionView(state);
  assert.match(confirmation, /Application submitted/);
  assert.match(confirmation, new RegExp(state.admission.payment.reference));

  const progress = progressFor(state.admission);
  assert.equal(progress[0].status, 'done');
  assert.equal(progress[1].status, 'done');
  assert.equal(progress[2].status, 'active');
  assert.equal(progressFor(createInitialState().admission)[0].status, 'active');
  advanceStage(state.admission);
  assert.equal(progressFor(state.admission)[2].status, 'done');

  const dashboard = dashboardView(state);
  assert.match(dashboard, /Admission progress/);
  assert.match(dashboard, /Submitted/);
  assert.match(dashboard, /Greenfield University of Technology/);
  assert.match(dashboard, /Computer Science/);
  assert.match(dashboard, /Never asks for a JAMB password|never asks for a JAMB password/i);
  assert.match(dashboard, /Face ID/);
  assert.match(dashboard, /Demo data only/);
});

test('research consultation view is searchable and gated on a complete shortlist', () => {
  const state = createInitialState();
  const empty = researchView(state);
  assert.match(empty, /Research your options first/);
  assert.match(empty, /data-action="request-research" disabled/);
  assert.match(empty, /data-picker-search="research"/);
  addInstitution(state.research, 'Grace College of Education, Awka', 'college');
  assert.match(researchView(state), /request-research" disabled/);
  addCourse(state.research, 0, 'Education and English');
  const ready = researchView(state);
  assert.match(ready, /data-action="request-research" >/);
  assert.match(ready, /Education and English/);
});

test('no secrets or browser storage are persisted anywhere in the frontend', async () => {
  const files = ['src/app.js', 'src/store.js', 'src/data.js', 'src/admission-view.js', 'src/dashboard-view.js', 'src/picker-view.js', 'src/portal-view.js'];
  for (const file of files) {
    const text = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /localStorage\s*[.[]|sessionStorage\s*[.[]|document\.cookie|indexedDB\s*[.[]/i, `${file} persists data`);
    assert.doesNotMatch(text, /name="[^"]*jamb[^"]*password/i, `${file} has a JAMB password input`);
    assert.doesNotMatch(text, /type="password"[^>]*jamb/i, `${file} has a JAMB password input`);
  }
  const store = await readFile(new URL('../src/store.js', import.meta.url), 'utf8');
  assert.match(store, /state lives only while the tab is open/);
});

test('runtime modules parse as plain ESM with no framework or build step', async () => {
  for (const file of ['src/app.js', 'src/store.js', 'src/admission-view.js', 'src/dashboard-view.js', 'src/picker-view.js']) {
    await run(process.execPath, ['--check', new URL(`../${file}`, import.meta.url).pathname]);
    const text = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /react-dom|from ['"]react|\.tsx\b|import\.meta\.env|vite/i, `${file} has a forbidden runtime dependency`);
  }
});

test('portal styles are a separate file and the landing markup is intact', async () => {
  const html = await readFile('index.html', 'utf8');
  assert.match(html, /href="\.\/src\/styles\.css"/);
  assert.match(html, /href="\.\/src\/portal\.css"/);
  const base = await readFile('src/styles.css', 'utf8');
  assert.doesNotMatch(base, /wizard-step/, 'base stylesheet must stay untouched');
  const portal = await readFile('src/portal.css', 'utf8');
  assert.match(portal, /\.wizard-step/);
});
