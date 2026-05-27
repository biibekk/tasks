/**
 * Form Handler Module
 * Manages form validations, submission animations, loaders, and success feedback.
 */

export function initFormHandler() {
  const form = document.getElementById('volunteer-form');
  const successMessage = document.getElementById('form-success');
  
  if (!form || !successMessage) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Get input elements
    const nameInput = document.getElementById('vol-name');
    const emailInput = document.getElementById('vol-email');
    const roleInput = document.getElementById('vol-role');
    const messageInput = document.getElementById('vol-message');
    const submitBtn = form.querySelector('button[type="submit"]');

    // Simple validation
    if (!nameInput.value.trim() || !emailInput.value.trim() || !roleInput.value) {
      alert('Please fill out all required fields.');
      return;
    }

    // Set Loading State
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="spinner" width="20" height="20" viewBox="0 0 50 50" style="animation: spin 1s linear infinite; fill: none; stroke: currentColor; stroke-width: 5; stroke-linecap: round; display: inline-block;">
        <circle class="path" cx="25" cy="25" r="20" stroke-dasharray="1, 150" stroke-dashoffset="0"></circle>
      </svg>
      Submitting...
    `;

    // Add inline keyframe for spin if not already styled
    if (!document.getElementById('spin-keyframe')) {
      const style = document.createElement('style');
      style.id = 'spin-keyframe';
      style.innerHTML = `
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
        .spinner circle {
          stroke-dasharray: 90, 150;
          stroke-dashoffset: 0;
          stroke: #ffffff;
        }
      `;
      document.head.appendChild(style);
    }

    // Simulate API request delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Reset button
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalBtnText;

    // Transition form out and success message in
    form.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    form.style.opacity = '0';
    form.style.transform = 'translateY(-10px)';

    setTimeout(() => {
      form.style.display = 'none';
      successMessage.style.display = 'flex';
      
      // Dynamic welcome text based on interest role selected
      const userRole = roleInput.options[roleInput.selectedIndex].text;
      const successText = successMessage.querySelector('p');
      if (successText) {
        successText.innerHTML = `Thank you, <strong>${nameInput.value}</strong>! We've received your application to join as a <strong>${userRole}</strong>. Our team will contact you soon at <strong>${emailInput.value}</strong>.`;
      }
    }, 400);
  });
}
