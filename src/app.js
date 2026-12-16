/* AOT frontend controller.

   Frontend only: no backend, no real authentication, no payment provider, no OTP.
   All portal state lives in memory for the current tab (see store.js) and is never
   written to localStorage, sessionStorage, cookies or a server. No JAMB password is
   collected anywhere. Admin Face ID is future scope and is not implemented. */

import { renderHome, services, stages, students } from './vanilla-view.js';
import { portalView, authView } from './portal-view.js';
import { admissionView } from './admission-view.js';
import { dashboardView, researchView } from './dashboard-view.js';
import { DEMO_CREDENTIALS } from './data.js';
import {
  createInitialState,
  pickerFor,
  addInstitution,
  removeInstitution,
  addCourse,
  removeCourse,
  setType,
  toggleService,
  goToStep,
  stepGate,
  completeMockPayment,
  admissionTotals,
  advanceStage,
  mockReference,
} from './store.js';

const root = document.querySelector('#app');
const state = createInitialState();
state.researchRequested = false;

window.AOTStages = stages;
window.AOTStudents = students;

const views = {
  home: () => renderHome(state),
  student: () => dashboardView(state),
  admission: () => admissionView(state),
  research: () => researchView(state),
  admin: () => portalView({ ...state, view: 'admin' }),
};

function noticeBlock() {
  return state.notice
    ? `<div class="notice" role="status"><span>${state.notice}</span><button data-action="dismiss" aria-label="Dismiss">×</button></div>`
    : '';
}

function render() {
  const active = document.activeElement;
  const focusKey = active && active.dataset ? active.dataset.focus : '';
  const caret = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;

  if (state.auth) {
    root.innerHTML = `${authView(state)}${noticeBlock()}`;
  } else {
    const view = views[state.view] || views.home;
    root.innerHTML = `${view()}${noticeBlock()}`;
  }

  if (focusKey) {
    const restored = root.querySelector(`[data-focus="${focusKey}"]`);
    if (restored) {
      restored.focus();
      if (caret !== null && typeof restored.setSelectionRange === 'function') {
        const end = restored.value.length;
        restored.setSelectionRange(Math.min(caret, end), Math.min(caret, end));
      }
    }
  }
}

function page(view) {
  state.view = views[view] ? view : 'home';
  state.auth = '';
  state.otp = false;
  state.notice = '';
  state.menu = false;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function announce(message) {
  state.notice = message;
  render();
}

function fieldPath(path) {
  return /^(profile|exam|payment)\./.test(path) ? `admission.${path}` : path;
}

function setPath(path, value) {
  const parts = fieldPath(path).split('.');
  let target = state;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!target[parts[i]] || typeof target[parts[i]] !== 'object') target[parts[i]] = {};
    target = target[parts[i]];
  }
  target[parts[parts.length - 1]] = value;
}

function setPickerQuery(key, value) {
  pickerFor(state, key).query = value;
}

