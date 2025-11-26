/**
 * Books Management Page Logic
 * Handles CRUD operations for books
 */

// Protect the page - require authentication
AUTH.checkAuth();

// Bootstrap modal instances
let addBookModal, editBookModal, borrowBookModal;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
  // Initialize modals
  addBookModal = new bootstrap.Modal(document.getElementById('addBookModal'));
  editBookModal = new bootstrap.Modal(document.getElementById('editBookModal'));
  borrowBookModal = new bootstrap.Modal(document.getElementById('borrowBookModal'));

  // Setup forms
  setupAddBookForm();
  setupEditBookForm();
  setupBorrowBookForm();

  // Load books
  loadBooks();
});

/**
 * Load and display all books
 */
async function loadBooks() {
  const tableBody = document.getElementById('booksTableBody');

  try {
    const response = await api.getBooks();
    // Support multiple possible backend response shapes:
    // { data: { results: [...] } }
    // { results: [...] }
    // { data: [...] }
    // [ ... ] (raw array)
    const books =
      (Array.isArray(response?.data?.results) && response.data.results) ||
      (Array.isArray(response?.results) && response.results) ||
      (Array.isArray(response?.data) && response.data) ||
      (Array.isArray(response) && response) ||
      [];

    if (books.length === 0) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">
                        No books found. Click "Add New Book" to get started.
                    </td>
                </tr>
            `;
      return;
    }

    tableBody.innerHTML = books.map(book => createBookRow(book)).join('');

    // Attach event listeners to action buttons
    attachActionListeners();

  } catch (error) {
    console.error('Error loading books:', error);
    tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    <i class="bx bx-error-circle me-2"></i>
                    Error loading books: ${error.message}
                </td>
            </tr>
        `;
  }
}

/**
 * Create table row HTML for a book
 */
