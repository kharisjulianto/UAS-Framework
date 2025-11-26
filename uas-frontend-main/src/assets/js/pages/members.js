/**
 * Members Management Page Logic
 * Handles CRUD operations for members
 */

// Protect the page - require authentication
AUTH.checkAuth();

// Bootstrap modal instances
let addMemberModal, editMemberModal;

// Initialize page when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
  // Initialize modals
  addMemberModal = new bootstrap.Modal(document.getElementById('addMemberModal'));
  editMemberModal = new bootstrap.Modal(document.getElementById('editMemberModal'));

  // Load members on page load
  loadMembers();

  // Setup form handlers
  setupAddMemberForm();
  setupEditMemberForm();
});

/**
 * Load and display all members
 */
async function loadMembers() {
  const tableBody = document.getElementById('membersTableBody');

  try {
    const response = await api.getMembers();
    // Support multiple backend shapes:
    // { data: { results: [...] } }, { results: [...] }, { data: [...] }, raw array
    const members =
      (Array.isArray(response?.data?.results) && response.data.results) ||
      (Array.isArray(response?.results) && response.results) ||
      (Array.isArray(response?.data) && response.data) ||
      (Array.isArray(response) && response) ||
      [];

    if (members.length === 0) {
      tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">
                        No members found. Click "Add New Member" to get started.
                    </td>
                </tr>
            `;
      return;
    }

    tableBody.innerHTML = members.map(member => createMemberRow(member)).join('');

    // Attach event listeners to action buttons
    attachActionListeners();

  } catch (error) {
    console.error('Error loading members:', error);
    tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    <i class="bx bx-error-circle me-2"></i>
                    Error loading members: ${error.message}
                </td>
            </tr>
        `;
  }
}

/**
 * Create table row HTML for a member
 */
function createMemberRow(member) {
  const joinDate = member.join_date ? new Date(member.join_date).toLocaleDateString() : '-';

  return `
        <tr data-member-id="${member.id}">
            <td>${member.id}</td>
            <td><strong>${member.name}</strong></td>
            <td>${member.email}</td>
            <td>${member.phone || '-'}</td>
            <td>${member.address || '-'}</td>
            <td>${joinDate}</td>
            <td>
                <div class="btn-group btn-group-sm" role="group">
                    <button type="button" class="btn btn-outline-primary edit-btn" data-id="${member.id}" title="Edit">
                        <i class="bx bx-edit"></i>
                    </button>
                    <button type="button" class="btn btn-outline-danger delete-btn" data-id="${member.id}" title="Delete">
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
 * Setup add member form submission
 */
function setupAddMemberForm() {
  const form = document.getElementById('addMemberForm');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Adding...';

    const formData = {
      name: document.getElementById('addName').value,
      email: document.getElementById('addEmail').value,
      phone: document.getElementById('addPhone').value,
      address: document.getElementById('addAddress').value
    };

    try {
      await api.createMember(formData);

      // Close modal and reset form
      addMemberModal.hide();
      form.reset();

      // Reload members table
      await loadMembers();

      // Show success message
      showToast('Success', 'Member added successfully!', 'success');

    } catch (error) {
      console.error('Error adding member:', error);
      showToast('Error', error.message || 'Failed to add member', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

/**
 * Setup edit member form submission
 */
function setupEditMemberForm() {
  const form = document.getElementById('editMemberForm');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Updating...';

    const memberId = document.getElementById('editMemberId').value;
    const formData = {
      name: document.getElementById('editName').value,
      email: document.getElementById('editEmail').value,
      phone: document.getElementById('editPhone').value,
      address: document.getElementById('editAddress').value
    };

    try {
      await api.updateMember(memberId, formData);

      // Close modal
      editMemberModal.hide();

      // Reload members table
      await loadMembers();

      // Show success message
      showToast('Success', 'Member updated successfully!', 'success');

    } catch (error) {
      console.error('Error updating member:', error);
      showToast('Error', error.message || 'Failed to update member', 'error');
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
  const memberId = e.currentTarget.dataset.id;

  try {
    const response = await api.getMember(memberId);
    const member = response.data;

    // Populate edit form
    document.getElementById('editMemberId').value = member.id;
    document.getElementById('editName').value = member.name;
    document.getElementById('editEmail').value = member.email;
    document.getElementById('editPhone').value = member.phone || '';
    document.getElementById('editAddress').value = member.address || '';

    // Show modal
    editMemberModal.show();

  } catch (error) {
    console.error('Error loading member details:', error);
    showToast('Error', error.message || 'Failed to load member details', 'error');
  }
}

/**
 * Handle delete button click
 */
async function handleDeleteClick(e) {
  const memberId = e.currentTarget.dataset.id;
  const row = document.querySelector(`tr[data-member-id="${memberId}"]`);
  const memberName = row.querySelector('td:nth-child(2) strong').textContent;

  if (!confirm(`Are you sure you want to delete member "${memberName}"?`)) {
    return;
  }

  try {
    await api.deleteMember(memberId);

    // Remove row from table
    row.remove();

    // Show success message
    showToast('Success', 'Member deleted successfully!', 'success');

    // Reload if no members left
    const tableBody = document.getElementById('membersTableBody');
    if (tableBody.children.length === 0) {
      await loadMembers();
    }

  } catch (error) {
    console.error('Error deleting member:', error);
    showToast('Error', error.message || 'Failed to delete member', 'error');
  }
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
