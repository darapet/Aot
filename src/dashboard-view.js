/* Student dashboard and research consultation views (frontend demo only). */

import { money, institutionTypeLabel, serviceById } from './data.js';
import { progressFor, admissionTotals, totalSelectedCourses, shortlistIsComplete } from './store.js';
import { renderPicker, esc } from './picker-view.js';

function initials(name) {
  return String(name || 'AOT').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
}

export function dashboardView(state) {
  const a = state.admission;
  const totals = admissionTotals(a);
  const progress = progressFor(a);
  const doneCount = progress.filter((p) => p.status === 'done').length;
  const researchCount = state.research.institutions.length;
  const researchCourses = totalSelectedCourses(state.research);
  const status = a.submitted ? 'Submitted' : (a.step > 0 || a.services.length || a.picker.institutions.length) ? 'In progress' : 'Not started';

  return `<main class="portal-page">
    <div class="portal-header">
      <button class="back-link" data-page="home">← AOT home</button>
      <div class="portal-header-actions">
        <span class="demo-pill">DEMO MODE</span>
        <button class="back-link" data-auth="login">Demo sign in</button>
        <button class="back-link" data-action="sign-out">${state.signedIn ? 'Sign out' : 'Reset demo'}</button>
      </div>
    </div>
    <div class="portal-welcome dashboard-welcome">
      <div class="dashboard-identity">
        <div class="avatar">${a.photo.url ? `<img src="${esc(a.photo.url)}" alt="${esc(a.profile.name)} profile photo">` : esc(initials(a.profile.name || state.user.name))}</div>
        <div>
          <span class="eyebrow">STUDENT PORTAL · DEMO VIEW</span>
          <h1>${esc(a.profile.name || state.user.name)}</h1>
          <p>${esc(a.profile.email || state.user.email)} · ${esc(a.profile.state || state.user.state)}</p>
        </div>
      </div>
    </div>

    <div class="portal-quick-actions">
      <button data-page="admission">${a.submitted ? 'Review your application' : 'Continue application'} <span>↗</span></button>
      <button data-page="research">Research consultation <span>↗</span></button>
      <button data-page="home">Explore AOT services <span>↗</span></button>
    </div>

    <div class="portal-summary">
      <div><small>APPLICATION STATUS</small><b>${esc(status)}</b><span>${a.submitted ? `Demo reference ${esc(a.payment.reference)}` : 'Finish the five steps to submit.'}</span></div>
      <div><small>PROGRESS</small><b>${doneCount} / ${progress.length} stages</b><span>Advisor-side updates are simulated in this demo.</span></div>
      <div><small>DEMO TOTAL</small><b>${money(a.payment.paid ? a.payment.total : totals.total)}</b><span>${a.payment.paid ? 'Paid in demo mode, no real charge.' : 'Not paid yet.'}</span></div>
    </div>

    <div class="portal-tracker">
      <div class="portal-tracker-head">
        <div><span class="eyebrow">YOUR CHECKLIST</span><h2>Admission progress</h2></div>
        <span class="demo-pill">DEMO DATA</span>
      </div>
      ${progress.map((step) => `<div class="portal-stage ${step.status}">
        <span class="portal-stage-index">${String(step.index + 1).padStart(2, '0')}</span>
        <div><b>${esc(step.title)}</b><small>${esc(step.detail)}</small></div>
        <span class="pending-pill ${step.status}">${step.status === 'done' ? 'Done' : step.status === 'active' ? 'In progress' : 'Not started'}</span>
      </div>`).join('')}
      <div class="portal-tracker-foot">
        ${a.submitted ? 'Demo only: status changes are simulated locally and are never saved.' : 'Submit your application to start tracking stages.'}
        <button class="back-link" data-action="advance-stage" ${a.submitted ? '' : 'disabled'}>Simulate next update (demo) →</button>
      </div>
    </div>

    <div class="dashboard-grid">
      <section class="dashboard-card">
        <div class="dashboard-card-head"><span class="eyebrow">SHORTLIST</span><span class="demo-pill">${a.picker.institutions.length} / 5</span></div>
        ${a.picker.institutions.length ? `<ul class="dash-list">${a.picker.institutions.map((entry) => `<li>
          <b>${esc(entry.name)}</b>
          <small>${esc(institutionTypeLabel(entry.type))}${entry.location ? ` · ${esc(entry.location)}` : ''}</small>
          <span class="dash-tags">${entry.courses.map((c) => `<em>${esc(c)}</em>`).join('') || '<em>No course yet</em>'}</span>
        </li>`).join('')}</ul>` : '<p class="picker-empty">No institutions added yet.</p>'}
        <button class="back-link" data-page="admission">Edit shortlist →</button>
      </section>

      <section class="dashboard-card">
        <div class="dashboard-card-head"><span class="eyebrow">SERVICES &amp; PAYMENT</span><span class="demo-pill">${a.payment.paid ? 'PAID (DEMO)' : 'UNPAID'}</span></div>
        ${a.services.length ? `<ul class="dash-list">${a.services.map((id) => {
          const service = serviceById(id);
          return service ? `<li class="dash-service"><b>${esc(service.name)}</b><small>${esc(service.note)}</small><span class="dash-fee">${money(service.fee)}</span></li>` : '';
        }).join('')}</ul>` : '<p class="picker-empty">No service selected yet.</p>'}
        <div class="fee-summary compact">
          <div><span>Processing</span><b>${money(totals.processingTotal)}</b></div>
          <div class="fee-total"><span>${a.payment.paid ? 'Paid (demo)' : 'Demo total'}</span><b>${money(a.payment.paid ? a.payment.total : totals.total)}</b></div>
        </div>
        ${a.payment.paid ? `<p class="receipt-line">Reference <b>${esc(a.payment.reference)}</b> · ${esc(a.payment.method)} · ${esc(a.payment.at)}</p>` : '<button class="back-link" data-page="admission">Go to checkout →</button>'}
      </section>

      <section class="dashboard-card">
        <div class="dashboard-card-head"><span class="eyebrow">RESEARCH CONSULTATION</span><span class="demo-pill">${researchCount} / 5</span></div>
        ${researchCount ? `<ul class="dash-list">${state.research.institutions.map((entry) => `<li><b>${esc(entry.name)}</b><small>${entry.courses.length} course${entry.courses.length === 1 ? '' : 's'} shortlisted</small></li>`).join('')}</ul><p class="receipt-line">${researchCourses} courses across ${researchCount} institutions.</p>` : '<p class="picker-empty">No research shortlist yet.</p>'}
        <button class="back-link" data-page="research">Open research consultation →</button>
      </section>
    </div>

    <div class="admin-security-note">
      <b>Demo data only</b>
      <p>This dashboard renders in-memory demo state. There is no account system, no database and no server, so everything clears when the tab closes. A production build needs a backend with verified sessions, server-side fee and payment records, and secure sign-in (passkeys or email links) before real student data is handled. AOT never asks for a JAMB password. Admin Face ID / face recognition is future scope and is not part of this build.</p>
    </div>
  </main>`;
}

