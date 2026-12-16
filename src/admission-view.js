/* Frontend-only admission processing wizard.
   Five demo steps: account/contact, profile image, institutions+courses, services+fees,
   review and mock checkout. No server call, no payment provider, no JAMB credentials. */

import {
  WIZARD_STEPS,
  contactIsComplete,
  shortlistIsComplete,
  admissionTotals,
} from './store.js';
import {
  SERVICE_CATALOGUE,
  INSTITUTION_LIMIT,
  COURSE_LIMIT,
  INSTITUTION_PROCESSING_FEE,
  money,
} from './data.js';
import { renderPicker, esc } from './picker-view.js';

function stepper(admission) {
  return `<ol class="stepper">${WIZARD_STEPS.map((label, index) => {
    const status = index < admission.step ? 'done' : index === admission.step ? 'current' : '';
    const reachable = index <= admission.step;
    return `<li class="stepper-item ${status}"><button type="button" data-wizard-step="${index}" ${reachable ? '' : 'disabled'}>
      <span class="stepper-index">0${index + 1}</span>
      <span class="stepper-label">${esc(label)}</span>
    </button></li>`;
  }).join('')}</ol>`;
}

function actions(admission) {
  const back = admission.step > 0
    ? `<button type="button" class="button button-ghost small" data-action="wizard-back">← Back</button>`
    : '<span></span>';
  if (admission.step === WIZARD_STEPS.length - 1) return `<div class="wizard-actions">${back}</div>`;
  return `<div class="wizard-actions">${back}<button type="button" class="button button-primary small" data-action="wizard-next">Save and continue →</button></div>`;
}

function contactStep(admission) {
  const p = admission.profile;
  const ok = contactIsComplete(p);
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 01 · ACCOUNT AND CONTACT</span>
    <h2>Create your student account</h2>
    <p class="wizard-lede">This demo keeps everything in the browser tab. There is no account record, no email code and no server session yet.</p>
    <div class="form-grid">
      <label>Full name<input value="${esc(p.name)}" data-field="profile.name" data-focus="profile.name" placeholder="Ada Demo Student" autocomplete="off"></label>
      <label>Email address<input type="email" value="${esc(p.email)}" data-field="profile.email" data-focus="profile.email" placeholder="demo.student@aot.test" autocomplete="off"></label>
      <label>Phone number<input value="${esc(p.phone)}" data-field="profile.phone" data-focus="profile.phone" placeholder="0800 000 0000" inputmode="tel" autocomplete="off"></label>
      <label>State<input value="${esc(p.state)}" data-field="profile.state" data-focus="profile.state" placeholder="Lagos" autocomplete="off"></label>
      <label>Demo password (8+ characters)<input type="password" value="${esc(p.password)}" data-field="profile.password" data-focus="profile.password" placeholder="Choose a demo password" autocomplete="new-password"></label>
    </div>
    <div class="exam-block">
      <span class="eyebrow">EXAM DETAILS · OPTIONAL IN THE DEMO</span>
      <p class="wizard-lede" style="margin:8px 0 0">Type your own UTME year, score and registration number. AOT never asks for your JAMB password or JAMB profile login.</p>
      <div class="form-grid">
        <label>UTME year<input value="${esc(admission.exam.year)}" data-field="exam.year" data-focus="exam.year" placeholder="2026" inputmode="numeric"></label>
        <label>UTME score (optional)<input value="${esc(admission.exam.score)}" data-field="exam.score" data-focus="exam.score" placeholder="e.g. 245" inputmode="numeric"></label>
        <label>UTME registration number (optional)<input value="${esc(admission.exam.regNo)}" data-field="exam.regNo" data-focus="exam.regNo" placeholder="e.g. 202612345678AB" autocomplete="off"></label>
      </div>
    </div>
    <div class="secrets-note"><b>We never ask for your JAMB password</b>Never type a real JAMB profile password into this demo, and never send it to an advisor. JAMB verification will use a one-time code or token handled by a secure backend, so the password never leaves the student.</div>
    <p class="demo-only-note"><b>Demo-only password field</b>Whatever you type here stays in this tab, is never shown again after you leave the step and is cleared when you close the page. Real sign-in will be built with hashed passwords and passkeys (WebAuthn) once the backend exists.</p>
    ${ok ? '' : '<p class="gate-note">Add your name, a valid email, phone, state and a demo password of at least 8 characters to continue.</p>'}
  </section>`;
}

function photoStep(admission) {
  const photo = admission.photo;
  const initials = (admission.profile.name || 'AOT').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 02 · PROFILE IMAGE</span>
    <h2>Add a profile picture</h2>
    <p class="wizard-lede">The image is read locally in this tab and shown back as a preview. It is never uploaded, saved or sent anywhere. Skip it if you like.</p>
    <div class="photo-row">
      <div class="photo-preview">${photo.url ? `<img src="${esc(photo.url)}" alt="Profile image preview">` : `<span>${esc(initials)}</span>`}</div>
      <div class="photo-controls">
        <label class="file-label" for="photo-input">Choose image</label>
        <input id="photo-input" class="hidden-file" type="file" accept="image/*" data-photo>
        <p class="photo-meta">${photo.name ? `${esc(photo.name)} · previewed in this tab only` : 'PNG or JPG, under 3 MB. Nothing is uploaded.'}</p>
        ${photo.url ? '<button type="button" class="back-link" data-action="clear-photo">Remove image</button>' : ''}
      </div>
    </div>
    <div class="demo-only-note"><b>No storage</b>Closing this tab clears the preview. A real build would upload to private storage with signed links and a retention policy, after the backend is in place.</div>
  </section>`;
}