function whatsapp(message) {
  const number = (window.AOT_WHATSAPP_NUMBER || document.querySelector('meta[name="aot-whatsapp-number"]')?.content || '').replace(/\D/g, '');
  if (number) {
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    announce('Your message is ready in WhatsApp. Review it there before sending.');
    return;
  }
  const fallback = () => {
    const t = document.createElement('textarea');
    t.value = message;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.append(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
    return ok;
  };
  const done = (ok) => announce(ok
    ? 'WhatsApp is not configured, so we copied your message. Add a WhatsApp number to enable direct chat.'
    : 'WhatsApp is not configured. Add a WhatsApp number to enable direct chat.');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(message).then(() => done(true)).catch(() => done(fallback()));
  else done(fallback());
}

function nextStep() {
  const gate = stepGate(state.admission, state.admission.step);
  if (!gate.ok) {
    announce(gate.message);
    return;
  }
  const totals = admissionTotals(state.admission);
  goToStep(state.admission, state.admission.step + 1);
  if (state.admission.step === 3 && !state.admission.services.length) {
    announce('Pick the services you want. Demo total updates as you tick them.');
  } else if (state.admission.step === 4) {
    announce(`Review step. Demo total is ${new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(totals.total)} and nothing is charged.`);
  } else {
    announce('');
  }
}

function pay() {
  const a = state.admission;
  if (!a.services.length) {
    announce('Select at least one service before checkout.');
    return;
  }
  if (!a.picker.institutions.length) {
    announce('Add at least one institution and course before checkout.');
    return;
  }
  const payment = completeMockPayment(a, a.payment.method || 'Demo card');
  state.signedIn = true;
  if (!a.profile.name) a.profile.name = state.user.name;
  state.view = 'student';
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  announce(`Demo payment ${payment.reference} created. No real money moved and nothing was saved to a server.`);
}

function updatePicker(picker, key, result) {
  if (!result.ok) announce(result.message);
  else announce(result.message);
  setPickerQuery(key, '');
  render();
}

root.addEventListener('click', (e) => {
  const t = e.target.closest('[data-action],[data-page],[data-auth],[data-jump],[data-toggle],[data-wa],[data-stage],[data-wizard-step],[data-picker-type],[data-add-institution],[data-remove-institution],[data-add-course],[data-remove-course],[data-service]');
  if (!t) return;

  if (t.dataset.auth) {
    state.auth = t.dataset.auth;
    state.otp = false;
    state.notice = '';
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (t.dataset.page) { page(t.dataset.page); return; }
  if (t.dataset.jump) {
    const id = t.dataset.jump;
    if (state.view !== 'home' || state.auth) {
      state.view = 'home';
      state.auth = '';
      state.menu = false;
      render();
    } else {
      state.menu = false;
      render();
    }
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }));
    return;
  }
  if (t.dataset.toggle) {
    const id = t.dataset.toggle;
    state.selected = state.selected.includes(id) ? state.selected.filter((x) => x !== id) : [...state.selected, id];
    render();
    if (t.closest('.service-card')) document.getElementById('estimator')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  if (t.dataset.wa) { whatsapp(t.dataset.wa); return; }
  if (t.dataset.stage !== undefined) { state.activeStage = Number(t.dataset.stage); render(); return; }

  if (t.dataset.pickerType) {
    const key = t.dataset.pickerKey || 'admission';
    setType(pickerFor(state, key), t.dataset.pickerType);
    announce(`Showing sample ${t.dataset.pickerType} options.`);
    render();
    return;
  }
  if (t.dataset.addInstitution) {
    const key = t.dataset.pickerKey || 'admission';
    updatePicker(pickerFor(state, key), key, addInstitution(pickerFor(state, key), t.dataset.addInstitution, t.dataset.addType));
    return;
  }
  if (t.dataset.removeInstitution !== undefined) {
    const key = t.dataset.pickerKey || 'admission';
    updatePicker(pickerFor(state, key), key, removeInstitution(pickerFor(state, key), Number(t.dataset.removeInstitution)));
    return;
  }
  if (t.dataset.addCourse) {
    const key = t.dataset.pickerKey || 'admission';
    updatePicker(pickerFor(state, key), key, addCourse(pickerFor(state, key), Number(t.dataset.entryIndex), t.dataset.addCourse));
    return;
  }
  if (t.dataset.removeCourse) {
    const key = t.dataset.pickerKey || 'admission';
    updatePicker(pickerFor(state, key), key, removeCourse(pickerFor(state, key), Number(t.dataset.entryIndex), t.dataset.removeCourse));
    return;
  }
  if (t.dataset.wizardStep !== undefined) {
    goToStep(state.admission, Number(t.dataset.wizardStep));
    announce('');
    render();
    return;
  }

  switch (t.dataset.action) {
    case 'menu': state.menu = !state.menu; render(); break;
    case 'dismiss': state.notice = ''; render(); break;
    case 'home': e.preventDefault(); page('home'); break;
    case 'auth-back': e.preventDefault(); state.auth = ''; state.otp = false; state.notice = ''; render(); break;
    case 'auth-switch': state.auth = state.auth === 'register' ? 'login' : 'register'; state.otp = false; render(); break;
    case 'quote': whatsapp(`Hello AOT, I would like a tailored quote for: ${state.selected.map((id) => services.find((s) => s[0] === id)[2]).join(', ')}.`); break;
    case 'wizard-next': nextStep(); break;
    case 'wizard-back': goToStep(state.admission, state.admission.step - 1); announce(''); render(); break;
    case 'pay': pay(); break;
    case 'sign-out':
      state.signedIn = false;
      state.view = 'home';
      announce('Signed out of the demo portal. Demo data stays in this tab only.');
      render();
      break;
    case 'clear-photo':
      state.admission.photo = { name: '', url: '' };
      announce('Profile image removed from this tab.');
      render();
      break;
    case 'advance-stage':
      advanceStage(state.admission);
      announce('Demo advisor update simulated. Nothing is saved.');
      render();
      break;
    case 'request-research':
      state.researchRequested = true;
      announce(`Demo research request logged in this tab: ${state.research.institutions.length} institutions, ${state.research.institutions.reduce((n, i) => n + i.courses.length, 0)} courses. No message was sent.`);
      render();
      break;
    default: break;
  }
});

