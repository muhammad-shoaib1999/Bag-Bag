(function () {
	'use strict';

	// Local storage key must match cart.js; this keeps cart behavior unified.
	var STORAGE_KEY = 'bagbag_cart';

	// Helper: safely parse JSON
	function safeParse(v, fallback) {
		try {
			var parsed = JSON.parse(v);
			// JSON.parse('null') returns null (no throw) — treat null as missing and return fallback
			return parsed === null ? fallback : parsed;
		} catch (e) { return fallback; }
	}

	function loadCart() {
		// Ensure we always return an array (defensive against 'null' or malformed storage)
		return safeParse(localStorage.getItem(STORAGE_KEY), []) || [];
	}
	function saveCart(cart) {
		try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) { console.error('saveCart failed', e); }
	}

	function formatNumber(n) { return Number(n || 0); }

	// Merge item into cart (by id). If same id exists, increase quantity.
	function addToCartItem(item) {
		if (!item || !item.id) return;
		var cart = loadCart(); // now guaranteed array
		var idx = Array.isArray(cart) ? cart.findIndex(function (c) { return String(c.id) === String(item.id); }) : -1;
		if (idx === -1) {
			// Ensure minimal fields and types
			cart.push({
				id: String(item.id),
				name: item.name || 'Product',
				category: item.category || '',
				price: formatNumber(item.price) || 0,
				quantity: Math.max(1, parseInt(item.quantity || 1, 10)),
				image: item.image || ''
			});
		} else {
			cart[idx].quantity = (parseInt(cart[idx].quantity, 10) || 0) + (parseInt(item.quantity || 1, 10) || 1);
		}
		saveCart(cart);
		announceCartUpdate();
		updateCartBadge(); // keep navbar badge in sync

		// NEW: Dispatch a custom event so any open cart page or UI can react immediately
		// WHY: storage events do not fire in the same tab; this notifies same-tab listeners.
		try {
			var totalItems = (Array.isArray(cart) ? cart.reduce(function (s, it) { return s + (parseInt(it.quantity,10) || 0); }, 0) : 0);
			document.dispatchEvent(new CustomEvent('bagbag:cart-updated', { detail: { totalItems: totalItems, cart: cart } }));
		} catch (e) { /* no-op */ }
	}

	// Small accessible announcement (aria-live) to confirm add-to-cart
	function ensureAnnouncer() {
		var a = document.getElementById('cart-add-announcer');
		if (!a) {
			a = document.createElement('div');
			a.id = 'cart-add-announcer';
			a.setAttribute('aria-live', 'polite');
			a.setAttribute('aria-atomic', 'true');
			a.style.position = 'absolute';
			a.style.left = '-9999px';
			document.body.appendChild(a);
		}
		return a;
	}
	function announceCartUpdate() {
		var a = ensureAnnouncer();
		var cart = loadCart();
		var totalItems = cart.reduce(function (s, it) { return s + (parseInt(it.quantity, 10) || 0); }, 0);
		a.textContent = totalItems > 0 ? ('Added to cart. You have ' + totalItems + ' item' + (totalItems>1? 's' : '') + ' in your cart.') : 'Cart updated.';
	}

	// Normalize product data from a clicked element.
	// Supports:
	//  - button/link with data-product-* attributes (preferred)
	//  - falling back to DOM traversal for .product-card or .cat-card structures.
	function extractProductFromElement(el) {
		if (!el) return null;
		// prefer dataset fields if provided
		var ds = el.dataset || {};
		if (ds.productId || ds.productName || ds.productPrice) {
			return {
				id: ds.productId || ds.productId === '' ? ds.productId : (ds.productId || Date.now()),
				name: ds.productName || ds.productName === '' ? ds.productName : (ds.productName || 'Product'),
				category: ds.productCategory || '',
				price: Number(ds.productPrice || ds.price || 0),
				quantity: Number(ds.productQuantity || 1),
				image: ds.productImage || ''
			};
		}

		// Fallback: locate nearest product-card or cat-card or product-card__name
		var card = el.closest('.product-card, .cat-card, .cat-card__media, .product-card__img, .product-card__meta');
		if (card) {
			// try to read fields from known selectors
			var id = card.getAttribute('data-id') || card.getAttribute('data-product-id') || (card.querySelector('[data-id]') && card.querySelector('[data-id]').getAttribute('data-id')) || Date.now();
			var nameEl = card.querySelector('.product-card__name, .cat-card__title, h4, h3');
			var priceEl = card.querySelector('.price, .product-card__price');
			var imgEl = card.querySelector('img');

			var name = nameEl ? nameEl.textContent.trim() : 'Product';
			var price = 0;
			if (priceEl) {
				// extract digits from price text like "$79" or "PKR 1,299"
				var raw = priceEl.textContent || '';
				var digits = raw.replace(/[^\d.]/g, '');
				price = digits ? Number(digits) : 0;
			}
			var img = imgEl ? (imgEl.src || '') : '';
			return { id: id, name: name, category: '', price: price, quantity: 1, image: img };
		}

		// As a last resort, use element text
		return { id: Date.now(), name: (el.textContent || 'Product').trim().slice(0,80), category: '', price: 0, quantity: 1, image: '' };
	}

	// Event handler for clicks on Add to Cart triggers.
	function handleAddToCartClick(e) {
		var btn = e.target.closest('[data-add-to-cart], .add-to-cart');
		if (!btn) return;
		// Prevent link navigation if it's an anchor used as button
		if (btn.tagName.toLowerCase() === 'a') e.preventDefault();

		// Extract product
		var product = extractProductFromElement(btn);
		// Add to cart
		addToCartItem(product);

		// Provide ephemeral UI feedback: toggle small text on button (non-persistent)
		var original = btn.innerHTML;
		try {
			btn.innerHTML = 'Added ✓';
			setTimeout(function () { btn.innerHTML = original; }, 1200);
		} catch (err) { /* ignore DOM write errors */ }
	}

	/* --- NAVBAR INTEGRATION ---
	   Injects cart badge and auth button if not present, and keeps them synchronized.
	   WHY: this avoids editing every page's nav while providing consistent global controls.
	*/
	function ensureNavControls() {
		var menu = document.getElementById('primary-menu');
		if (!menu) return;

		// Create cart li if missing
		if (!document.getElementById('nav-cart-badge')) {
			var li = document.createElement('li');
			li.className = 'nav-controls';
			li.innerHTML = '<a href="cart.html" class="nav-link nav-cart" aria-label="View cart"><span class="nav-cart__icon" aria-hidden="true">🛒</span><span id="nav-cart-badge" class="nav-cart__badge" aria-hidden="true" style="display:none">0</span></a>';
			menu.appendChild(li);
		}

		// Create auth button if missing
		if (!document.getElementById('nav-auth')) {
			var li2 = document.createElement('li');
			li2.className = 'nav-controls';
			var btn = document.createElement('button');
			btn.id = 'nav-auth';
			btn.className = 'nav-link';
			btn.type = 'button';
			btn.textContent = 'Sign In';
			li2.appendChild(btn);
			menu.appendChild(li2);
		}

		// Wire auth button actions
		var authBtn = document.getElementById('nav-auth');
		if (authBtn) {
			authBtn.onclick = function () {
				var logged = localStorage.getItem('bagbag_isLoggedIn') === 'true';
				if (logged) {
					// Logout flow: clear login flags and refresh UI
					localStorage.removeItem('bagbag_isLoggedIn');
					localStorage.removeItem('bagbag_userEmail');
					// Update button text and optionally redirect to homepage
					updateAuthButton();
					// After logout redirect to homepage for clarity
					window.location.href = 'index.html';
				} else {
					// Not logged in -> go to login page
					window.location.href = 'login.html';
				}
			};
		}
	}

	// Update cart badge in the navbar
	function updateCartBadge() {
		var badge = document.getElementById('nav-cart-badge');
		if (!badge) return;
		var cart = loadCart() || [];
		var total = Array.isArray(cart) ? cart.reduce(function (s, it) { return s + (parseInt(it.quantity, 10) || 0); }, 0) : 0;
		if (total > 0) {
			badge.textContent = total;
			badge.style.display = 'inline-block';
		} else {
			badge.textContent = '0';
			badge.style.display = 'none';
		}
	}

	// Update auth button text based on login state
	function updateAuthButton() {
		var authBtn = document.getElementById('nav-auth');
		if (!authBtn) return;
		var logged = localStorage.getItem('bagbag_isLoggedIn') === 'true';
		authBtn.textContent = logged ? 'Logout' : 'Sign In';
	}

	// Listen for storage events (other tabs) to keep nav in sync
	window.addEventListener('storage', function (e) {
		if (e.key === STORAGE_KEY) updateCartBadge();
		if (e.key && e.key.indexOf('bagbag_') === 0) updateAuthButton();
	});

	// Initialize event wiring and nav sync
	function init() {
		document.addEventListener('click', handleAddToCartClick, false);
		ensureNavControls();
		updateCartBadge();
		updateAuthButton();

		// Expose a small helper on window for programmatic adds.
		if (!window.bagbag) window.bagbag = {};
		window.bagbag.addToCart = function (item) { addToCartItem(item); };
	}

	// Initialize when DOM is ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
