/*
  backpacks.js
  - Implements filtering (gender, use type, capacity), sorting and keyboard activation for backpack cards.
  - Reuses DOM-based filter/sort pattern from Bags page to preserve modal/cart bindings (no duplication of modal/cart logic).
  - Each product card keeps data-* attributes consumed by modal.js.
*/

document.addEventListener('DOMContentLoaded', function () {
  const grid = document.getElementById('bp-products-grid');
  const products = Array.from(grid.querySelectorAll('.bp-product'));
  const genderSelect = document.getElementById('bp-filter-gender');
  const useSelect = document.getElementById('bp-filter-use');
  const capacitySelect = document.getElementById('bp-filter-capacity');
  const sortSelect = document.getElementById('bp-sort');

  // parse numeric price from data-price
  function priceOf(el) {
    return Number(el.dataset.price || 0);
  }

  // filters products by gender, use type and capacity (reused pattern from bags.js)
  function applyFilters() {
    const gender = genderSelect.value;
    const useType = useSelect.value;
    const capacity = capacitySelect.value;

    products.forEach(p => {
      const matchesGender = (gender === 'all') || (p.dataset.gender === gender);
      const matchesUse = (useType === 'all') || (p.dataset.type === useType);
      const matchesCapacity = (capacity === 'all') || (p.dataset.capacity && p.dataset.capacity.startsWith(capacity) || p.dataset.capacity === capacity);
      if (matchesGender && matchesUse && matchesCapacity) {
        p.style.display = '';
        p.setAttribute('aria-hidden', 'false');
      } else {
        p.style.display = 'none';
        p.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // sort visible products (featured restores original array order)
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

  // wire controls
  genderSelect.addEventListener('change', () => { applyFilters(); applySort(); });
  useSelect.addEventListener('change', () => { applyFilters(); applySort(); });
  capacitySelect.addEventListener('change', () => { applyFilters(); applySort(); });
  sortSelect.addEventListener('change', applySort);

  // keyboard accessibility: Enter or Space triggers the first "View Details" button inside product card
  products.forEach(p => {
    p.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && p.style.display !== 'none') {
        const detailBtn = p.querySelector('.btn--outline');
        if (detailBtn) { detailBtn.click(); e.preventDefault(); }
      }
    });
  });

  // initial apply
  applyFilters();
  applySort();

  // expose minimal API for debugging
  window.bpPage = { applyFilters, applySort };
});
