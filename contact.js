/**
 * contact.js
 * - Handles client-side validation and UI feedback for contact form.
 * - No backend call; submission is simulated. Prevents form default submit.
 * - Wrapped in DOMContentLoaded to avoid global variables.
 */

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const statusEl = document.getElementById('contact-form-status');

  // small helpers
  function isEmailValid(email) {
    // Basic RFC-5322-ish regex for frontend validation (not exhaustive).
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
  }

  function showError(fieldId, message) {
    const err = document.getElementById('error-' + fieldId);
    if (err) err.textContent = message;
  }

  function clearErrors() {
    ['name','email','phone','message'].forEach(id => {
      const err = document.getElementById('error-' + id);
      if (err) err.textContent = '';
    });
    statusEl.textContent = '';
  }

  // Validate form fields; returns boolean
  function validateForm(data) {
    clearErrors();
    let valid = true;

    if (!data.get('name') || data.get('name').trim().length < 2) {
      showError('name', 'Please enter your full name.');
      valid = false;
    }

    const email = data.get('email') || '';
    if (!email || !isEmailValid(email)) {
      showError('email', 'Please enter a valid email address.');
      valid = false;
    }

    // phone optional: simple digit check if provided
    const phone = data.get('phone') || '';
    if (phone && !/^[\d+\-\s()]{6,20}$/.test(phone.trim())) {
      showError('phone', 'Please enter a valid phone number or leave empty.');
      valid = false;
    }

    const message = data.get('message') || '';
    if (!message || message.trim().length < 10) {
      showError('message', 'Please provide a message (at least 10 characters).');
      valid = false;
    }

    return valid;
  }

  // Simulate submission: prevent default, validate and show success
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const formData = new FormData(form);

    if (!validateForm(formData)) {
      statusEl.textContent = 'Please correct the errors above and try again.';
      statusEl.style.color = '#b91c1c';
      statusEl.setAttribute('role','alert');
      return;
    }

    // Simulate sending: disable submit and display progress
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }
    statusEl.textContent = 'Sending message...';
    statusEl.style.color = '#0b3d91';

    // Simulate network delay, then show success and reset form
    setTimeout(() => {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      }
      form.reset();
      clearErrors();
      statusEl.textContent = 'Thank you — your message has been received. We will contact you within 24 hours.';
      statusEl.style.color = '#0b3d91';
      statusEl.setAttribute('role','status');
    }, 900); // short delay for UX feedback
  });

  // Optional: simple client-side live validation on blur for better UX
  form.addEventListener('blur', function (e) {
    const tgt = e.target;
    if (!tgt || !tgt.name) return;
    const temp = new FormData(form);
    validateForm(temp);
  }, true);
});
