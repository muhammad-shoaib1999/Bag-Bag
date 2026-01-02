/*
  bags.js
  - Handles filtering and sorting for the Bags category page.
  - Does NOT duplicate modal or cart logic. View Details buttons include data-* attributes
    expected by the project's modal/cart implementation.
  - Comments indicate reused logic and new additions.
*/

document.addEventListener('DOMContentLoaded', function () {
  const grid = document.getElementById('bags-products-grid');
  const products = Array.from(grid.querySelectorAll('.bags-product'));
  const genderSelect = document.getElementById('bags-filter-gender');
  const typeSelect = document.getElementById('bags-filter-type');
  const sortSelect = document.getElementById('bags-sort');

  // Utility: get numeric price from product dataset
  function priceOf(el) {
    return Number(el.dataset.price || 0);
  }

  // Apply filters: show/hide products based on selected gender and type.
  // Reused pattern: filter DOM nodes rather than rebuilding from data to keep modal/cart bindings intact.
  function applyFilters() {
    const gender = genderSelect.value;
    const type = typeSelect.value;

    products.forEach(p => {
      const matchesGender = (gender === 'all') || (p.dataset.gender === gender);
      const matchesType = (type === 'all') || (p.dataset.type === type);
      if (matchesGender && matchesType) {
        p.style.display = '';
        p.setAttribute('aria-hidden', 'false');
      } else {
        p.style.display = 'none';
        p.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // Sort products in DOM by price ascending/descending or leave featured order.
  function applySort() {
    const mode = sortSelect.value;
    if (mode === 'featured') {
      // Restore original order: assume original order is initial 'products' array
      products.forEach(p => grid.appendChild(p));
      return;
    }

    // Clone visible products then sort
    const visible = products.filter(p => p.style.display !== 'none');
    visible.sort((a, b) => {
      const pa = priceOf(a);
      const pb = priceOf(b);
      return mode === 'price-asc' ? pa - pb : pb - pa;
    });
    // Append in new order to grid (this reorders DOM; modal event handlers on buttons remain intact)
    visible.forEach(p => grid.appendChild(p));
  }

  // Wire control events
  genderSelect.addEventListener('change', () => {
    applyFilters();
    applySort(); // keep ordering consistent after filtering
  });
  typeSelect.addEventListener('change', () => {
    applyFilters();
    applySort();
  });
  sortSelect.addEventListener('change', applySort);

  // Keyboard accessibility: Enter on product card opens the View Details anchor inside (if present)
  products.forEach(p => {
    p.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && p.style.display !== 'none') {
        // Find first .btn--outline inside and trigger click — modal.js should handle click events.
        const detailBtn = p.querySelector('.btn--outline');
        if (detailBtn) {
          detailBtn.click();
          e.preventDefault();
        }
      }
    });
  });

  // Initial apply
  applyFilters();
  applySort();

  // Expose a small API for testing/debugging if needed (kept minimal)
  window.bagsPage = {
    applyFilters,
    applySort
  };
});
