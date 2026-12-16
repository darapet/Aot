/* Multi-step admission signup wizard (frontend only).
   Steps: account & contact, profile image, institutions & courses, services & fees,
   review & demo checkout. No backend, no real payment, no JAMB credentials. */

import { SERVICE_CATALOGUE, money, institutionTypeLabel, INSTITUTION_LIMIT, COURSE_LIMIT, INSTITUTION_PROCESSING_FEE } from './data.js';
import { WIZARD_STEPS, admissionTotals, stepGate, canCheckout } from './store.js';
import { renderPicker, esc } from './picker-view.js';

export const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo',
  'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa',
  'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba',
  'Yobe', 'Zamfara', 'Outside Nigeria',
];

const EXAM_YEARS = ['2026', '2025', '2024'];

function stepper(step) {
  return `<ol class="stepper">${WIZARD_STEPS.map((label, index) => {
    const state = index < step ? 'done' : index === step ? 'current' : 'todo';
    const clickable = index <= step;
    return `<li class="stepper-item ${state}">
      <button type="button" ${clickable ? `data-wizard-step="${index}"` : 'disabled'} aria-current="${index === step ? 'step' : 'false'}">
        <span class="stepper-index">${String(index + 1).padStart(2, '0')}</span>
        <span class="stepper-label">${esc(label)}</span>
      </button>
    </li>`;
  }).join('')}</ol>`;
}