function pickerStep(admission) {
  const picker = admission.picker;
  const complete = shortlistIsComplete(picker);
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 03 · INSTITUTIONS AND COURSES</span>
    <h2>Choose where you are applying</h2>
    <p class="wizard-lede">Sample catalogue only: choose up to ${INSTITUTION_LIMIT} institutions and up to ${COURSE_LIMIT} courses for each. Requirements below are illustrative, so confirm them on the school's own page.</p>
    ${renderPicker(picker, { key: 'admission', showRequirements: true })}
    ${complete ? '' : `<p class="gate-note">Each institution on your list needs at least one course before you continue.</p>`}
  </section>`;
}

function servicesStep(admission) {
  const totals = admissionTotals(admission);
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 04 · SERVICES AND FEES</span>
    <h2>Pick the support you want</h2>
    <p class="wizard-lede">Demo fees only. Nothing is charged and no payment provider is called.</p>
    <ul class="service-picker">${SERVICE_CATALOGUE.map((service) => {
      const checked = admission.services.includes(service.id);
      return `<li class="service-choice ${checked ? 'checked' : ''}">
        <label><input type="checkbox" data-service="${esc(service.id)}" ${checked ? 'checked' : ''}>
          <span class="custom-check">${checked ? '✓' : ''}</span>
          <span class="option-text"><b>${esc(service.name)}</b><small>${esc(service.note)}</small></span>
          <span class="service-fee">${money(service.fee)}</span>
        </label>
      </li>`;
    }).join('')}</ul>
    <div class="fee-summary">
      <div><span>Selected services</span><b>${money(totals.serviceTotal)}</b></div>
      <div><span>Institution processing (${admission.picker.institutions.length} × ${money(INSTITUTION_PROCESSING_FEE)})</span><b>${money(totals.processingTotal)}</b></div>
      <div class="fee-total"><span>Demo total</span><b>${money(totals.total)}</b></div>
      <p class="demo-label">Illustrative demo fees. Real pricing is confirmed by an advisor before any payment.</p>
    </div>
    ${admission.services.length ? '' : '<p class="gate-note">Select at least one service to continue to checkout.</p>'}
  </section>`;
}

