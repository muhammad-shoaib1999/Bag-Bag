/* Product Detail Modal - modular implementation
   - Uses bb-modal-* names to avoid conflicts.
   - Safe, defensive, and well-commented.
*/
(function(){
  'use strict';

  /* Utility: safe text getter */
  function text(el, selector){
    if(!el) return '';
    const s = selector ? el.querySelector(selector) : el;
    return s ? s.textContent.trim() : '';
  }

  /* Generate deterministic product id if none available */
  function genId(name, price){
    const base = (name || 'product') + '|' + (price || '0');
    return encodeURIComponent(base.replace(/\s+/g,'-').toLowerCase());
  }

  /* Cart helpers (localStorage key: bb_cart) */
  function readCart(){
    try{
      const raw = localStorage.getItem('bb_cart');
      return raw ? JSON.parse(raw) : [];
    }catch(e){ return []; }
  }
  function writeCart(cart){
    try{ localStorage.setItem('bb_cart', JSON.stringify(cart)); }catch(e){}
  }

  /* Add item to cart (merge by id) */
  function addToCartItem(item){
    const cart = readCart();
    const idx = cart.findIndex(i => i.id === item.id);
    if(idx > -1){
      cart[idx].quantity = (cart[idx].quantity || 1) + (item.quantity || 1);
    } else {
      cart.push(item);
    }
    writeCart(cart);
  }

  /* Toast feedback */
  function showToast(msg, timeout = 2200){
    const toast = document.getElementById('bb-modal-toast');
    if(!toast) return;
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(()=>{ toast.style.display = 'none'; }, timeout);
  }

  /* Build modal DOM once and append to body */
  function buildModal(){
    if(document.getElementById('bb-modal-overlay')) return; // already built
    const tpl = document.createElement('div');
    tpl.innerHTML = [
      '<div id="bb-modal-overlay" class="bb-modal-overlay" aria-hidden="true">',
        '<div class="bb-modal" role="dialog" aria-modal="true" aria-labelledby="bb-modal-title" tabindex="-1">',
          '<div class="bb-modal__header">',
            '<h2 id="bb-modal-title" class="bb-modal__title">Product details</h2>',
            '<button class="bb-modal__close" aria-label="Close details">&times;</button>',
          '</div>',
          '<div class="bb-modal__body">',
            '<div class="bb-modal__media">',
              '<img id="bb-modal-img" src="" alt="" />',
            '</div>',
            '<div class="bb-modal__details">',
              '<h3 id="bb-modal-name" style="margin:0;font-size:1.1rem"></h3>',
              '<div class="bb-modal__meta" id="bb-modal-meta"></div>',
              '<div class="bb-modal__price" id="bb-modal-price"></div>',
              '<p class="bb-modal__desc" id="bb-modal-desc"></p>',
              '<div class="bb-modal__options" id="bb-modal-options"></div>',
              
          '</div>',
        '</div>',
      '</div>',
      '<div id="bb-modal-toast" class="bb-modal__toast" role="status" aria-live="polite" aria-atomic="true"></div>'
    ].join('');
    document.body.appendChild(tpl);
  }

  /* Populate modal fields from a product card element (supports men-product and product-card) */
  function populateModalFromCard(card){
    if(!card) return null;
    // Attempt to extract values from common selectors
    const imgEl = card.querySelector('img');
    const imgSrc = imgEl ? imgEl.getAttribute('src') : '';
    const name = text(card, '.men-product__name') || text(card, '.product-card__name') || text(card, 'h3') || text(card, 'h4') || text(card, 'h2');
    const price = text(card, '.men-product__price') || text(card, '.price') || text(card, '.product-card__meta .price') || text(card, '.price') || '';
    // Attempt to find meta list items for brand/material/category/size
    let brand = '';
    let category = card.getAttribute('data-men-category') || text(card, '.men-product__meta li:nth-child(1)') || '';
    let material = '';
    let capacity = '';
    // Search for list items with label-like text
    const metaItems = card.querySelectorAll('li, .product-card__meta li');
    metaItems.forEach(li => {
      const t = li.textContent || '';
      if(/brand[:\s]/i.test(t)) brand = t.replace(/.*brand[:\s-]*/i, '').trim();
      if(/material[:\s]/i.test(t)) material = t.replace(/.*material[:\s-]*/i, '').trim();
      if(/category[:\s]/i.test(t) && !category) category = t.replace(/.*category[:\s-]*/i, '').trim();
      if(/capacity|size|laptop/i.test(t)) capacity = t.replace(/.*(capacity|size|laptop)[:\s-]*/i, '').trim();
    });

    // Fallback brand search within text
    if(!brand){
      const textNodes = card.innerText || '';
      const m = textNodes.match(/Brand[:\s-]*([A-Za-z0-9 \-]+)/i);
      brand = m ? m[1].trim() : '';
    }

    // Colors: check data attribute
    const colorsAttr = card.getAttribute('data-colors') || '';
    const colors = colorsAttr ? colorsAttr.split(',').map(s=>s.trim()).filter(Boolean) : [];

    // Default values if not present
    const availability = card.getAttribute('data-availability') || 'In Stock';
    const id = card.getAttribute('data-product-id') || genId(name, price);

    // Build realistic description based on fields (not placeholder)
    const descParts = [];
    if(name) descParts.push(`${name} features organized compartments and durable construction.`);
    if(material) descParts.push(`Crafted in ${material.toLowerCase()} for lasting performance.`);
    if(capacity) descParts.push(`Capacity: ${capacity}.`);
    const description = descParts.join(' ') || (name ? `${name} is designed for daily use and travel.` : 'High-quality bag designed for everyday use.');

    return {
      id, name, price, brand: brand || 'BagBag', category: category || 'Not specified',
      material: material || 'Not specified', capacity: capacity || 'Not specified',
      colors, availability, imgSrc, description
    };
  }

  /* Open modal and populate with product data */
  function openModalWithData(data, triggeringElement){
    buildModal();
    const overlay = document.getElementById('bb-modal-overlay');
    if(!overlay) return;
    // Fill elements
    const img = document.getElementById('bb-modal-img');
    const nameEl = document.getElementById('bb-modal-name');
    const metaEl = document.getElementById('bb-modal-meta');
    const priceEl = document.getElementById('bb-modal-price');
    const descEl = document.getElementById('bb-modal-desc');
    const optionsEl = document.getElementById('bb-modal-options');
    const qtyInput = document.getElementById('bb-modal-qty');

    if(img){ img.src = data.imgSrc || ''; img.alt = data.name || 'Product image'; }
    if(nameEl) nameEl.textContent = data.name || '';
    if(priceEl) priceEl.textContent = data.price || '';
    if(descEl) descEl.textContent = data.description || '';
    if(qtyInput) qtyInput.value = 1;

    // Build meta (brand, category, material, capacity, availability)
    if(metaEl){
      metaEl.innerHTML = '';
      const parts = [
        ['Brand', data.brand],
        ['Category', data.category],
        ['Material', data.material],
        ['Capacity', data.capacity],
        ['Availability', data.availability]
      ];
      parts.forEach(p => {
        const el = document.createElement('div');
        el.textContent = `${p[0]}: ${p[1] || 'Not specified'}`;
        metaEl.appendChild(el);
      });
    }

    // Build color swatches or show 'Not specified'
    if(optionsEl){
      optionsEl.innerHTML = '';
      const label = document.createElement('div');
      label.textContent = 'Colors:';
      optionsEl.appendChild(label);
      if(data.colors && data.colors.length){
        data.colors.forEach((c) => {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'bb-modal__color-swatch';
          sw.title = c;
          if(/^#([0-9a-f]{3,6})$/i.test(c.trim())){
            sw.style.background = c;
          } else {
            sw.style.background = '#efefef';
            sw.textContent = c.charAt(0).toUpperCase();
          }
          sw.addEventListener('click', ()=> {
            optionsEl.querySelectorAll('.bb-modal__color-swatch').forEach(b=>b.style.outline='none');
            sw.style.outline = '3px solid rgba(176,107,71,0.25)';
            overlay.dataset.bbSelectedColor = c;
          });
          optionsEl.appendChild(sw);
        });
      } else {
        const none = document.createElement('div');
        none.textContent = 'Not specified';
        none.style.color = '#666';
        optionsEl.appendChild(none);
      }
    }

    // Store current product data on overlay for addToCart usage
    overlay.dataset.bbProduct = JSON.stringify({
      id: data.id, name: data.name, price: data.price, img: data.imgSrc
    });

    // Show overlay
    overlay.classList.add('bb-modal-open');
    overlay.setAttribute('aria-hidden','false');

    // Focus management: remember previous focus and focus close button
    overlay._bbPrevFocus = triggeringElement || document.activeElement;
    const closeBtn = overlay.querySelector('.bb-modal__close');
    if(closeBtn) closeBtn.focus();

    // Trap focus inside modal
    trapFocus(overlay);
  }

  /* Close modal & cleanup */
  function closeModal(){
    const overlay = document.getElementById('bb-modal-overlay');
    if(!overlay) return;
    overlay.classList.remove('bb-modal-open');
    overlay.setAttribute('aria-hidden','true');
    // remove focus trap listener
    releaseFocus(overlay);
    // restore focus to previously focused element
    const prev = overlay._bbPrevFocus;
    if(prev && typeof prev.focus === 'function') prev.focus();
  }

  /* Focus trap implementation */
  function trapFocus(container){
    if(!container) return;
    // remember previously focused element done by caller
    const focusableSelector = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
    const focusable = Array.from(container.querySelectorAll(focusableSelector)).filter(n=>n.offsetParent !== null);
    if(!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length -1];

    function handleKey(e){
      if(e.key === 'Tab'){
        if(e.shiftKey && document.activeElement === first){
          e.preventDefault(); last.focus();
        } else if(!e.shiftKey && document.activeElement === last){
          e.preventDefault(); first.focus();
        }
      } else if(e.key === 'Escape'){
        closeModal();
      }
    }

    container._bbKeyHandler = handleKey;
    document.addEventListener('keydown', handleKey);
  }

  /* Remove focus trap */
  function releaseFocus(container){
    if(!container || !container._bbKeyHandler) return;
    document.removeEventListener('keydown', container._bbKeyHandler);
    container._bbKeyHandler = null;
  }

  /* Wire UI events for the modal (close buttons, overlay click, qty buttons, add to cart) */
  function wireModalEvents(){
    const overlay = document.getElementById('bb-modal-overlay');
    if(!overlay) return;
    // ensure we wire events only once
    if(overlay.dataset.bbWired === 'true') return;
    overlay.dataset.bbWired = 'true';

    const closeBtn = overlay.querySelector('.bb-modal__close');
    const addBtn = document.getElementById('bb-modal-add');
    const qtyInput = document.getElementById('bb-modal-qty');
    const decr = document.getElementById('bb-modal-qty-decr');
    const incr = document.getElementById('bb-modal-qty-incr');

    // Close via close button
    if(closeBtn) closeBtn.addEventListener('click', ()=>{ closeModal(); });

    // Close via overlay click (only when clicking backdrop, not modal content)
    overlay.addEventListener('click', (e) => {
      if(e.target === overlay){ closeModal(); }
    });

    // Qty controls
    if(decr) decr.addEventListener('click', ()=> {
      if(!qtyInput) return;
      qtyInput.value = Math.max(1, parseInt(qtyInput.value || '1',10) - 1);
    });
    if(incr) incr.addEventListener('click', ()=> {
      if(!qtyInput) return;
      qtyInput.value = Math.max(1, parseInt(qtyInput.value || '1',10) + 1);
    });

    // Add to cart action
    if(addBtn){
      addBtn.addEventListener('click', ()=> {
        const overlay = document.getElementById('bb-modal-overlay');
        if(!overlay) return;
        const stored = overlay.dataset.bbProduct;
        if(!stored) return;
        let base;
        try{ base = JSON.parse(stored); }catch(e){ base = null; }
        if(!base) return;
        const qty = parseInt((document.getElementById('bb-modal-qty') || {}).value || '1', 10);
        const item = {
          id: base.id,
          name: base.name,
          price: base.price,
          quantity: qty,
          image: base.img
        };
        addToCartItem(item);
        showToast(`${item.name} added to cart (${item.quantity})`);
      });
    }

    // Ensure Escape closes modal
    document.addEventListener('keydown', (e) => {
      if(e.key === 'Escape'){
        const overlay = document.getElementById('bb-modal-overlay');
        if(overlay && overlay.classList.contains('bb-modal-open')) {
          closeModal();
        }
      }
    });
  }

  /* Initialize: attach click handlers to "View Details" buttons on product cards (delegation-safe) */
  function initProductDetailTriggers(){
    // Attach to existing view details buttons: supports both .btn--outline and .men-product__btn
    const selectorList = ['.btn--outline', '.men-product__btn', '.product-card .btn'];
    const seen = new Set();
    selectorList.forEach(sel => {
      document.querySelectorAll(sel).forEach(b => {
        if(seen.has(b)) return;
        seen.add(b);
        // Ensure this is a "View Details" action (text check)
        if(!/view details/i.test(b.textContent || '')) return;
        b.addEventListener('click', (e) => {
          e.preventDefault();
          const card = b.closest('.men-product') || b.closest('.product-card') || b.closest('article');
          const data = populateModalFromCard(card);
          if(!data) return;
          buildModal();
          wireModalEvents();
          openModalWithData(data, b);
        });
      });
    });
  }

  /* Run on DOM ready */
  document.addEventListener('DOMContentLoaded', () => {
    buildModal(); // build modal markup early (non-visible)
    wireModalEvents();
    initProductDetailTriggers();
  });

  // Expose nothing to global scope
})();
