// form.js (module)
import { validateEmail, validatePhone, allowedFileType, formatBytes } from './utils.js';

const form = document.getElementById('jobForm');
const steps = Array.from(document.querySelectorAll('.form-step'));
const progress = document.getElementById('progress');
const currentStepLabel = document.getElementById('currentStep');
const totalStepsLabel = document.getElementById('totalSteps');
const review = document.getElementById('review');
const fileInput = document.getElementById('resume');
const fileInfo = document.getElementById('fileInfo');
const leadershipWrapper = document.getElementById('leadershipWrapper');

let stepIndex = 0;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
totalStepsLabel.textContent = steps.length;

// Analytics
const analyticsStartedEl = document.getElementById('analytics-started');
const analyticsSubmittedEl = document.getElementById('analytics-submitted');
const analytics = {
  started: Number(localStorage.getItem('analytics.started') || 0),
  submitted: Number(localStorage.getItem('analytics.submitted') || 0)
};
analyticsStartedEl.textContent = analytics.started;
analyticsSubmittedEl.textContent = analytics.submitted;

// Restore state if present
const saved = JSON.parse(localStorage.getItem('jobForm') || '{}');
if (Object.keys(saved).length) {
  // restore inputs
  for (const [key, value] of Object.entries(saved)) {
    const el = form.elements[key];
    if (!el) continue;
    if (el.type === 'file') continue;
    el.value = value;
  }
  // restore step index
  const savedIndex = Number(localStorage.getItem('jobForm.stepIndex') || 0);
  stepIndex = Math.min(Math.max(savedIndex, 0), steps.length - 1);
} else {
  // increment analytics.started the first time they load the form (only once per saved session)
  if (!localStorage.getItem('analytics.sessionStarted')) {
    analytics.started++;
    analyticsStartedEl.textContent = analytics.started;
    localStorage.setItem('analytics.started', String(analytics.started));
    localStorage.setItem('analytics.sessionStarted', 'true');
  }
}

// Show step function
function showStep(index) {
  steps.forEach((s, i) => {
    const hidden = i !== index;
    s.classList.toggle('active', !hidden);
    s.setAttribute('aria-hidden', String(hidden));
  });

  const progressPct = Math.round(((index + 1) / steps.length) * 100);
  progress.style.width = `${progressPct}%`;
  progress.setAttribute('aria-valuenow', String(progressPct));
  currentStepLabel.textContent = index + 1;

  // Focus first input in the step for accessibility
  const firstInput = steps[index].querySelector('input, textarea, button');
  if (firstInput) firstInput.focus();

  // Persist current step
  localStorage.setItem('jobForm.stepIndex', String(index));

  // handle conditional field visibility
  handleConditionalFields();
}

// Conditional logic: show leadership if experience > 5
function handleConditionalFields() {
  const expEl = document.getElementById('experience');
  const years = Number(expEl?.value || 0);
  if (years > 5) {
    leadershipWrapper.classList.remove('hidden');
  } else {
    leadershipWrapper.classList.add('hidden');
  }
}

// Save form fields to localStorage
function saveForm() {
  const data = {};
  Array.from(form.elements).forEach(el => {
    if (!el.name) return;
    if (el.type === 'file') return; // skip file (we'll store metadata only)
    data[el.name] = el.value;
  });

  // store metadata about uploaded file (if any)
  const file = fileInput.files[0];
  if (file) {
    data.resumeName = file.name;
    data.resumeSize = file.size;
  }
  localStorage.setItem('jobForm', JSON.stringify(data));
}

// Basic validation before moving to next step
function validateStep(index) {
  const step = steps[index];
  const requiredEls = Array.from(step.querySelectorAll('[required]'));
  let ok = true;
  clearStepErrors(step);

  for (const el of requiredEls) {
    if (el.type === 'file') {
      // file validation on step 3
      if (el.files.length === 0) {
        showError(el, 'Please upload your resume.');
        ok = false;
        continue;
      }
      const file = el.files[0];
      if (!allowedFileType(file.name)) {
        showError(el, 'File type not allowed. Use PDF/DOC/DOCX.');
        ok = false;
      }
      if (file.size > MAX_FILE_SIZE) {
        showError(el, `File too large: ${formatBytes(file.size)} (max 5MB)`);
        ok = false;
      }
    } else {
      if (!el.value || el.value.trim() === '') {
        showError(el, 'This field is required.');
        ok = false;
        continue;
      }

      // specific checks
      if (el.name === 'email' && !validateEmail(el.value)) {
        showError(el, 'Please enter a valid email.');
        ok = false;
      }
      if (el.name === 'phone' && !validatePhone(el.value)) {
        showError(el, 'Please enter a valid phone number.');
        ok = false;
      }
      if (el.name === 'experience') {
        const val = Number(el.value);
        if (Number.isNaN(val) || val < 0) {
          showError(el, 'Please enter a valid number.');
          ok = false;
        }
      }
      if (el.name === 'skills' && el.value.trim().length === 0) {
        showError(el, 'Please add at least one skill.');
        ok = false;
      }
    }
  }

  return ok;
}

