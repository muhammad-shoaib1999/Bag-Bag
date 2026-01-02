/* men.js
   - Handles category filtering for the Men page.
   - Lightweight, accessible, and only provides required interactions.
*/

/**
 * Filter products by category.
 * @param {string} filterKey - 'all' | 'bags' | 'sling' | 'backpack'
 */
function menApplyFilter(filterKey) {
  const products = document.querySelectorAll('.men-product');
  products.forEach((card) => {
    const cat = card.getAttribute('data-men-category') || '';
    const show = filterKey === 'all' ? true : (cat === filterKey);
    card.style.display = show ? '' : 'none';
  });
}

/**
 * Initialize filter buttons: attach click and keyboard handling,
 * update aria-pressed so screen readers know which is active.
 */
function menInitFilters() {
  const btns = document.querySelectorAll('.men-filter-btn');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      // update pressed states
      btns.forEach(b => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      const key = btn.getAttribute('data-men-filter') || 'all';
      menApplyFilter(key);
      // set focus back to grid start for keyboard users
      const grid = document.getElementById('men-products-grid');
      if (grid) grid.scrollIntoView({behavior: 'smooth', block: 'start'});
    });

    // allow keyboard activation via Enter / Space
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        btn.click();
      }
    });
  });
}

/* Initialize page interactions when DOM is ready */
document.addEventListener('DOMContentLoaded', () => {
  menInitFilters();
  // Default: show all products
  menApplyFilter('all');
});
