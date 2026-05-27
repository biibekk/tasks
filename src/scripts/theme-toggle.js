/**
 * Theme Toggle Module
 * Handles Light/Dark modes and synchronizes with localStorage & system preferences.
 */

export function initThemeToggle() {
  const themeBtn = document.getElementById('theme-toggle-btn');
  if (!themeBtn) return;

  // Retrieve theme preference or default to system preference
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', initialTheme);

  // Toggle Theme Click Event
  themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Add dynamic animation scale effect
    themeBtn.style.transform = 'scale(0.9) rotate(20deg)';
    setTimeout(() => {
      themeBtn.style.transform = '';
    }, 150);
  });
}