// show error below input
function showError(el, message) {
  el.classList.add('invalid');
  let msg = el.parentNode.querySelector('.error');
  if (!msg) {
    msg = document.createElement('div');
    msg.className = 'error';
    el.parentNode.insertBefore(msg, el.nextSibling);
  }
  msg.textContent = message;
}

// clear errors in a step
function clearStepErrors(step) {
  step.querySelectorAll('.error').forEach(n => n.remove());
  step.querySelectorAll('.invalid').forEach(n => n.classList.remove('invalid'));
}

// Populate review step
function populateReview() {
  const data = JSON.parse(localStorage.getItem('jobForm') || '{}');
  const file = fileInput.files[0];
  const resumeText = file ? `${file.name} (${formatBytes(file.size)})` : (data.resumeName ? `${data.resumeName} (${formatBytes(data.resumeSize||0)})` : 'Not attached');

  const html = `
    <p><strong>Name:</strong> ${escapeHtml(data.name || '')}</p>
    <p><strong>Email:</strong> ${escapeHtml(data.email || '')}</p>
    <p><strong>Phone:</strong> ${escapeHtml(data.phone || '')}</p>
    <p><strong>Experience:</strong> ${escapeHtml(data.experience || '')} years</p>
    ${data.leadership ? `<p><strong>Leadership:</strong> ${escapeHtml(data.leadership)}</p>` : ''}
    <p><strong>Skills:</strong> ${escapeHtml(data.skills || '')}</p>
    <p><strong>Resume:</strong> ${escapeHtml(resumeText)}</p>
  `;
  review.innerHTML = html;
}

// HTML-escape (small helper)
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Events for next/prev
document.querySelectorAll('.next').forEach(btn => {
  btn.addEventListener('click', () => {
    // validate current step before moving forward
    if (!validateStep(stepIndex)) return;
    // Save form
    saveForm();
    stepIndex = Math.min(stepIndex + 1, steps.length - 1);
    if (stepIndex === steps.length - 1) populateReview();
    showStep(stepIndex);
  });
});

document.querySelectorAll('.prev').forEach(btn => {
  btn.addEventListener('click', () => {
    stepIndex = Math.max(stepIndex - 1, 0);
    showStep(stepIndex);
  });
});

// input listeners for autosave & conditional fields
form.addEventListener('input', (e) => {
  // autosave (debounced small)
  saveForm();
  // conditional fields update
  if (e.target && e.target.name === 'experience') handleConditionalFields();
});

// file input display info
fileInput.addEventListener('change', (e) => {
  const f = e.target.files[0];
  fileInfo.textContent = '';
  if (!f) return;
  if (!allowedFileType(f.name)) {
    fileInfo.textContent = 'Invalid file type. Allowed: PDF, DOC, DOCX.';
    fileInput.value = '';
    return;
  }
  if (f.size > MAX_FILE_SIZE) {
    fileInfo.textContent = `File too large: ${formatBytes(f.size)} (max 5MB)`;
    fileInput.value = '';
    return;
  }
  fileInfo.textContent = `Selected: ${f.name} (${formatBytes(f.size)})`;
  saveForm();
});

// submission
form.addEventListener('submit', (e) => {
  e.preventDefault();

  // validate last step too
  if (!validateStep(stepIndex)) return;

  // Final save (file metadata already saved)
  saveForm();

  // Simulate submission (in real app you'd post to server)
  // Here: clear saved form, increment analytics submitted, redirect to thankyou.
  localStorage.removeItem('jobForm');
  localStorage.removeItem('jobForm.stepIndex');
  localStorage.removeItem('analytics.sessionStarted');

  analytics.submitted++;
  localStorage.setItem('analytics.submitted', String(analytics.submitted));
  analyticsSubmittedEl.textContent = analytics.submitted;

  // Redirect to thank you page
  window.location.href = 'thankyou.html';
});

// initial show
showStep(stepIndex);

// Persist analytics on load
window.addEventListener('beforeunload', () => {
  localStorage.setItem('analytics.started', String(analytics.started));
  localStorage.setItem('analytics.submitted', String(analytics.submitted));
});
