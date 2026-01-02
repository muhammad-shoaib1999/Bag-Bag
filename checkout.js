(function () {
  'use strict';

  // Keys shared across site (must match existing cart/login logic)
  var CART_KEY = 'bagbag_cart';
  var ORDERS_KEY = 'bagbag_orders';
  var DELIVERY_FEE = 250; // PKR

  // Helpers
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function safeParse(v, fallback) { try { var p = JSON.parse(v); return p === null ? fallback : p; } catch (e) { return fallback; } }
  function loadCart() { return safeParse(localStorage.getItem(CART_KEY), []) || []; }
  function saveOrders(arr) { try { localStorage.setItem(ORDERS_KEY, JSON.stringify(arr)); } catch (e) { console.error('saveOrders failed', e); } }
  function formatPKR(n) { return 'PKR ' + Number(n || 0).toLocaleString('en-PK', {maximumFractionDigits:0}); }

  // LOGIN GUARD:
  // If the user is not logged in (bagbag_isLoggedIn !== 'true') redirect to login.html.
  // Store afterLoginRedirect so login page can return user to checkout.
  function ensureLoggedIn() {
    var logged = localStorage.getItem('bagbag_isLoggedIn') === 'true';
    if (!logged) {
      // Save intended destination so user can be returned after login
      try { localStorage.setItem('afterLoginRedirect', 'checkout.html'); } catch (e) { /* no-op */ }
      window.location.href = 'login.html';
      return false;
    }
    return true;
  }

  // Render order summary UI from cart
  function renderSummary() {
    var itemsEl = qs('#summary-items');
    var cart = loadCart();
    itemsEl.innerHTML = '';
    if (!cart || !cart.length) {
      itemsEl.innerHTML = '<li class="muted">Your cart is empty.</li>';
      updateTotals(0,0);
      return;
    }
    var subtotal = 0;
    cart.forEach(function (it) {
      var li = document.createElement('li');
      var img = document.createElement('img');
      img.src = it.image || 'assets/images/placeholder-product.jpg';
      img.alt = it.name || 'Product';
      var meta = document.createElement('div');
      meta.className = 'meta';
      meta.innerHTML = '<div style="font-weight:700">' + (it.name || '') + '</div>'
                     + '<div class="muted small">' + (it.category || '') + ' • ' + (it.quantity || 1) + ' x ' + formatPKR(it.price) + '</div>';
      var sub = document.createElement('div');
      sub.textContent = formatPKR((Number(it.price) || 0) * (Number(it.quantity) || 0));
      li.appendChild(img);
      li.appendChild(meta);
      li.appendChild(sub);
      itemsEl.appendChild(li);
      subtotal += (Number(it.price) || 0) * (Number(it.quantity) || 0);
    });
    updateTotals(subtotal, DELIVERY_FEE);
  }

  // Update totals area
  function updateTotals(subtotal, delivery) {
    var items = loadCart().reduce(function (s, it) { return s + (Number(it.quantity) || 0); }, 0);
    qs('#summary-count').textContent = items;
    qs('#summary-subtotal').textContent = formatPKR(subtotal);
    qs('#summary-delivery').textContent = formatPKR(delivery);
    qs('#summary-total').textContent = formatPKR(subtotal > 0 ? subtotal + delivery : 0);
  }

  // Pre-fill email from logged-in user
  function prefillUser() {
    var userEmail = localStorage.getItem('bagbag_userEmail') || '';
    if (userEmail) qs('#email').value = userEmail;
  }

  // Payment method toggle: show/hide card fields
  function attachPaymentToggle() {
    var radios = qsa('input[name="payment"]');
    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        var cardFields = qs('#card-fields');
        if (this.value === 'card') {
          cardFields.setAttribute('aria-hidden', 'false');
          cardFields.style.display = '';
        } else {
          cardFields.setAttribute('aria-hidden', 'true');
          cardFields.style.display = 'none';
        }
        validateForm();
      });
    });
  }

  // Simple validators (UI-only) — comment: keep them client-side for UX; server should revalidate in production.
  function validateEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||'').trim());
  }
  function validatePhone(v) {
    return /^\+?\d{7,15}$/.test(String(v||'').replace(/[\s\-]/g,'')); // basic numeric check
  }
  function validateNotEmpty(v) { return String(v||'').trim().length > 0; }
  function validatePostal(v) { return /^[\dA-Za-z\-]{3,10}$/.test(String(v||'').trim()); }

  // Form validation and error display
  function validateForm() {
    var ok = true;
    function setErr(id,msg){ qs(id).textContent = msg || ''; if (msg) ok = false; }

    var fullName = qs('#fullName').value;
    var email = qs('#email').value;
    var phone = qs('#phone').value;
    var address = qs('#address').value;
    var city = qs('#city').value;
    var postal = qs('#postal').value;

    setErr('#err-fullName', validateNotEmpty(fullName) ? '' : 'Full name is required.');
    setErr('#err-email', validateEmail(email) ? '' : 'Please enter a valid email.');
    setErr('#err-phone', validatePhone(phone) ? '' : 'Enter a valid phone number (digits and + allowed).');
    setErr('#err-address', validateNotEmpty(address) ? '' : 'Delivery address is required.');
    setErr('#err-city', validateNotEmpty(city) ? '' : 'City is required.');
    setErr('#err-postal', validatePostal(postal) ? '' : 'Enter a valid postal code.');

    // Card fields when selected
    var pay = (document.querySelector('input[name="payment"]:checked') || {}).value || 'cod';
    if (pay === 'card') {
      var cn = qs('#cardName').value, cnum = qs('#cardNumber').value, ce = qs('#cardExpiry').value, cc = qs('#cardCvc').value;
      setErr('#err-cardName', validateNotEmpty(cn) ? '' : 'Cardholder name required.');
      setErr('#err-cardNumber', /^\d{12,19}$/.test(String(cnum).replace(/\s+/g,'')) ? '' : 'Enter a valid card number (UI only).');
      setErr('#err-cardExpiry', /^\d{2}\/\d{2}$/.test(String(ce)) ? '' : 'Expiry must be MM/YY.');
      setErr('#err-cardCvc', /^\d{3,4}$/.test(String(cc)) ? '' : 'CVC required.');
    } else {
      // clear card errors
      setErr('#err-cardName',''); setErr('#err-cardNumber',''); setErr('#err-cardExpiry',''); setErr('#err-cardCvc','');
    }

    // Enable place order only when everything valid and cart not empty
    var cart = loadCart();
    var placeBtn = qs('#place-order');
    if (ok && cart.length > 0) { placeBtn.removeAttribute('disabled'); } else { placeBtn.setAttribute('disabled',''); }
    return ok && cart.length > 0;
  }

  // Save order, clear cart, and show confirmation (replaces previous immediate redirect)
  function placeOrder() {
    var cart = loadCart();
    if (!cart.length) { alert('Your cart is empty.'); return; }

    var order = {
      id: 'ORD' + Date.now(),
      createdAt: new Date().toISOString(),
      userEmail: qs('#email').value.trim(),
      delivery: {
        name: qs('#fullName').value.trim(),
        phone: qs('#phone').value.trim(),
        address: qs('#address').value.trim(),
        city: qs('#city').value.trim(),
        postal: qs('#postal').value.trim()
      },
      paymentMethod: (document.querySelector('input[name="payment"]:checked') || {}).value || 'cod',
      items: cart,
      totals: {
        subtotal: cart.reduce(function (s,it){ return s + (Number(it.price)||0)*(Number(it.quantity)||0); },0),
        delivery: DELIVERY_FEE,
        grandTotal: 0
      }
    };
    order.totals.grandTotal = order.totals.subtotal > 0 ? order.totals.subtotal + order.totals.delivery : 0;

    // Persist order
    var existing = safeParse(localStorage.getItem(ORDERS_KEY), []);
    existing.push(order);
    saveOrders(existing);

    // Clear cart
    try { localStorage.setItem(CART_KEY, JSON.stringify([])); } catch (e) { console.error('Clearing cart failed', e); }

    // Notify other UI in same tab
    try { document.dispatchEvent(new CustomEvent('bagbag:cart-updated', { detail: { totalItems: 0, cart: [] } })); } catch (e) { /* no-op */ }

    // NEW: Show in-page confirmation overlay instead of redirecting immediately
    showConfirmation(order);
  }

  // NEW: showConfirmation displays overlay and wires action buttons
  function showConfirmation(order) {
    var overlay = qs('#order-confirmation');
    if (!overlay) {
      // fallback: redirect if overlay missing
      window.location.href = 'order-confirmation.html?orderId=' + encodeURIComponent(order.id);
      return;
    }
    qs('#oc-order-id').textContent = order.id;
    qs('#oc-message').textContent = 'We have received your order totaling ' + formatPKR(order.totals.grandTotal) + '. A confirmation email has been sent to ' + (order.userEmail || 'your email') + '.';
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden','false');

    // trap background scroll
    document.body.style.overflow = 'hidden';

    // focus management
    var continueBtn = qs('#oc-continue');
    continueBtn && continueBtn.focus();

    // Wire buttons
    qs('#oc-continue').onclick = function () {
      document.body.style.overflow = '';
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden','true');
      // go to homepage
      window.location.href = 'index.html';
    };
    qs('#oc-view-order').onclick = function () {
      document.body.style.overflow = '';
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden','true');
      // go to orders page or order-confirmation page with id
      window.location.href = 'order-confirmation.html?orderId=' + encodeURIComponent(order.id);
    };
    qs('#oc-close').onclick = function () {
      document.body.style.overflow = '';
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden','true');
    };
  }

  // Attach form listeners
  function attachFormHandlers() {
    var inputs = qsa('#checkout-form input, #checkout-form textarea, #checkout-form select');
    inputs.forEach(function (el) {
      el.addEventListener('input', function () { validateForm(); });
      el.addEventListener('change', function () { validateForm(); });
    });

    // Place order action
    var place = qs('#place-order');
    place.addEventListener('click', function (e) {
      e.preventDefault();
      // Final validation before placing
      if (!validateForm()) return;
      // Save order, clear cart and redirect
      placeOrder();
    });

    // Update summary if cart changes in other tabs (storage) or same-tab custom event
    window.addEventListener('storage', function (e) {
      if (e.key === CART_KEY) renderSummary();
    });
    document.addEventListener('bagbag:cart-updated', function () { renderSummary(); });
  }

  // Init: ensure logged in, render summary, prefill user, attach handlers
  function init() {
    if (!ensureLoggedIn()) return; // redirect will occur

    renderSummary();
    prefillUser();
    attachPaymentToggle();
    attachFormHandlers();
    validateForm(); // initial check
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
