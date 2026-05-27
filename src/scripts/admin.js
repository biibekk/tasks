/**
 * Admin Panel Controller
 * Handles authentication, fetching registrations, dynamic search/filter, records deletion, and stats visualization.
 */

import { initThemeToggle } from './theme-toggle.js';

// Application State
let token = sessionStorage.getItem('adminToken') || null;
let allSubmissions = [];
let submissionIdToDelete = null;

document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme switching
  initThemeToggle();

  // DOM Elements
  const loginSection = document.getElementById('login-section');
  const dashboardSection = document.getElementById('dashboard-section');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const logoutBtn = document.getElementById('logout-btn');
  
  const searchInput = document.getElementById('filter-search');
  const roleFilter = document.getElementById('filter-role');
  const resetFiltersBtn = document.getElementById('btn-reset-filters');
  
  // Modal Elements
  const deleteModal = document.getElementById('delete-modal');
  const deleteCancelBtn = document.getElementById('btn-delete-cancel');
  const deleteConfirmBtn = document.getElementById('btn-delete-confirm');

  // Check login state
  updateAuthViews();

  // Login Form Submission
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const usernameInput = document.getElementById('login-username');
      const passwordInput = document.getElementById('login-password');
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      
      const originalText = submitBtn.innerText;
      submitBtn.disabled = true;
      submitBtn.innerText = 'Verifying...';
      loginError.style.display = 'none';

      try {
        const response = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: usernameInput.value,
            password: passwordInput.value
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Authentication failed.');
        }

        // Store token in session storage
        token = data.token;
        sessionStorage.setItem('adminToken', token);
        sessionStorage.setItem('adminUser', data.admin.username);

        // Transition views
        updateAuthViews();
        usernameInput.value = '';
        passwordInput.value = '';

      } catch (err) {
        console.error('Login error:', err);
        loginError.innerText = err.message;
        loginError.style.display = 'block';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = originalText;
      }
    });
  }

  // Logout Button
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logout();
    });
  }

  // Live Filtering & Searching
  if (searchInput) {
    searchInput.addEventListener('input', () => filterAndRenderSubmissions());
  }
  if (roleFilter) {
    roleFilter.addEventListener('change', () => filterAndRenderSubmissions());
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      searchInput.value = '';
      roleFilter.value = 'all';
      filterAndRenderSubmissions();
    });
  }

  // Modal Cancel Click
  if (deleteCancelBtn) {
    deleteCancelBtn.addEventListener('click', () => {
      closeDeleteModal();
    });
  }

  // Modal Confirm Click (Trigger API delete)
  if (deleteConfirmBtn) {
    deleteConfirmBtn.addEventListener('click', async () => {
      if (!submissionIdToDelete) return;

      const originalText = deleteConfirmBtn.innerText;
      deleteConfirmBtn.disabled = true;
      deleteConfirmBtn.innerText = 'Deleting...';

      try {
        const response = await fetch(`/api/admin/submissions/${submissionIdToDelete}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to delete record.');
        }

        // Remove from local array state and refresh
        allSubmissions = allSubmissions.filter(sub => sub.id !== submissionIdToDelete);
        closeDeleteModal();
        
        // Update stats and redraw UI
        calculateStats(allSubmissions);
        filterAndRenderSubmissions();

      } catch (err) {
        console.error('Delete API error:', err);
        alert(`Error: ${err.message}`);
      } finally {
        deleteConfirmBtn.disabled = false;
        deleteConfirmBtn.innerText = originalText;
      }
    });
  }

  // Manage views visibility based on session token
  function updateAuthViews() {
    if (token) {
      if (loginSection) loginSection.style.display = 'none';
      if (dashboardSection) dashboardSection.style.display = 'block';
      if (logoutBtn) logoutBtn.style.display = 'block';
      fetchSubmissions();
    } else {
      if (loginSection) loginSection.style.display = 'flex';
      if (dashboardSection) dashboardSection.style.display = 'none';
      if (logoutBtn) logoutBtn.style.display = 'none';
      allSubmissions = [];
    }
  }

  // Logout session cleanup
  function logout() {
    token = null;
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('adminUser');
    updateAuthViews();
  }

  // Fetch registrations from API
  async function fetchSubmissions() {
    try {
      const response = await fetch('/api/admin/submissions', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        // Token expired or invalid
        if (response.status === 401 || response.status === 403) {
          logout();
          alert('Your session has expired. Please log in again.');
          return;
        }
        throw new Error(data.error || 'Failed to load records.');
      }

      allSubmissions = data;
      calculateStats(allSubmissions);
      filterAndRenderSubmissions();

    } catch (err) {
      console.error('Fetch error:', err);
      alert(`Failed to fetch submissions: ${err.message}`);
    }
  }

  // Calculate metrics stats and draw SVG charts
  function calculateStats(submissions) {
    const total = submissions.length;
    const students = submissions.filter(s => s.role === 'student').length;
    const mentors = submissions.filter(s => s.role === 'mentor').length;
    const volunteers = submissions.filter(s => s.role === 'volunteer').length;

    // Set UI values
    document.getElementById('val-total').innerText = total;
    document.getElementById('val-students').innerText = students;
    document.getElementById('val-mentors').innerText = mentors;
    document.getElementById('val-volunteers').innerText = volunteers;

    // Render visual Chart
    renderChart(students, mentors, volunteers);
  }

  // Render a responsive visual SVG Chart representing role distribution
  function renderChart(students, mentors, volunteers) {
    const wrapper = document.getElementById('chart-wrapper');
    if (!wrapper) return;

    const total = students + mentors + volunteers;
    
    if (total === 0) {
      wrapper.innerHTML = `<span style="color: var(--text-muted); font-size: 0.9rem;">No data available to visualize.</span>`;
      return;
    }

    // SVG Bar Chart Dimensions
    const svgWidth = 400;
    const svgHeight = 200;
    const padding = { top: 20, right: 30, bottom: 40, left: 50 };
    
    // Math scales
    const maxVal = Math.max(students, mentors, volunteers, 5); // Minimum cap of 5 for scaling
    const chartContentHeight = svgHeight - padding.top - padding.bottom;
    const chartContentWidth = svgWidth - padding.left - padding.right;
    
    const scaleY = (val) => chartContentHeight - (val / maxVal) * chartContentHeight;
    const scaleHeight = (val) => (val / maxVal) * chartContentHeight;

    const rolesData = [
      { key: 'students', label: 'Students', count: students, color: '#6366f1' },
      { key: 'mentors', label: 'Mentors', count: mentors, color: '#ec4899' },
      { key: 'volunteers', label: 'Volunteers', count: volunteers, color: '#f59e0b' }
    ];

    const barWidth = 60;
    const gap = 30;

    let barsHTML = '';
    let gridLinesHTML = '';
    let axisHTML = '';

    // Draw horizontal grid lines
    const gridDivisions = 4;
    for (let i = 0; i <= gridDivisions; i++) {
      const val = Math.round((maxVal / gridDivisions) * i);
      const y = padding.top + scaleY(val);
      gridLinesHTML += `
        <line x1="${padding.left}" y1="${y}" x2="${svgWidth - padding.right}" y2="${y}" stroke="var(--border)" stroke-width="1" stroke-dasharray="4,4" />
        <text x="${padding.left - 10}" y="${y + 4}" fill="var(--text-secondary)" font-size="10" text-anchor="end" font-family="var(--font-sans)">${val}</text>
      `;
    }

    // Generate bar drawings
    rolesData.forEach((role, idx) => {
      const x = padding.left + gap + idx * (barWidth + gap);
      const y = padding.top + scaleY(role.count);
      const h = scaleHeight(role.count);
      
      // Prevent rendering 0 height bars incorrectly
      const renderedHeight = h > 0 ? h : 2;
      const renderedY = h > 0 ? y : padding.top + chartContentHeight - 2;

      barsHTML += `
        <g class="chart-group">
          <!-- Main Bar -->
          <rect 
            class="chart-bar" 
            x="${x}" 
            y="${renderedY}" 
            width="${barWidth}" 
            height="${renderedHeight}" 
            fill="${role.color}" 
            rx="4"
            style="transform-origin: ${x + barWidth/2}px ${padding.top + chartContentHeight}px;"
          />
          <!-- Value Label over bar -->
          <text 
            x="${x + barWidth / 2}" 
            y="${renderedY - 8}" 
            fill="var(--text-primary)" 
            font-size="12" 
            font-weight="600" 
            text-anchor="middle"
            font-family="var(--font-sans)"
          >${role.count}</text>
          
          <!-- Category X Axis Label -->
          <text 
            x="${x + barWidth / 2}" 
            y="${svgHeight - padding.bottom + 20}" 
            fill="var(--text-secondary)" 
            font-size="11" 
            font-weight="500" 
            text-anchor="middle"
            font-family="var(--font-sans)"
          >${role.label}</text>
        </g>
      `;
    });

    // Draw baseline axis
    axisHTML += `
      <line x1="${padding.left}" y1="${svgHeight - padding.bottom}" x2="${svgWidth - padding.right}" y2="${svgHeight - padding.bottom}" stroke="var(--border)" stroke-width="1" />
    `;

    wrapper.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${svgWidth} ${svgHeight}" style="width: 100%; height: auto;">
        ${gridLinesHTML}
        ${barsHTML}
        ${axisHTML}
      </svg>
    `;
  }

  // Filter applicant lists by Search Term & Dropdown Option
  function filterAndRenderSubmissions() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedRole = roleFilter.value;

    const filtered = allSubmissions.filter(sub => {
      // 1. Role Filter
      const matchesRole = selectedRole === 'all' || sub.role === selectedRole;
      
      // 2. Search Filter (name or email or message)
      const matchesSearch = 
        sub.name.toLowerCase().includes(searchTerm) || 
        sub.email.toLowerCase().includes(searchTerm) || 
        (sub.message && sub.message.toLowerCase().includes(searchTerm));

      return matchesRole && matchesSearch;
    });

    renderTable(filtered);
  }

  // Populate HTML Table rows dynamically
  function renderTable(submissions) {
    const tbody = document.getElementById('table-body');
    const emptyState = document.getElementById('table-empty');
    const tableElement = document.getElementById('submissions-table');
    const countLabel = document.getElementById('filtered-count');

    if (!tbody) return;

    // Update count labels
    countLabel.innerText = `Showing ${submissions.length} of ${allSubmissions.length} entries`;

    // Toggle Empty state view
    if (submissions.length === 0) {
      tbody.innerHTML = '';
      if (tableElement) tableElement.style.display = 'none';
      if (emptyState) emptyState.style.display = 'flex';
      return;
    }

    if (tableElement) tableElement.style.display = 'table';
    if (emptyState) emptyState.style.display = 'none';

    tbody.innerHTML = submissions.map(sub => {
      // Format Date string
      const date = new Date(sub.created_at);
      const formattedDate = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // Role tag class
      const badgeClass = `badge-role badge-${sub.role}`;

      // Message display helper
      const messageContent = sub.message 
        ? `<div class="message-text">${escapeHTML(sub.message)}</div>`
        : `<span class="message-empty">No message provided</span>`;

      return `
        <tr id="row-${sub.id}">
          <td>
            <div class="applicant-info">
              <span class="applicant-name">${escapeHTML(sub.name)}</span>
              <span class="applicant-email">${escapeHTML(sub.email)}</span>
            </div>
          </td>
          <td>
            <span class="${badgeClass}">${sub.role}</span>
          </td>
          <td>${messageContent}</td>
          <td>
            <span class="applied-date">${formattedDate}</span>
          </td>
          <td>
            <button class="btn-delete" data-id="${sub.id}" data-name="${escapeHTML(sub.name)}" data-email="${escapeHTML(sub.email)}" title="Delete Registration">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
              </svg>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach Event Listeners to individual delete buttons
    tbody.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        const email = btn.getAttribute('data-email');
        
        openDeleteModal(id, name, email);
      });
    });
  }

  // HTML Escaper for security/XSS prevention
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Open modal window
  function openDeleteModal(id, name, email) {
    submissionIdToDelete = id;
    const preview = document.getElementById('delete-preview');
    if (preview) {
      preview.innerHTML = `<strong>${name}</strong><span>${email}</span>`;
    }
    if (deleteModal) {
      deleteModal.style.display = 'flex';
    }
  }

  // Close modal window
  function closeDeleteModal() {
    submissionIdToDelete = null;
    if (deleteModal) {
      deleteModal.style.display = 'none';
    }
  }
});