root.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('input[type=checkbox][data-toggle]')) {
    const id = t.dataset.toggle;
    state.selected = t.checked ? [...new Set([...state.selected, id])] : state.selected.filter((x) => x !== id);
    render();
  }
  if (t.matches('input[type=checkbox][data-service]')) {
    toggleService(state.admission, t.dataset.service);
    render();
  }
  if (t.matches('[data-admin-stage]')) {
    const i = Number(t.dataset.adminStage);
    const v = Number(t.value);
    state.adminStages[i] = v;
    announce(`${students[i][1]} demo stage changed to ${stages[v]}. This preview does not save changes.`);
    render();
  }
  if (t.matches('[data-file]')) {
    const file = t.files?.[0];
    if (file) {
      state.checklists[t.dataset.file] = file.name;
      announce(`${file.name} selected for the demo checklist. The file is not uploaded.`);
      render();
    }
  }
  if (t.matches('[data-photo]')) {
    const file = t.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      announce('Choose an image file for the demo profile photo.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      announce('That image is larger than 3 MB, so it was not loaded. Pick a smaller one.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.admission.photo = { name: file.name, url: String(reader.result || '') };
      announce(`${file.name} previewed in this tab. It was not uploaded or saved.`);
      render();
    };
    reader.onerror = () => announce('That image could not be read. Try a different file.');
    reader.readAsDataURL(file);
  }
  if (t.matches('[data-field]') && t.tagName === 'SELECT') {
    setPath(t.dataset.field, t.value);
    if (t.dataset.field === 'payment.method') {
      announce(`Demo method set to ${t.value}. No payment provider is called.`);
      render();
    }
  }
});

root.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.pickerSearch) {
    setPickerQuery(t.dataset.pickerSearch, t.value);
    state.notice = '';
    render();
    return;
  }
  if (t.dataset.courseSearch) {
    const [key, index] = t.dataset.courseSearch.split(':');
    const entry = pickerFor(state, key).institutions[Number(index)];
    if (entry) entry.courseQuery = t.value;
    state.notice = '';
    render();
    return;
  }
  if (t.dataset.field) {
    setPath(t.dataset.field, t.value);
  }
  if (t.closest('.application-form')) {
    const form = t.closest('form');
    const data = new FormData(form);
    for (const k of Object.keys(state.appData)) state.appData[k] = data.get(k) || '';
  }
});

root.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.dataset.form === 'contact') {
    const d = new FormData(f);
    state.sentContact = true;
    render();
    whatsapp(`Hello AOT, my name is ${d.get('name')}. Email: ${d.get('email')}. ${d.get('message')}`);
  }
  if (f.dataset.form === 'school') {
    const d = new FormData(f);
    whatsapp(`Hello AOT, I am making an institutional enquiry. Institution: ${d.get('institution')}. Contact: ${d.get('contact')}. Email: ${d.get('email')}. Interest: ${d.get('interest')}. Message: ${d.get('message') || 'Not provided'}`);
  }
  if (f.dataset.form === 'application') {
    state.notice = 'Application form is a preview. Your details are held only in this page and are not saved.';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (f.dataset.form === 'auth') {
    const d = new FormData(f);
    const email = String(d.get('email') || '').trim().toLowerCase();
    const password = String(d.get('password') || '');
    if (state.auth === 'register') {
      state.admission.profile.name = String(d.get('name') || '').trim() || state.admission.profile.name;
      state.admission.profile.email = email;
      state.admission.profile.password = password;
      state.signedIn = true;
      state.auth = '';
      state.view = 'admission';
      state.admission.step = 0;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      announce('Demo account created in this tab only. No account, email code or server session exists yet.');
      return;
    }
    if (email === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password) {
      state.signedIn = true;
      state.user = { ...state.user, email };
      state.auth = '';
      state.view = 'student';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      announce('Signed in with the demo credentials. Everything here is in-memory demo data.');
    } else {
      announce(`Demo sign-in only accepts the demo credentials listed on this card (${DEMO_CREDENTIALS.email}). Real auth arrives with the backend.`);
    }
  }
  if (f.dataset.form === 'otp') {
    state.notice = 'This frontend preview does not send email codes yet.';
    render();
  }
});

/* Keep the demo honest: nothing in this tab is persisted. */
window.addEventListener('beforeunload', () => {
  state.admission.profile.password = '';
});

/* Expose a tiny debug handle for the demo credentials so testers can copy them. */
window.AOT_DEMO = {
  credentials: { ...DEMO_CREDENTIALS },
  reference: () => mockReference(),
};

render();
