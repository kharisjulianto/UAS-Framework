/**
 * Toast Notification System
 * Simple, dependency-free toast notifications for the Library Management System
 */

const Toast = {
  /**
   * Show a toast notification
   * @param {string} message - The message to display
   * @param {string} type - Type of toast: 'success', 'error', 'warning', 'info'
   * @param {number} duration - Duration in milliseconds (default: 3000)
   */
  show(message, type = 'info', duration = 3000) {
    // Create toast container if it doesn't exist
    let container = document.getElementById('toast-container');
    if (!container) {
      container = this.createContainer();
    }

    // Create toast element
    const toast = this.createToast(message, type);
    container.appendChild(toast);

    // Trigger animation
    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    // Auto-remove after duration
    setTimeout(() => {
      this.removeToast(toast);
    }, duration);

    // Add click handler to close
    toast.addEventListener('click', () => {
      this.removeToast(toast);
    });
  },

  /**
   * Create toast container
   */
  createContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
  },

  /**
   * Create a toast element
   */
  createToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    // Icon based on type
    const icons = {
      success: '<i class="bx bx-check-circle"></i>',
      error: '<i class="bx bx-error-circle"></i>',
      warning: '<i class="bx bx-error"></i>',
      info: '<i class="bx bx-info-circle"></i>'
    };

    toast.innerHTML = `
            ${icons[type] || icons.info}
            <span class="toast-message">${message}</span>
            <button class="toast-close" aria-label="Close">
                <i class="bx bx-x"></i>
            </button>
        `;

    return toast;
  },

  /**
   * Remove a toast with animation
   */
  removeToast(toast) {
    toast.classList.remove('show');
    toast.classList.add('hide');

    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  },

  /**
   * Convenience methods
   */
  success(message, duration) {
    this.show(message, 'success', duration);
  },

  error(message, duration) {
    this.show(message, 'error', duration);
  },

  warning(message, duration) {
    this.show(message, 'warning', duration);
  },

  info(message, duration) {
    this.show(message, 'info', duration);
  }
};