function reviewStep(admission) {
  const totals = admissionTotals(admission);
  const p = admission.profile;
  return `<section class="wizard-step">
    <span class="eyebrow">STEP 05 · REVIEW AND DEMO CHECKOUT</span>
    <h2>Check everything, then run the demo checkout</h2>
    <p class="wizard-lede">This is a mock checkout. No card is charged, no money moves and no reference number is real.</p>
    <div class="review-grid">
      <div class="review-block">
        <span class="eyebrow">APPLICANT</span>
        <div class="review-item"><b>${esc(p.name || 'Not provided')}</b><small>${esc(p.email || 'No email')} · ${esc(p.phone || 'No phone')} · ${esc(p.state || 'No state')}</small></div>
        <div class="review-item"><b>Profile image</b><small>${admission.photo.name ? esc(admission.photo.name) + ' (preview only, not uploaded)' : 'Skipped'}</small></div>
        <div class="review-item"><b>UTME</b><small>${esc(admission.exam.year || 'Not provided')} · score ${esc(admission.exam.score || 'not provided')} · reg ${esc(admission.exam.regNo || 'not provided')}</small></div>
      </div>
      <div class="review-block">
        <span class="eyebrow">INSTITUTIONS</span>
        ${admission.picker.institutions.map((entry) => `<div class="review-item"><b>${esc(entry.name)}</b><small>${entry.courses.map(esc).join(', ')}</small></div>`).join('')}
      </div>
      <div class="review-block wide">
        <span class="eyebrow">SERVICES AND DEMO FEES</span>
        <ul class="review-services">${totals.services.map((s) => `<li><span>${esc(s.name)}</span><b>${money(s.fee)}</b></li>`).join('')}
          <li><span>Institution processing (${admission.picker.institutions.length} × ${money(INSTITUTION_PROCESSING_FEE)})</span><b>${money(totals.processingTotal)}</b></li>
          <li><span>Demo total</span><b>${money(totals.total)}</b></li>
        </ul>
      </div>
    </div>
    <div class="checkout-block">
      <span class="eyebrow">MOCK CHECKOUT</span>
      <label>Demo payment method
        <select data-field="payment.method">
          <option value="Demo card" ${admission.payment.method === 'Demo card' ? 'selected' : ''}>Demo card</option>
          <option value="Demo transfer" ${admission.payment.method === 'Demo transfer' ? 'selected' : ''}>Demo bank transfer</option>
          <option value="Demo USSD" ${admission.payment.method === 'Demo USSD' ? 'selected' : ''}>Demo USSD</option>
        </select>
      </label>
      <div class="demo-card"><span>DEMO CARD</span><b>4242 4242 4242 4242</b><small>Fake test card. Never enter a real card number in this demo.</small></div>
      <button type="button" class="button button-gold small" data-action="pay">Pay ${money(totals.total)} (demo)</button>
      <p class="demo-label">Pressing this only produces a demo reference and opens your dashboard. No charge is made.</p>
    </div>
  </section>`;
}

export function admissionView(state) {
  const admission = state.admission;
  const bodies = [contactStep, photoStep, pickerStep, servicesStep, reviewStep];
  const body = (bodies[admission.step] || contactStep)(admission);
  return `<main class="portal-page">
    <div class="portal-header">
      <button class="back-link" data-page="home">← AOT home</button>
      <div class="portal-header-actions"><span class="demo-pill">DEMO MODE</span><button class="back-link" data-page="student">${state.signedIn ? 'My dashboard' : 'Skip to dashboard'}</button></div>
    </div>
    <div class="portal-welcome">
      <span class="eyebrow">ADMISSION PROCESSING · DEMO</span>
      <h1>Apply, step by step.</h1>
      <p>Five demo steps with a mock checkout. Nothing here is sent to a school and no real money moves.</p>
    </div>
    ${stepper(admission)}
    ${body}
    ${actions(admission)}
  </main>`;
}