function createBookRow(book) {
  const statusBadge = book.status === 'available'
    ? '<span class="badge bg-success">Available</span>'
    : '<span class="badge bg-warning">Borrowed</span>';

  const borrowerInfo = book.borrower
    ? `Member ID: ${book.borrower}`
    : '<span class="text-muted">-</span>';

  const actionButton = book.status === 'available'
    ? `<button type="button" class="btn btn-outline-success borrow-btn" data-id="${book.id}" data-title="${book.title}" title="Borrow">
               <i class="bx bx-user-plus"></i>
           </button>`
    : `<button type="button" class="btn btn-outline-info return-btn" data-id="${book.id}" data-title="${book.title}" title="Return">
                <i class="bx bx-revision"></i>
            </button>`;

  return `
        <tr data-book-id="${book.id}">
            <td>${book.id}</td>
            <td><strong>${book.title}</strong></td>
            <td>${book.author}</td>
            <td>${book.published_year}</td>
            <td>${statusBadge}</td>
            <td>${borrowerInfo}</td>
            <td>
                <div class="btn-group btn-group-sm" role="group">
                    ${actionButton}
                    <button type="button" class="btn btn-outline-primary edit-btn" data-id="${book.id}" title="Edit">
                        <i class="bx bx-edit"></i>
                    </button>
                    <button type="button" class="btn btn-outline-danger delete-btn" data-id="${book.id}" title="Delete">
                        <i class="bx bx-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

/**
 * Attach event listeners to edit and delete buttons
 */
function attachActionListeners() {
  // Borrow buttons
  document.querySelectorAll('.borrow-btn').forEach(btn => {
    btn.addEventListener('click', handleBorrowClick);
  });

  // Return buttons
  document.querySelectorAll('.return-btn').forEach(btn => {
    btn.addEventListener('click', handleReturnClick);
  });

  // Edit buttons
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', handleEditClick);
  });

  // Delete buttons
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', handleDeleteClick);
  });
}

/**
 * Setup add book form submission
 */
function setupAddBookForm() {
  const form = document.getElementById('addBookForm');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Adding...';

    const formData = {
      title: document.getElementById('addTitle').value,
      author: document.getElementById('addAuthor').value,
      published_year: parseInt(document.getElementById('addPublishedYear').value)
    };

    try {
      await api.createBook(formData);

      // Close modal and reset form
      addBookModal.hide();
      form.reset();

      // Reload books table
      await loadBooks();

      // Show success message
      showToast('Success', 'Book added successfully!', 'success');

    } catch (error) {
      console.error('Error adding book:', error);
      showToast('Error', error.message || 'Failed to add book', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

/**
 * Setup edit book form submission
 */
function setupEditBookForm() {
  const form = document.getElementById('editBookForm');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Updating...';

    const bookId = document.getElementById('editBookId').value;
    const formData = {
      title: document.getElementById('editTitle').value,
      author: document.getElementById('editAuthor').value,
      published_year: parseInt(document.getElementById('editPublishedYear').value)
    };

    try {
      await api.updateBook(bookId, formData);

      // Close modal
      editBookModal.hide();

      // Reload books table
      await loadBooks();

      // Show success message
      showToast('Success', 'Book updated successfully!', 'success');

    } catch (error) {
      console.error('Error updating book:', error);
      showToast('Error', error.message || 'Failed to update book', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

/**
 * Handle edit button click
 */
async function handleEditClick(e) {
  const bookId = e.currentTarget.dataset.id;

  try {
    const response = await api.getBook(bookId);
    const book = response.data;

    // Populate edit form
    document.getElementById('editBookId').value = book.id;
    document.getElementById('editTitle').value = book.title;
    document.getElementById('editAuthor').value = book.author;
    document.getElementById('editPublishedYear').value = book.published_year;

    // Show modal
    editBookModal.show();

  } catch (error) {
    console.error('Error loading book details:', error);
    showToast('Error', error.message || 'Failed to load book details', 'error');
  }
}

/**
 * Handle the return action
 */
async function handleReturnClick(e) {
  const bookId = e.currentTarget.dataset.id;
  const bookTitle = e.currentTarget.dataset.title;

  if (!confirm(`Are you sure you want to return "${bookTitle}"?`)) {
    return;
  }

  try {
    await api.returnBook(bookId);
    showToast('Success', 'Book returned successfully!', 'success');
    loadBooks(); // Reload the list
  } catch (error) {
    console.error('Return error:', error);
    showToast('Error', error.message || 'Failed to return book', 'error');
  }
}

/**
 * Handle the delete action
 */
async function handleDeleteClick(e) {
  const bookId = e.currentTarget.dataset.id;
  const bookTitle = e.currentTarget.dataset.title;

  if (!confirm(`Are you sure you want to delete "${bookTitle}"?`)) {
    return;
  }

  try {
    await api.deleteBook(bookId);
    showToast('Success', 'Book deleted successfully!', 'success');
    loadBooks(); // Reload the list
  } catch (error) {
    console.error('Delete error:', error);
    showToast('Error', error.message || 'Failed to delete book', 'error');
  }
}

/**
 * Handle the borrow action
 */
function handleBorrowClick(e) {
  const bookId = e.currentTarget.dataset.id;
  const bookTitle = e.currentTarget.dataset.title;

  // Store the selected book info
  document.getElementById('borrowBookId').value = bookId;
  document.getElementById('borrowBookTitle').innerText = bookTitle;

  // Load members to populate the dropdown
  loadMembersForBorrow();

  // Show the borrow modal
  const modal = bootstrap.Modal.getInstance(document.getElementById('borrowBookModal')) || new bootstrap.Modal(document.getElementById('borrowBookModal'));
  modal.show();
}

/**
 * Load members for borrow dropdown
 */
async function loadMembersForBorrow() {
  const memberSelect = document.getElementById('borrowMemberId');
  memberSelect.innerHTML = '<option value="">Loading...</option>';

  try {
    const response = await api.getMembers();
    const members =
      (Array.isArray(response?.data?.results) && response.data.results) ||
      (Array.isArray(response?.results) && response.results) ||
      (Array.isArray(response?.data) && response.data) ||
      (Array.isArray(response) && response) ||
      [];

    if (members.length > 0) {
      memberSelect.innerHTML = '<option value="">-- Select a Member --</option>';
      members.forEach(member => {
        const option = document.createElement('option');
        option.value = member.id;
        // Support either first_name/last_name or single name field
        const displayName = member.first_name && member.last_name
          ? `${member.first_name} ${member.last_name}`
          : (member.name || `Member ${member.id}`);
        option.textContent = `${displayName} (${member.email || 'no-email'})`;
        memberSelect.appendChild(option);
      });
    } else {
      memberSelect.innerHTML = '<option value="">No members available</option>';
    }
  } catch (error) {
    console.error('Error loading members:', error);
    memberSelect.innerHTML = '<option value="">Error loading members</option>';
  }
}

/**
 * Setup the borrow book form submission
 */
function setupBorrowBookForm() {
  const borrowForm = document.getElementById('borrowBookForm');
  borrowForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const bookId = document.getElementById('borrowBookId').value;
    const memberId = document.getElementById('borrowMemberId').value;

    if (!memberId) {
      showToast('Warning', 'Please select a member', 'warning');
      return;
    }

    const submitBtn = borrowForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';

    try {
      await api.borrowBook(bookId, memberId);
      showToast('Success', 'Book borrowed successfully!', 'success');

      // Hide modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('borrowBookModal'));
      modal.hide();

      // Reset form
      borrowForm.reset();

      // Reload books list to reflect updated status
      loadBooks();
    } catch (error) {
      console.error('Borrow error:', error);
      showToast('Error', error.message || 'Failed to borrow book', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Borrow Book';
    }
  });
}

/**
 * Show toast notification
 */
function showToast(title, message, type = 'info') {
  if (typeof Toast !== 'undefined') {
    Toast.show(`<strong>${title}</strong>: ${message}`, type);
  } else {
    alert(`${title}: ${message}`);
  }
}
