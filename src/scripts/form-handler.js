/**
 * Form Handler Module
 * Manages form validations, API submissions, loaders, and success feedback.
 */

export function initFormHandler() {
  const form = document.getElementById('volunteer-form');
  const successMessage = document.getElementById('form-success');
  
  if (!form || !successMessage) return;

  // Create an container for dynamic validation errors if not exists
  let errorBanner = form.querySelector('.form-error-banner');
  if (!errorBanner) {
    errorBanner = document.createElement('div');
    errorBanner.className = 'form-error-banner';
    errorBanner.style.display = 'none';
    errorBanner.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
    errorBanner.style.border = '1px solid rgba(239, 68, 68, 0.3)';
    errorBanner.style.color = 'var(--text-primary)';
    errorBanner.style.padding = 'var(--space-sm) var(--space-md)';
    errorBanner.style.borderRadius = 'var(--radius-md)';
    errorBanner.style.marginBottom = 'var(--space-md)';
    errorBanner.style.fontSize = '0.9rem';
    errorBanner.style.textAlign = 'left';
    errorBanner.style.lineHeight = '1.4';
    // Insert at the top of the form (after the header)
    const header = form.querySelector('h3');
    if (header) {
      header.insertAdjacentElement('afterend', errorBanner);
    } else {
      form.insertBefore(errorBanner, form.firstChild);
    }
  }

  // Clear errors when inputs change
  const inputs = form.querySelectorAll('.form-input');
  inputs.forEach(input => {
    input.addEventListener('input', () => {
      errorBanner.style.display = 'none';
      input.style.borderColor = 'var(--border)';
      input.style.boxShadow = 'none';
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Get input elements
    const nameInput = document.getElementById('vol-name');
    const emailInput = document.getElementById('vol-email');
    const roleInput = document.getElementById('vol-role');
    const messageInput = document.getElementById('vol-message');
    const submitBtn = form.querySelector('button[type="submit"]');

    // Reset styles
    inputs.forEach(i => {
      i.style.borderColor = 'var(--border)';
      i.style.boxShadow = 'none';
    });
    errorBanner.style.display = 'none';

    // 1. Client-Side Validations
    let hasError = false;
    let errorMsgs = [];

    if (!nameInput.value.trim()) {
      nameInput.style.borderColor = '#ef4444';
      errorMsgs.push('Please enter your full name.');
      hasError = true;
    }

    if (!emailInput.value.trim()) {
      emailInput.style.borderColor = '#ef4444';
      errorMsgs.push('Please enter your email address.');
      hasError = true;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailInput.value.trim())) {
        emailInput.style.borderColor = '#ef4444';
        errorMsgs.push('Please enter a valid email address.');
        hasError = true;
      }
    }

    if (!roleInput.value) {
      roleInput.style.borderColor = '#ef4444';
      errorMsgs.push('Please select a role to join.');
      hasError = true;
    }

    if (hasError) {
      errorBanner.innerHTML = `<strong>Submission Error:</strong><br>${errorMsgs.join('<br>')}`;
      errorBanner.style.display = 'block';
      errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    // Set Loading State on Button
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="spinner" width="20" height="20" viewBox="0 0 50 50" style="animation: spin 1s linear infinite; fill: none; stroke: currentColor; stroke-width: 5; stroke-linecap: round; display: inline-block; vertical-align: middle; margin-right: 8px;">
        <circle class="path" cx="25" cy="25" r="20" stroke-dasharray="1, 150" stroke-dashoffset="0"></circle>
      </svg>
      Submitting...
    `;

    // Ensure spin animation stylesheet is present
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
          stroke: currentColor;
        }
      `;
      document.head.appendChild(style);
    }

    try {
      // Send real POST request to the API
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          role: roleInput.value,
          message: messageInput.value.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Server submission failed.');
      }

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

    } catch (error) {
      console.error('Submission Error:', error);
      errorBanner.innerHTML = `<strong>Server Error:</strong> ${error.message}`;
      errorBanner.style.display = 'block';
    } finally {
      // Reset button loading state
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

