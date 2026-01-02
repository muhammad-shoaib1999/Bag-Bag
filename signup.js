(function () {
	'use strict';

	// Small helper: select within scope
	function qs(sel, root) { return (root || document).querySelector(sel); }
	function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

	// Validation helpers (kept local — reuse shared utilities if available)
	function isEmail(val) {
		// Simple, production-appropriate regex for emails
		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
	}
	function isStrongPassword(val) {
		// At least 8 chars, one uppercase, one lowercase, and one digit
		return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(val);
	}
	function isNumeric(val) {
		return /^[0-9]+$/.test(val);
	}

	// Added: SHA-256 helper to store a non-plain-text password.
	// WHY: Login page expects stored credentials to compare against; hashing keeps passwords out of plainStorage.
	async function sha256hex(str) {
		if (!window.crypto || !crypto.subtle) {
			// Fallback (not secure) — keep behavior consistent but note security caveat.
			return btoa(str);
		}
		const enc = new TextEncoder();
		const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
		return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
	}

	document.addEventListener('DOMContentLoaded', function () {
		var form = qs('#signup-form');
		if (!form) return;

		var fields = {
			fullname: qs('#signup-fullname', form),
			email: qs('#signup-email', form),
			mobile: qs('#signup-mobile', form),
			password: qs('#signup-password', form),
			confirm: qs('#signup-confirm-password', form),
			terms: qs('#signup-terms', form)
		};

		// Toggle password visibility for buttons with data-target
		qsa('.signup-password-toggle').forEach(function (btn) {
			btn.addEventListener('click', function () {
				var targetId = btn.getAttribute('data-target');
				var input = document.getElementById(targetId);
				if (!input) return;
				var isPassword = input.type === 'password';
				input.type = isPassword ? 'text' : 'password';
				btn.setAttribute('aria-pressed', String(isPassword));
				btn.textContent = isPassword ? 'Hide' : 'Show';
				// Keep focus on input for keyboard users
				input.focus();
			});
		});

		function showError(el, message) {
			var id = el.id + '-error';
			var err = document.getElementById(id);
			if (err) err.textContent = message || '';
			el.setAttribute('aria-invalid', !!message);
		}
		function clearError(el) { showError(el, ''); }

		// Inline validation on blur for better UX
		Object.keys(fields).forEach(function (k) {
			var el = fields[k];
			if (!el) return;
			el.addEventListener('blur', function () {
				validateField(k);
			});
		});

		function validateField(name) {
			var v = (fields[name] && fields[name].value || '').trim();
			switch (name) {
				case 'fullname':
					if (!v) { showError(fields.fullname, 'Full name is required.'); return false; }
					clearError(fields.fullname); return true;
				case 'email':
					if (!v) { showError(fields.email, 'Email is required.'); return false; }
					if (!isEmail(v)) { showError(fields.email, 'Enter a valid email address.'); return false; }
					clearError(fields.email); return true;
				case 'mobile':
					if (!v) { showError(fields.mobile, 'Mobile number is required.'); return false; }
					// allow country codes or spaces? For simplicity require digits only (inputmode numeric)
					var clean = v.replace(/\s+/g, '');
					if (!isNumeric(clean) || clean.length < 7 || clean.length > 15) {
						showError(fields.mobile, 'Enter a valid mobile number (7–15 digits).');
						return false;
					}
					clearError(fields.mobile); return true;
				case 'password':
					if (!v) { showError(fields.password, 'Password is required.'); return false; }
					if (!isStrongPassword(v)) { showError(fields.password, 'Password must be 8+ chars and include uppercase, lowercase, and a number.'); return false; }
					clearError(fields.password); return true;
				case 'confirm':
					if (!v) { showError(fields.confirm, 'Please confirm your password.'); return false; }
					if (v !== (fields.password && fields.password.value)) { showError(fields.confirm, 'Passwords do not match.'); return false; }
					clearError(fields.confirm); return true;
				case 'terms':
					if (!fields.terms.checked) { showError(fields.terms, 'You must accept the terms to continue.'); return false; }
					clearError(fields.terms); return true;
				default:
					return true;
			}
		}

		// Modified submit handler to store user in localStorage (with hashed password).
		// WHY: Login page authenticates against stored users; we need to persist signup data.
		form.addEventListener('submit', async function (ev) {
			ev.preventDefault();
			var allValid = true;
			Object.keys(fields).forEach(function (k) {
				var ok = validateField(k);
				if (!ok) allValid = false;
			});

			if (!allValid) {
				// focus first invalid field for accessibility
				var firstInvalid = form.querySelector('[aria-invalid="true"], .signup-error:not(:empty)');
				if (firstInvalid) {
					// If error is on a checkbox (terms) focus the checkbox; else focus input
					var target = firstInvalid.closest('.signup-form__row') && firstInvalid.closest('.signup-form__row').querySelector('input,button,a');
					(target || firstInvalid).focus();
				}
				return;
			}

			// Prepare user record and persist
			try {
				var email = fields.email.value.trim().toLowerCase();
				var fullname = fields.fullname.value.trim();
				var mobile = fields.mobile.value.trim();
				var pwd = fields.password.value;

				// Hash password before storing
				var pwdHash = await sha256hex(pwd);

				// Retrieve existing users from localStorage
				var existing = [];
				try { existing = JSON.parse(localStorage.getItem('bagbag_users') || '[]'); } catch (e) { existing = []; }

				// Avoid duplicate account for same email
				var duplicate = existing.find(u => u.email === email);
				if (duplicate) {
					showError(fields.email, 'An account with this email already exists. Please sign in or reset your password.');
					fields.email.focus();
					return;
				}

				var user = {
					email: email,
					fullname: fullname,
					mobile: mobile,
					passwordHash: pwdHash,
					createdAt: new Date().toISOString()
				};
				existing.push(user);
				localStorage.setItem('bagbag_users', JSON.stringify(existing));
			} catch (err) {
				// If storage/hash fails, show a generic error
				alert('Unable to complete registration at this time. Please try again later.');
				return;
			}

			// Show success UI and reset form (existing behavior preserved)
			form.reset();
			// Hide form and reveal success area
			form.style.display = 'none';
			var success = document.getElementById('signup-success');
			if (success) { success.hidden = false; success.scrollIntoView({ behavior: 'smooth' }); }
		});
	});
})();
