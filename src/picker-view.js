/* Shared institution + course picker.
   Used by the admission wizard (step 3) and the research consultation shortlist.
   Everything it renders comes from the fictional sample catalogue in data.js. */

import {
  INSTITUTION_TYPES,
  INSTITUTION_LIMIT,
  COURSE_LIMIT,
  institutionTypeLabel,
  searchInstitutions,
  searchCourses,
  illustrativeRequirements,
} from './data.js';

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function tabButton(type, picker, key) {
  return `<button type="button" class="picker-tab ${picker.type === type.id ? 'active' : ''}" data-picker-type="${type.id}" data-picker-key="${key}">${esc(type.label)}</button>`;
}

function resultRow(row, picker, key) {
  const taken = picker.institutions.some((i) => i.name === row.name);
  const full = picker.institutions.length >= INSTITUTION_LIMIT;
  return `<li class="picker-result">
    <div><b>${esc(row.name)}</b><small>${esc(institutionTypeLabel(row.type))} · ${esc(row.location)}</small></div>
    <button type="button" class="picker-add" data-add-institution="${esc(row.name)}" data-add-type="${esc(row.type)}" data-picker-key="${key}" ${taken || full ? 'disabled' : ''}>${taken ? 'Added' : 'Add'}</button>
  </li>`;
}

function courseChip(entry, index, course, key) {
  return `<li class="course-chip"><span>${esc(course)}</span><button type="button" aria-label="Remove ${esc(course)}" data-remove-course="${esc(course)}" data-entry-index="${index}" data-picker-key="${key}">×</button></li>`;
}

function courseOptions(entry, index, key) {
  const matches = searchCourses(entry.type, entry.courseQuery).filter((c) => !entry.courses.includes(c));
  const shown = matches.slice(0, 8);
  if (!shown.length) {
    return `<p class="picker-empty">${entry.courses.length >= COURSE_LIMIT ? `Course limit reached (${COURSE_LIMIT}).` : 'No course matches that search in the sample catalogue.'}</p>`;
  }
  return `<ul class="course-options">${shown.map((c) => `<li><button type="button" class="course-option" data-add-course="${esc(c)}" data-entry-index="${index}" data-picker-key="${key}" ${entry.courses.length >= COURSE_LIMIT ? 'disabled' : ''}>+ ${esc(c)}</button></li>`).join('')}</ul>`;
}

function requirementBlock(entry) {
  if (!entry.courses.length) return '';
  return `<div class="requirement-block">
    <span class="eyebrow">ILLUSTRATIVE REQUIREMENTS · ${esc(entry.name.toUpperCase())}</span>
    ${entry.courses.map((course) => `<div class="requirement-course">
      <b>${esc(course)}</b>
      <ul>${illustrativeRequirements(course, entry.type).map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
    </div>`).join('')}
    <p class="demo-label">Illustrative shapes of typical requirements, not verified per-school facts. Confirm every requirement on the institution's own page.</p>
  </div>`;
}

export function renderPicker(picker, { key = 'admission', showRequirements = false } = {}) {
  const results = searchInstitutions(picker.type, picker.query);
  const courseTotal = picker.institutions.reduce((sum, entry) => sum + entry.courses.length, 0);
  const full = picker.institutions.length >= INSTITUTION_LIMIT;

  return `<section class="picker" data-picker="${key}">
    <div class="picker-head">
      <div>
        <span class="eyebrow">SEARCHABLE SAMPLE CATALOGUE</span>
        <h2>Institutions and courses</h2>
      </div>
      <div class="picker-counts">
        <div><small>INSTITUTIONS</small><b>${picker.institutions.length} / ${INSTITUTION_LIMIT}</b></div>
        <div><small>COURSES</small><b>${courseTotal}</b></div>
      </div>
    </div>
    <div class="picker-tabs" role="tablist">${INSTITUTION_TYPES.map((t) => tabButton(t, picker, key)).join('')}</div>
    <label class="picker-search">
      <span>Search ${esc(institutionTypeLabel(picker.type).toLowerCase())}s by name or state</span>
      <input type="search" value="${esc(picker.query)}" placeholder="e.g. Lagos, polytechnic, health" data-picker-search="${key}" data-focus="picker-search-${key}" autocomplete="off">
    </label>
    <ul class="picker-results">${results.length ? results.map((row) => resultRow(row, picker, key)).join('') : '<li class="picker-empty">No sample institution matches that search.</li>'}</ul>
    <p class="demo-label">Fictional sample institutions. Pick up to ${INSTITUTION_LIMIT} institutions and ${COURSE_LIMIT} courses for each.</p>

    ${picker.institutions.length ? `<div class="selected-institutions">${picker.institutions.map((entry, index) => `
      <article class="selected-card">
        <header>
          <div><b>${esc(entry.name)}</b><small>${esc(institutionTypeLabel(entry.type))}${entry.location ? ` · ${esc(entry.location)}` : ''}</small></div>
          <button type="button" class="picker-remove" data-remove-institution="${index}" data-picker-key="${key}">Remove</button>
        </header>
        <div class="selected-courses">
          ${entry.courses.length ? `<ul class="course-chips">${entry.courses.map((course) => courseChip(entry, index, course, key)).join('')}</ul>` : '<p class="picker-empty">No course chosen yet.</p>'}
          <label class="course-search">
            <span>Search courses for this institution (${entry.courses.length}/${COURSE_LIMIT})</span>
            <input type="search" value="${esc(entry.courseQuery)}" placeholder="e.g. computer, education, law" data-course-search="${key}:${index}" data-focus="course-search-${key}-${index}" autocomplete="off">
          </label>
          ${courseOptions(entry, index, key)}
        </div>
        ${showRequirements ? requirementBlock(entry) : ''}
      </article>`).join('')}</div>` : '<p class="picker-hint">Search above and add an institution to start a shortlist.</p>'}
    ${full ? `<p class="picker-limit">You have reached the ${INSTITUTION_LIMIT} institution limit. Remove one to add another.</p>` : ''}
  </section>`;
}
