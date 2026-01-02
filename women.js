/* women.js
   - Handles category filtering for the Women page.
   - Integrates with the existing modal (modal.js) which already wires "View Details" buttons.
   - Pattern intentionally mirrors men.js for consistency and reuse of UX.
*/

/**
 * Show/hide product cards based on filterKey.
 * @param {string} filterKey - 'all' | 'handbag' | 'shoulder' | 'tote' | 'backpack'
 */
function womenApplyFilter(filterKey) {
  const products = document.querySelectorAll('.women-product');
  products.forEach((card) => {
    const cat = card.getAttribute('data-women-category') || '';
    const show = filterKey === 'all' ? true : (cat === filterKey);
    card.style.display = show ? '' : 'none';
  });
}

/**
 * Initialize filter buttons: attach click and keyboard handling,
 * update aria-pressed so screen readers know which is active.
 * Reuse approach from menInitFilters for consistent accessibility.
 */
function womenInitFilters() {
  const btns = document.querySelectorAll('.women-filter-btn');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      const key = btn.getAttribute('data-women-filter') || 'all';
      womenApplyFilter(key);
      const grid = document.getElementById('women-products-grid');
      if (grid) grid.scrollIntoView({behavior: 'smooth', block: 'start'});
    });

    // keyboard activation via Enter / Space
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        btn.click();
      }
    });
  });
}

/* Initialize on DOM ready */
document.addEventListener('DOMContentLoaded', () => {
  womenInitFilters();
  womenApplyFilter('all');

  // NOTE: modal.js already binds "View Details" buttons on DOMContentLoaded.
  // No duplication needed here; this page ensures modal.js is loaded before women.js.
});