function contactStep(a) {
  const p = a.profile;
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 1 · ACCOUNT &amp; CONTACT</span>
    <h2>Create your student profile.</h2>
    <p class="wizard-lede">These details stay in this browser tab for the demo. Nothing is sent to a server and nothing is saved after you close the tab.</p>
    <div class="form-grid">
      <label>Full name<input name="name" required value="${esc(p.name)}" data-field="profile.name" placeholder="e.g. Ada Demo Student" autocomplete="name"></label>
      <label>Email address<input name="email" type="email" required value="${esc(p.email)}" data-field="profile.email" placeholder="you@example.com" autocomplete="email"></label>
      <label>Phone number<input name="phone" type="tel" required value="${esc(p.phone)}" data-field="profile.phone" placeholder="0800 000 0000" autocomplete="tel"></label>
      <label>State<select name="state" data-field="profile.state">
        <option value="">Select state</option>
        ${STATES.map((s) => `<option ${p.state === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select></label>
      <label>Demo password<input name="password" type="password" minlength="8" required value="" data-field="profile.password" placeholder="At least 8 characters" autocomplete="new-password"></label>
    </div>
    <p class="demo-only-note"><b>Demo-only credential.</b> Use any 8+ characters, never a password you use elsewhere. It is kept in memory for this tab, never written to storage, and real sign-in with secure passkeys or email links is a backend feature.</p>
    <div class="exam-block">
      <span class="eyebrow">UTME CONTEXT · OPTIONAL</span>
      <div class="form-grid">
        <label>UTME year<select name="year" data-field="exam.year">${EXAM_YEARS.map((y) => `<option ${a.exam.year === y ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
        <label>UTME score<input name="score" inputmode="numeric" maxlength="3" value="${esc(a.exam.score)}" data-field="exam.score" placeholder="Optional, 0 - 400"></label>
        <label>JAMB registration number<input name="regNo" value="${esc(a.exam.regNo)}" data-field="exam.regNo" placeholder="Optional demo value"></label>
      </div>
      <p class="secrets-note"><b>Never enter your JAMB password here.</b> AOT does not ask for it and this form has no field for it. If a service later needs you to sign in to JAMB, you will do it yourself, and a production build would use a verified server-to-server flow or your own passkey, never a password typed into this page.</p>
    </div>
  </section>`;
}

function photoStep(a) {
  const p = a.photo;
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 2 · PROFILE IMAGE</span>
    <h2>Add a contact photo.</h2>
    <p class="wizard-lede">A clear passport-style photo helps an advisor recognise your file. In this demo the image is previewed from your device and is never uploaded.</p>
    <div class="photo-row">
      <div class="photo-preview">${p.url ? `<img src="${esc(p.url)}" alt="Selected profile preview">` : '<span>AOT</span>'}</div>
      <div class="photo-controls">
        <label class="file-label">Choose image<input class="hidden-file" type="file" accept="image/*" data-photo></label>
        ${p.name ? `<p class="photo-meta">${esc(p.name)} · preview only, not uploaded</p>` : ''}
        ${p.url ? '<button type="button" class="back-link" data-action="clear-photo">Remove image</button>' : ''}
        <p class="demo-only-note"><b>Nothing is stored.</b> The preview lives in this tab only and disappears when you close it. Upload and storage arrive with the backend phase.</p>
      </div>
    </div>
  </section>`;
}

function shortlistStep(a) {
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 3 · INSTITUTIONS &amp; COURSES</span>
    <h2>Where do you want to go?</h2>
    <p class="wizard-lede">Search the sample catalogue, add up to ${INSTITUTION_LIMIT} institutions and pick up to ${COURSE_LIMIT} courses for each. Requirements below are illustrative shapes only.</p>
    ${renderPicker(a.picker, { key: 'admission', showRequirements: true })}
  </section>`;
}

function servicesStep(a) {
  const totals = admissionTotals(a);
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 4 · SERVICES &amp; DEMO FEES</span>
    <h2>Choose the support you need.</h2>
    <p class="wizard-lede">Select any services. Fees are illustrative demo amounts and no real money is charged at any point in this flow.</p>
    <ul class="service-picker">${SERVICE_CATALOGUE.map((service) => {
      const checked = a.services.includes(service.id);
      return `<li class="service-choice ${checked ? 'checked' : ''}">
        <label>
          <input type="checkbox" data-service="${service.id}" ${checked ? 'checked' : ''}>
          <span class="custom-check">${checked ? '✓' : ''}</span>
          <span class="option-text"><b>${esc(service.name)}</b><small>${esc(service.note)}</small></span>
          <span class="service-fee">${money(service.fee)}</span>
        </label>
      </li>`;
    }).join('')}</ul>
    <div class="fee-summary">
      <div><span>Services selected</span><b>${money(totals.serviceTotal)}</b></div>
      <div><span>Processing · ${a.picker.institutions.length} institution${a.picker.institutions.length === 1 ? '' : 's'} × ${money(INSTITUTION_PROCESSING_FEE)}</span><b>${money(totals.processingTotal)}</b></div>
      <div class="fee-total"><span>Demo total</span><b>${money(totals.total)}</b></div>
      <p class="demo-label">Illustrative fee sheet. A real build reads these amounts from an admin-controlled price list on the server.</p>
    </div>
  </section>`;
}

function reviewStep(a) {
  const totals = admissionTotals(a);
  const ready = canCheckout(a);
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 5 · REVIEW &amp; DEMO CHECKOUT</span>
    <h2>Check everything, then pay.</h2>
    <p class="wizard-lede">This is a mock checkout. No card is charged, no payment provider is called and no card details are collected.</p>
    <div class="review-grid">
      <div class="review-block">
        <span class="eyebrow">STUDENT</span>
        <p><b>${esc(a.profile.name)}</b><br>${esc(a.profile.email)}<br>${esc(a.profile.phone)} · ${esc(a.profile.state)}<br>Profile photo: ${a.photo.name ? esc(a.photo.name) : 'not added'}<br>UTME: ${esc(a.exam.year)}${a.exam.score ? ` · ${esc(a.exam.score)}` : ''}${a.exam.regNo ? ` · reg ${esc(a.exam.regNo)}` : ''}</p>
      </div>
      <div class="review-block">
        <span class="eyebrow">SHORTLIST</span>
        ${a.picker.institutions.map((entry) => `<p class="review-item"><b>${esc(entry.name)}</b><small>${esc(institutionTypeLabel(entry.type))} · ${entry.courses.map((c) => esc(c)).join(', ')}</small></p>`).join('')}
      </div>
      <div class="review-block wide">
        <span class="eyebrow">SERVICES &amp; TOTAL</span>
        <ul class="review-services">${totals.services.map((s) => `<li><span>${esc(s.name)}</span><b>${money(s.fee)}</b></li>`).join('')}</ul>
        <div class="fee-summary">
          <div><span>Services</span><b>${money(totals.serviceTotal)}</b></div>
          <div><span>Processing</span><b>${money(totals.processingTotal)}</b></div>
          <div class="fee-total"><span>Payable (demo)</span><b>${money(totals.total)}</b></div>
        </div>
      </div>
    </div>
    <div class="checkout-block">
      <span class="eyebrow">PAYMENT METHOD · DEMO</span>
      <label>Method<select data-field="payment.method" name="method">
        <option ${a.payment.method === 'Demo card' ? 'selected' : ''}>Demo card</option>
        <option ${a.payment.method === 'Demo bank transfer' ? 'selected' : ''}>Demo bank transfer</option>
      </select></label>
      <div class="demo-card"><span>DEMO CARD</span><b>•••• •••• •••• 4242</b><small>Illustrative card. No card form is submitted anywhere.</small></div>
      ${!ready ? `<p class="gate-note">${esc(stepGate(a, 0).message || '')} ${a.services.length ? '' : 'Select at least one service first.'}</p>` : ''}
      <button type="button" class="button button-gold full" data-action="pay" ${ready ? '' : 'disabled'}>Pay ${money(totals.total)} (demo) →</button>
      <p class="demo-label">Pressing pay only creates a demo reference in this tab. Real payments need a backend, a provider and server-side verification.</p>
    </div>
  </section>`;
}

function confirmationStep(a) {
  return `<section class="wizard-step">
    <span class="eyebrow">APPLICATION SUBMITTED · DEMO</span>
    <h2>You're in the queue, ${esc(a.profile.name.split(' ')[0] || 'student')}.</h2>
    <p class="wizard-lede">A demo payment reference was created in this tab. No real payment was taken and no institution was contacted.</p>
    <div class="receipt">
      <div><small>REFERENCE</small><b>${esc(a.payment.reference)}</b></div>
      <div><small>METHOD</small><b>${esc(a.payment.method)}</b></div>
      <div><small>AMOUNT</small><b>${money(a.payment.total)}</b></div>
      <div><small>DATE</small><b>${esc(a.payment.at)}</b></div>
    </div>
    <div class="wizard-actions">
      <button type="button" class="button button-gold" data-page="student">Open student dashboard →</button>
    </div>
  </section>`;
}

export function admissionView(state) {
  const a = state.admission;
  if (a.submitted) {
    return `<main class="portal-page">
      <div class="portal-header">
        <button class="back-link" data-page="home">← AOT home</button>
        <span class="demo-pill">DEMO MODE</span>
      </div>
      <div class="portal-welcome">
        <span class="eyebrow">ADMISSION PROCESSING · DEMO</span>
        <h1>Application submitted.</h1>
        <p>Frontend-only preview of the AOT admission flow.</p>
      </div>
      ${confirmationStep(a)}
    </main>`;
  }

  const step = Number(a.step) || 0;
  const body = [contactStep, photoStep, shortlistStep, servicesStep, reviewStep][step](a);
  const isLast = step === WIZARD_STEPS.length - 1;
  return `<main class="portal-page">
    <div class="portal-header">
      <button class="back-link" data-page="home">← AOT home</button>
      <button class="back-link" data-page="student">Student dashboard</button>
    </div>
    <div class="portal-welcome">
      <span class="eyebrow">ADMISSION PROCESSING · DEMO</span>
      <h1>Start your application.</h1>
      <p>Five short steps: your details, a photo, your schools and courses, the support you want, then a mock checkout.</p>
    </div>
    ${stepper(step)}
    ${body}
    <div class="wizard-actions">
      <button type="button" class="button button-outline" data-action="wizard-back" ${step === 0 ? 'disabled' : ''}>← Back</button>
      ${isLast ? '' : `<button type="button" class="button button-gold" data-action="wizard-next">Save and continue →</button>`}
    </div>
    <p class="demo-label">Frontend demo. Nothing on these steps is stored on a server, and no JAMB password is ever requested.</p>
  </main>`;
}
