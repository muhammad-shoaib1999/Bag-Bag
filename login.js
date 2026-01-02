(function () {
	'use strict';

	function qs(sel, root) { return (root || document).querySelector(sel); }

	// SHA-256 helper (same algorithm used by signup.js) to compare password hashes.
	async function sha256hex(str) {
		if (!window.crypto || !crypto.subtle) return btoa(str);
		const enc = new TextEncoder();
		const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
		return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
	}

	function isEmail(val) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val); }

	document.addEventListener('DOMContentLoaded', function () {
		var form = qs('#login-form');
		if (!form) return;

		var emailEl = qs('#login-email', form);
		var pwdEl = qs('#login-password', form);
		var rememberEl = qs('#login-remember', form);
		var emailErr = qs('#login-email-error');
		var pwdErr = qs('#login-password-error');

		// Show/Hide password toggle
		qs('.login-password-toggle').addEventListener('click', function () {
			var targetId = this.getAttribute('data-target');
			var input = document.getElementById(targetId);
			if (!input) return;
			var isPwd = input.type === 'password';
			input.type = isPwd ? 'text' : 'password';
			this.setAttribute('aria-pressed', String(isPwd));
			this.textContent = isPwd ? 'Hide' : 'Show';
			input.focus();
		});

		// Simple field validation
		function validate() {
			var ok = true;
			var email = (emailEl.value || '').trim().toLowerCase();
			var pwd = (pwdEl.value || '').trim();

			if (!email) { emailErr.textContent = 'Email is required.'; emailEl.setAttribute('aria-invalid', 'true'); ok = false; }
			else if (!isEmail(email)) { emailErr.textContent = 'Enter a valid email address.'; emailEl.setAttribute('aria-invalid', 'true'); ok = false; }
			else { emailErr.textContent = ''; emailEl.removeAttribute('aria-invalid'); }

			if (!pwd) { pwdErr.textContent = 'Password is required.'; pwdEl.setAttribute('aria-invalid', 'true'); ok = false; }
			else { pwdErr.textContent = ''; pwdEl.removeAttribute('aria-invalid'); }

			return ok;
		}

		// Helper: get query param 'next' to redirect after login (preserve cart redirection flows)
		function getNextParam() {
			try {
				var params = new URLSearchParams(window.location.search);
				return params.get('next');
			} catch (e) { return null; }
		}

		// On submit: validate, check stored users, set login state, and redirect
		form.addEventListener('submit', async function (ev) {
			ev.preventDefault();
			if (!validate()) return;

			var email = (emailEl.value || '').trim().toLowerCase();
			var pwd = (pwdEl.value || '').trim();

			// Retrieve users from localStorage (created by signup.js)
			var users = [];
			try { users = JSON.parse(localStorage.getItem('bagbag_users') || '[]'); } catch (e) { users = []; }

			// Find user by email
			var user = users.find(u => u.email === email);
			if (!user) {
				emailErr.textContent = 'No account found with this email. Please sign up.';
				emailEl.setAttribute('aria-invalid', 'true');
				emailEl.focus();
				return;
			}

			// Compare hashed passwords
			var enteredHash = await sha256hex(pwd);
			if (enteredHash !== user.passwordHash) {
				pwdErr.textContent = 'Incorrect password. Try again or use Forgot Password.';
				pwdEl.setAttribute('aria-invalid', 'true');
				pwdEl.focus();
				return;
			}

			// Login successful: persist login state. Preserve cart as-is (do not clear).
			try {
				// If "Remember me" checked, persist isLoggedIn = true; otherwise session-style flag (still localStorage for demo).
				localStorage.setItem('bagbag_isLoggedIn', 'true');
				localStorage.setItem('bagbag_userEmail', email);
				// Optionally store a flag for persistence (simple demo)
				if (rememberEl && rememberEl.checked) localStorage.setItem('bagbag_remember', 'true');
				else localStorage.removeItem('bagbag_remember');
			} catch (e) {
				// ignore storage errors but proceed
			}

			// Redirect: prefer ?next=... param, else return to cart if referrer had cart, else home.
			var next = getNextParam();
			if (next) { window.location.href = next; return; }

			// If the user came from cart page, return them back
			try {
				var ref = document.referrer || '';
				if (ref.indexOf('cart') !== -1) { window.location.href = 'cart.html'; return; }
			} catch (e) { /* ignore */ }

			// Default: redirect to homepage
			window.location.href = 'index.html';
		});

		// Optionally, if already logged in, redirect away from login page:
		try {
			if (localStorage.getItem('bagbag_isLoggedIn') === 'true') {
				// Already authenticated — avoid showing login page; send to home.
				// NOTE: this is optional behavior; keeping for better UX.
				window.location.href = 'index.html';
			}
		} catch (e) { /* ignore storage access errors */ }
	});
})();
