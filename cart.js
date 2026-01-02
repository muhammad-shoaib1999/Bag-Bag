(function () {
	'use strict';

	// Local storage key used by site-wide add-to-cart logic.
	// NOTE: this matches the existing project convention for cart persistence.
	const STORAGE_KEY = 'bagbag_cart';
	const DELIVERY_FEE = 250; // static estimated delivery (PKR)

	// Helper: get element by selector
	function qs(sel) { return document.querySelector(sel); }
	function qsa(sel) { return Array.from(document.querySelectorAll(sel)); }

	// Load cart from localStorage, return array of items
	// Item shape: { id, name, category, price (number), quantity (int), image (url) }
	function loadCart() {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			return raw ? JSON.parse(raw) : [];
		} catch (e) {
			return [];
		}
	}

	// Persist cart to localStorage
	function saveCart(cart) {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
		} catch (e) {
			// storage failure: nothing we can do on client-side
			console.error('Failed to save cart', e);
		}
	}

	// Format number to PKR currency (simple formatting)
	function formatPKR(n) {
		return 'PKR ' + Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 });
	}

	// Compute totals: itemsCount, subtotal, total
	function computeTotals(cart) {
		const itemsCount = cart.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
		const subtotal = cart.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 0), 0);
		const grandTotal = subtotal > 0 ? subtotal + DELIVERY_FEE : 0;
		return { itemsCount, subtotal, grandTotal };
	}

	// Render the entire cart UI
	function renderCart() {
		const cart = loadCart();
		const listEl = qs('#cart-items-list');
		const emptyEl = qs('#cart-empty');
		const itemsCountEl = qs('#cart-summary-items');
		const subtotalEl = qs('#cart-summary-subtotal');
		const totalEl = qs('#cart-summary-total');

		// Clear existing list
		listEl.innerHTML = '';

		if (!cart.length) {
			emptyEl.hidden = false;
			itemsCountEl.textContent = '0';
			subtotalEl.textContent = formatPKR(0);
			totalEl.textContent = formatPKR(0);
			return;
		}

		emptyEl.hidden = true;

		// Create item nodes
		cart.forEach(item => {
			const li = document.createElement('li');
			li.className = 'cart-item';
			li.setAttribute('data-id', item.id);

			// Image (ensure alt text)
			const imgWrap = document.createElement('div');
			imgWrap.className = 'cart-item__img';
			const img = document.createElement('img');
			img.src = item.image || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" fill="%23fff5f0"/></svg>';
			img.alt = item.name + ' image';
			imgWrap.appendChild(img);

			// Meta
			const meta = document.createElement('div');
			meta.className = 'cart-item__meta';
			const title = document.createElement('div');
			title.className = 'cart-item__title';
			title.textContent = item.name;
			const cat = document.createElement('div');
			cat.className = 'cart-item__cat';
			cat.textContent = item.category || '';
			const price = document.createElement('div');
			price.className = 'cart-item__price';
			price.textContent = formatPKR(item.price);

			// Controls: qty and remove
			const controls = document.createElement('div');
			controls.className = 'cart-item__controls';

			const qtyWrap = document.createElement('div');
			qtyWrap.className = 'cart-qty';
			const btnDec = document.createElement('button');
			btnDec.setAttribute('aria-label', 'Decrease quantity');
			btnDec.className = 'cart-qty__dec';
			btnDec.type = 'button';
			btnDec.textContent = '−';
			const qtyVal = document.createElement('span');
			qtyVal.className = 'cart-qty__value';
			qtyVal.textContent = item.quantity;
			const btnInc = document.createElement('button');
			btnInc.setAttribute('aria-label', 'Increase quantity');
			btnInc.className = 'cart-qty__inc';
			btnInc.type = 'button';
			btnInc.textContent = '+';

			qtyWrap.appendChild(btnDec);
			qtyWrap.appendChild(qtyVal);
			qtyWrap.appendChild(btnInc);

			const subtotal = document.createElement('div');
			subtotal.className = 'cart-item__subtotal';
			subtotal.textContent = formatPKR((Number(item.price) || 0) * (Number(item.quantity) || 0));

			const removeBtn = document.createElement('button');
			removeBtn.type = 'button';
			removeBtn.className = 'cart-item__remove';
			removeBtn.textContent = 'Remove';
			removeBtn.setAttribute('aria-label', 'Remove item');

			controls.appendChild(qtyWrap);
			controls.appendChild(subtotal);
			controls.appendChild(removeBtn);

			// Assemble
			meta.appendChild(title);
			meta.appendChild(cat);
			meta.appendChild(price);
			meta.appendChild(controls);

			li.appendChild(imgWrap);
			li.appendChild(meta);

			listEl.appendChild(li);
		});

		// Update totals
		const totals = computeTotals(cart);
		itemsCountEl.textContent = totals.itemsCount;
		subtotalEl.textContent = formatPKR(totals.subtotal);
		totalEl.textContent = formatPKR(totals.grandTotal);
	}

	// Update quantity for item id by delta (+1 or -1)
	function changeQuantity(id, delta) {
		const cart = loadCart();
		const idx = cart.findIndex(i => String(i.id) === String(id));
		if (idx === -1) return;
		const current = Number(cart[idx].quantity) || 1;
		let next = current + delta;
		if (next < 1) next = 1; // do not allow below 1
		cart[idx].quantity = next;
		saveCart(cart);
		renderCart();
		// focus the updated item's quantity value for accessibility
		const itemEl = document.querySelector(`.cart-item[data-id="${id}"] .cart-qty__value`);
		if (itemEl) itemEl.focus && itemEl.focus();
	}

	// Set quantity to a specific value (used if we implement direct input)
	function setQuantity(id, qty) {
		const cart = loadCart();
		const idx = cart.findIndex(i => String(i.id) === String(id));
		if (idx === -1) return;
		let next = parseInt(qty, 10) || 1;
		if (next < 1) next = 1;
		cart[idx].quantity = next;
		saveCart(cart);
		renderCart();
	}

	// Remove item by id
	function removeItem(id) {
		let cart = loadCart();
		cart = cart.filter(i => String(i.id) !== String(id));
		saveCart(cart);
		renderCart();
	}

	// Event delegation for item controls
	function attachEvents() {
		const list = qs('#cart-items-list');
		if (!list) return;

		list.addEventListener('click', function (e) {
			const btn = e.target.closest('button');
			if (!btn) return;
			const itemLi = e.target.closest('.cart-item');
			if (!itemLi) return;
			const id = itemLi.getAttribute('data-id');

			if (btn.classList.contains('cart-qty__inc')) {
				changeQuantity(id, +1);
			} else if (btn.classList.contains('cart-qty__dec')) {
				changeQuantity(id, -1);
			} else if (btn.classList.contains('cart-item__remove')) {
				// confirm removal for accessibility and clarity
				const name = itemLi.querySelector('.cart-item__title') ? itemLi.querySelector('.cart-item__title').textContent : '';
				if (confirm('Remove "' + name + '" from your cart?')) {
					removeItem(id);
				}
			}
		});
	}

	// Wire checkout button (UI-only - front-end flow)
	function attachCheckout() {
		const btn = qs('#cart-checkout');
		if (!btn) return;
		btn.addEventListener('click', function () {
			// In real app, redirect to checkout; here show simple guard
			const cart = loadCart();
			if (!cart.length) {
				alert('Your cart is empty. Add items before checkout.');
				return;
			}
			// proceed to checkout page (placeholder)
			window.location.href = 'checkout.html';
		});
	}

	// Initialize cart page
	function init() {
		renderCart();
		attachEvents();
		attachCheckout();
	}

	document.addEventListener('DOMContentLoaded', init);
})();