export function researchView(state) {
  const picker = state.research;
  const courses = totalSelectedCourses(picker);
  const ready = shortlistIsComplete(picker);
  return `<main class="portal-page">
    <div class="portal-header">
      <button class="back-link" data-page="student">← Student dashboard</button>
      <button class="back-link" data-page="home">AOT home</button>
    </div>
    <div class="portal-welcome">
      <span class="eyebrow">RESEARCH CONSULTATION · DEMO</span>
      <h1>Research your options first.</h1>
      <p>Build a shortlist of up to 5 institutions with up to 10 courses each, then see the shape of the requirements AOT would check with you. Illustrative only, nothing is sent anywhere.</p>
    </div>
    <div class="portal-summary">
      <div><small>INSTITUTIONS</small><b>${picker.institutions.length} / 5</b></div>
      <div><small>COURSES</small><b>${courses}</b></div>
      <div><small>ADVISOR REVIEW</small><b>${state.researchRequested ? 'Requested (demo)' : 'Not requested'}</b></div>
    </div>
    ${renderPicker(picker, { key: 'research', showRequirements: true })}
    <div class="wizard-actions">
      <button type="button" class="button button-gold" data-action="request-research" ${ready ? '' : 'disabled'}>Request advisor review (demo) →</button>
    </div>
    <p class="demo-label">${ready ? 'Your shortlist is ready for a demo review request.' : 'Add at least one institution with at least one course to request a review.'}</p>
  </main>`;
}
