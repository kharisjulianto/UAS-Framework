/**
 * Dashboard Page Logic
 * Loads and displays library statistics
 */

// Simple token check - API client handles 401 auto-logout
AUTH.checkAuth();

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', function () {
    loadDashboardStats();
});

/**
 * Load all dashboard statistics
 */
async function loadDashboardStats() {
    try {
        // Load books and members data in parallel
        const [booksResponse, membersResponse] = await Promise.all([
            api.getBooks(),
            api.getMembers()
        ]);

        // Update books statistics
        if (booksResponse) {
            const books =
                (Array.isArray(booksResponse?.data?.results) && booksResponse.data.results) ||
                (Array.isArray(booksResponse?.results) && booksResponse.results) ||
                (Array.isArray(booksResponse?.data) && booksResponse.data) ||
                (Array.isArray(booksResponse) && booksResponse) ||
                [];
            const totalBooks = books.length;
            const availableBooks = books.filter(book => book.status === 'available').length;
            const borrowedBooks = books.filter(book => book.status === 'borrowed').length;

            updateStat('totalBooks', totalBooks);
            updateStat('availableBooks', availableBooks);
            updateStat('borrowedBooks', borrowedBooks);
        }

        // Update members statistics
        if (membersResponse) {
            const members =
                (Array.isArray(membersResponse?.data?.results) && membersResponse.data.results) ||
                (Array.isArray(membersResponse?.results) && membersResponse.results) ||
                (Array.isArray(membersResponse?.data) && membersResponse.data) ||
                (Array.isArray(membersResponse) && membersResponse) ||
                [];
            const totalMembers = members.length;

            updateStat('totalMembers', totalMembers);
        }

        // Update API status
        updateAPIStatus(true);

    } catch (error) {
        console.error('Error loading dashboard statistics:', error);

        // Show error state
        updateStat('totalBooks', 'Error');
        updateStat('availableBooks', 'Error');
        updateStat('borrowedBooks', 'Error');
        updateStat('totalMembers', 'Error');

        updateAPIStatus(false);

        // Show toast notification
        if (typeof Toast !== 'undefined') {
            Toast.error('Failed to load dashboard statistics. Please check your API connection.');
        }
    }
}

/**
 * Update a statistic element
 * @param {string} elementId - The ID of the element to update
 * @param {number|string} value - The value to display
 */
function updateStat(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
    }
}

/**
 * Update API status indicator
 * @param {boolean} isConnected - Whether the API is connected
 */
function updateAPIStatus(isConnected) {
    const statusElement = document.getElementById('apiStatus');
    if (statusElement) {
        if (isConnected) {
            statusElement.innerHTML = '<i class="bx bx-check me-1"></i>Connected';
            statusElement.className = 'badge bg-success';
        } else {
            statusElement.innerHTML = '<i class="bx bx-x me-1"></i>Disconnected';
            statusElement.className = 'badge bg-danger';
        }
    }
}
