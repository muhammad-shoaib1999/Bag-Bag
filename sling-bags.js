/*
  sling-bags.js
  - Handles filtering and sorting for Sling Bags page.
  - Reuses the approach used on Bags page: filter DOM nodes and reorder visible nodes so existing modal/cart bindings remain intact.
  - Does NOT duplicate modal or add-to-cart logic; View Details buttons contain data-* attributes consumed by modal.js.
*/

document.addEventListener('DOMContentLoaded', function () {
  const grid = document.getElementById('sling-products-grid');
  const products = Array.from(grid.querySelectorAll('.sling-product'));
  const genderSelect = document.getElementById('sling-filter-gender');
  const styleSelect = document.getElementById('sling-filter-style');
  const sortSelect = document.getElementById('sling-sort');

  function priceOf(el) {
    return Number(el.dataset.price || 0);
  }

  // Reused logic pattern from bags.js: show/hide based on dataset values to retain event handlers.
  function applyFilters() {
    const gender = genderSelect.value;
    const style = styleSelect.value;

    products.forEach(p => {
      const matchesGender = (gender === 'all') || (p.dataset.gender === gender);
      const matchesStyle = (style === 'all') || (p.dataset.type === style);
      if (matchesGender && matchesStyle) {
        p.style.display = '';
        p.setAttribute('aria-hidden', 'false');
      } else {
        p.style.display = 'none';
        p.setAttribute('aria-hidden', 'true');
      }
    });
  }

  function applySort() {
    const mode = sortSelect.value;
    if (mode === 'featured') {
      products.forEach(p => grid.appendChild(p));
      return;
    }

    const visible = products.filter(p => p.style.display !== 'none');
    visible.sort((a, b) => {
      const pa = priceOf(a), pb = priceOf(b);
      return mode === 'price-asc' ? pa - pb : pb - pa;
    });
    visible.forEach(p => grid.appendChild(p));
  }

  genderSelect.addEventListener('change', () => { applyFilters(); applySort(); });
  styleSelect.addEventListener('change', () => { applyFilters(); applySort(); });
  sortSelect.addEventListener('change', applySort);

  // Keyboard accessibility: Enter or Space on a product card activates its View Details button.
  products.forEach(p => {
    p.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && p.style.display !== 'none') {
        const detailBtn = p.querySelector('.btn--outline');
        if (detailBtn) {
          detailBtn.click();
          e.preventDefault();
        }
      }
    });
  });

  // initial
  applyFilters();
  applySort();

  // minimal debugging API
  window.slingPage = { applyFilters, applySort };
});
