// Lightweight JS to manage toggles and keyboard accessibility

document.addEventListener('DOMContentLoaded', () => {
  const mobileToggle = document.getElementById('mobile-toggle');
  const primaryMenu = document.getElementById('primary-menu');
  const categoriesToggle = document.getElementById('categories-toggle');
  const categoriesMenu = document.getElementById('categories-menu');
  const hasDropdownItem = categoriesToggle.closest('.has-dropdown');

  // Toggle mobile menu
  function setMobileOpen(open){
    mobileToggle.classList.toggle('open', open);
    primaryMenu.classList.toggle('open', open);
    mobileToggle.setAttribute('aria-expanded', String(!!open));
  }
  mobileToggle.addEventListener('click', () => {
    setMobileOpen(!primaryMenu.classList.contains('open'));
  });

  // Toggle categories dropdown (visual + aria)
  function setDropdownOpen(open){
    hasDropdownItem.classList.toggle('open', open);
    categoriesToggle.setAttribute('aria-expanded', String(!!open));
  }

  categoriesToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setDropdownOpen(!hasDropdownItem.classList.contains('open'));
  });

  // Keyboard: Enter / Space should toggle the dropdown
  categoriesToggle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      setDropdownOpen(!hasDropdownItem.classList.contains('open'));
    }
    // ArrowDown goes into first menu item
    if ((e.key === 'ArrowDown' || e.key === 'Down') && hasDropdownItem.classList.contains('open')) {
      const first = categoriesMenu.querySelector('[role="menuitem"]');
      if (first) { e.preventDefault(); first.focus(); }
    }
  });

  // Close dropdown when a menu item is selected (improves mobile UX)
  categoriesMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      setDropdownOpen(false);
      if (window.matchMedia('(max-width:880px)').matches) setMobileOpen(false);
    });
  });

  // Close menus on outside click
  document.addEventListener('click', (e) => {
    if (!primaryMenu.contains(e.target) && !mobileToggle.contains(e.target)) {
      setMobileOpen(false);
    }
    if (!hasDropdownItem.contains(e.target)) {
      setDropdownOpen(false);
    }
  });

  // Close dropdown on focusout (keyboard users)
  hasDropdownItem.addEventListener('focusout', (e) => {
    // if focus moves outside the dropdown toggle and menu, close it
    window.requestAnimationFrame(() => {
      if (!hasDropdownItem.contains(document.activeElement)) {
        setDropdownOpen(false);
      }
    });
  });

  // Desktop hover behavior: add slight open/close delay to avoid flicker (only for hover-capable pointers)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let openTimer = null;
    let closeTimer = null;
    const OPEN_DELAY = 120;
    const CLOSE_DELAY = 260;

    hasDropdownItem.addEventListener('mouseenter', () => {
      clearTimeout(closeTimer);
      openTimer = setTimeout(() => setDropdownOpen(true), OPEN_DELAY);
    });
    hasDropdownItem.addEventListener('mouseleave', () => {
      clearTimeout(openTimer);
      closeTimer = setTimeout(() => setDropdownOpen(false), CLOSE_DELAY);
    });
  }

  // Keyboard Escape closes menus
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setMobileOpen(false);
      setDropdownOpen(false);
      mobileToggle.focus();
    }
  });

  // Respect reduced motion preferences
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.style.setProperty('--transition', '150ms linear');
  }
});

/* Minimal JS for new home page interactions.
   - Logs click events for CTA and downloads.
   - Keeps functions small and unobtrusive.
*/
document.addEventListener('DOMContentLoaded', () => {
  // Log when Shop Now is clicked (could trigger analytics)
  const shopNow = document.querySelector('.shop-now');
  if (shopNow) {
    shopNow.addEventListener('click', (e) => {
      // Function: handleShopNowClick - logs and smooth-scrolls to categories
      // e: MouseEvent
      try {
        console.log('Shop Now clicked');
        const target = document.querySelector('#featured-categories');
        if (target) target.scrollIntoView({behavior: 'smooth', block: 'start'});
      } catch (err) { /* silent */ }
    });
  }

  // Log download button clicks (placeholders)
  document.querySelectorAll('.download-catalog__actions a[download]').forEach(a => {
    a.addEventListener('click', (e) => {
      // Function: handleDownloadClick - logs which format was requested
      const filename = a.getAttribute('download') || a.getAttribute('href');
      console.log('Catalog download requested:', filename);
      // allow default behavior (placeholder links)
    });
  });
});
