/**
 * Main Application Bootstrap Script
 */

import { initThemeToggle } from './theme-toggle.js';
import { initScrollObserver } from './scroll-observer.js';
import { initFormHandler } from './form-handler.js';

document.addEventListener('DOMContentLoaded', () => {
  // Initialize modular controllers
  initThemeToggle();
  initScrollObserver();
  initFormHandler();

  // Mobile menu toggle logic
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      mobileToggle.classList.toggle('active');
      navMenu.classList.toggle('active');
    });

    // Close menu when a link is clicked
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileToggle.classList.remove('active');
        navMenu.classList.remove('active');
      });
    });
  }

  // Header scroll styling indicator
  const header = document.querySelector('header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        header.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.1)';
        header.style.padding = '5px 0';
      } else {
        header.style.boxShadow = '0 4px 30px var(--glass-shadow)';
        header.style.padding = '0';
      }
    });
  }
});
