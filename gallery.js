/*
  gallery.js
  - Handles gallery lightbox: open image, update download link/filename, close on overlay/escape/button.
  - Wrapped in IIFE to avoid global namespace pollution.
  - Reuses image sources and filenames provided on each img[data-full] element.
  - Focus management: store last focused element, focus close button when modal opens, restore focus on close.
*/

(function () {
  const grid = document.getElementById('gallery-grid');
  const modal = document.getElementById('gallery-modal');
  if (!grid || !modal) return;

  const modalImg = modal.querySelector('.gallery-modal__img');
  const modalDownload = document.getElementById('gallery-download');
  const closeBtn = modal.querySelector('[data-action="close"]');
  const overlay = modal.querySelector('.gallery-modal__overlay');

  let lastFocused = null;

  // Open modal with image URL and filename
  function openModal(imgEl) {
    if (!imgEl) return;
    const full = imgEl.dataset.full || imgEl.src;
    const fname = imgEl.dataset.fname || 'bagbag-image.jpg';
    modalImg.src = full;
    modalImg.alt = imgEl.alt || '';
    modalDownload.href = full;
    modalDownload.setAttribute('download', fname);
    modal.setAttribute('aria-hidden', 'false');
    lastFocused = document.activeElement;
    // Move focus to close button for keyboard users
    closeBtn.focus();
    // Prevent background scroll on mobile when modal open
    document.documentElement.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.setAttribute('aria-hidden', 'true');
    modalImg.src = '';
    modalImg.alt = '';
    modalDownload.href = '#';
    modalDownload.removeAttribute('download');
    // restore focus
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    document.documentElement.style.overflow = '';
  }

  // click handlers: delegate from grid for performance
  grid.addEventListener('click', function (e) {
    const viewBtn = e.target.closest('.gallery-btn--view');
    const downloadBtn = e.target.closest('.gallery-btn--download');
    if (viewBtn) {
      const figure = viewBtn.closest('figure');
      const img = figure && figure.querySelector('img');
      openModal(img);
      e.preventDefault();
      return;
    }
    if (downloadBtn) {
      // anchor download handles the download; nothing else required
      return;
    }
    // clicking an image itself opens modal for convenience (not required but useful)
    const imgClicked = e.target.closest('img');
    if (imgClicked && imgClicked.dataset && imgClicked.dataset.full) {
      openModal(imgClicked);
    }
  });

  // Close on overlay click or close button click
  overlay.addEventListener('click', closeModal);
  closeBtn.addEventListener('click', closeModal);

  // Close on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') {
      closeModal();
    }
  });

  // Ensure modal elements are keyboard accessible: trap minimal focus inside modal panel
  modal.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') {
      // find focusable within modal
      const focusable = modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Accessibility: ensure modal is hidden to AT when off
  modal.setAttribute('aria-hidden', 'true');

  // Expose minimal API for debugging if needed (kept lightweight)
  window.gallery = {
    open: function (imgEl) { openModal(imgEl); },
    close: closeModal
  };
})();
