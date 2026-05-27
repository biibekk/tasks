/**
 * Scroll Observer Module
 * Uses IntersectionObserver to trigger enter/scroll animations.
 */

export function initScrollObserver() {
  const elements = document.querySelectorAll('.animate-on-scroll');
  
  if (elements.length === 0) return;

  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15 // Triggers when 15% of the element is visible
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('appear');
        // Once visible, stop tracking this specific item
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  elements.forEach(element => {
    observer.observe(element);
  });
}
