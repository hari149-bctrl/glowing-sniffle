class AdminDashboard {
    constructor() {
        this.currentPage = 1;
        this.totalPages = 1;
        this.users = [];
        this.selectedUsers = new Set();
        this.init();
    }

    async init() {
        await this.checkAdminAuthentication();
        this.attachEventListeners();
        this.loadAdminData();
        this.loadUsers();
    }

    // async checkAdminAuthentication() {
    //     try {
    //         const response = await fetch('/api/admin/session', {
    //             credentials: 'include'
    //         });
            
    //         const data = await response.json();
            
    //         if (!data.success || !data.data.user || !data.data.user.isAdmin) {
    //             window.location.href = '/login?error=admin_access_required';
    //             return;
    //         }
            
    //         console.log('Admin authenticated:', data.data.user);
    //     } catch (error) {
    //         console.error('Admin authentication check failed:', error);
    //         window.location.href = '/login';
    //     }
    // }

    async checkAdminAuthentication() {
        try {
            const response = await fetch('/api/admin/session', {
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (!data.success || !data.data.admin) {
                window.location.href = '/admin/login?error=admin_access_required';
                return;
            }
            
            console.log('Admin authenticated:', data.data.admin);
        } catch (error) {
            console.error('Admin authentication check failed:', error);
            window.location.href = '/admin/login';
        }
    }

    attachEventListeners() {
        // Navigation
        const logoutBtn = document.getElementById('logoutBtn');
        const sidebarItems = document.querySelectorAll('.sidebar-item');
        const closeModal = document.querySelector('.close');

        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Sidebar navigation
        sidebarItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchTab(item.dataset.tab);
            });
        });

        // Modal
        if (closeModal) {
            closeModal.addEventListener('click', () => this.closeModal());
        }

        // User management
        const refreshUsers = document.getElementById('refreshUsers');
        const userSearch = document.getElementById('userSearch');
        const selectAll = document.getElementById('selectAll');
        const applyBulkAction = document.getElementById('applyBulkAction');
        const prevPage = document.getElementById('prevPage');
        const nextPage = document.getElementById('nextPage');

        if (refreshUsers) {
            refreshUsers.addEventListener('click', () => this.loadUsers());
        }

        if (userSearch) {
            userSearch.addEventListener('input', (e) => this.searchUsers(e.target.value));
        }

        if (selectAll) {
            selectAll.addEventListener('change', (e) => this.toggleSelectAll(e.target.checked));
        }

        if (applyBulkAction) {
            applyBulkAction.addEventListener('click', () => this.applyBulkAction());
        }

        if (prevPage) {
            prevPage.addEventListener('click', () => this.previousPage());
        }

        if (nextPage) {
            nextPage.addEventListener('click', () => this.nextPage());
        }

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('userModal');
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    switchTab(tabName) {
        // Update sidebar
        document.querySelectorAll('.sidebar-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Load tab-specific data
        if (tabName === 'users') {
            this.loadUsers();
        } else if (tabName === 'stats') {
            this.loadStatistics();
        }
    }

    async loadAdminData() {
        try {
            const response = await fetch('/api/admin/session', {
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success && data.data.user) {
                const admin = data.data.user;
                document.getElementById('adminName').textContent = 
                    `${admin.firstName} ${admin.lastName}`;
            }
        } catch (error) {
            console.error('Failed to load admin data:', error);
        }
    }

    async loadUsers(page = 1) {
        try {
            const response = await fetch(`/api/admin/users?page=${page}&limit=10`, {
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.users = data.data.users;
                this.currentPage = data.data.currentPage;
                this.totalPages = data.data.totalPages;
                
                this.renderUsersTable();
                this.updatePagination();
                this.updateStats();
            } else {
                Utils.showAlert('Failed to load users', 'error');
            }
        } catch (error) {
            console.error('Failed to load users:', error);
            Utils.showAlert('Network error while loading users', 'error');
        }
    }

    renderUsersTable() {
        const tbody = document.getElementById('usersTableBody');
        tbody.innerHTML = '';

        this.users.forEach(user => {
            const row = this.createUserRow(user);
            tbody.appendChild(row);
        });

        this.updateSelectAllState();
    }

    createUserRow(user) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <input type="checkbox" class="user-checkbox" value="${user._id}" 
                       ${this.selectedUsers.has(user._id) ? 'checked' : ''}>
            </td>
            <td>
                <div class="user-info">
                    <strong>${user.firstName} ${user.lastName}</strong>
                    <small>ID: ${user._id}</small>
                </div>
            </td>
            <td>${user.email}</td>
            <td>
                <span class="status-badge ${user.isBlocked ? 'status-blocked' : 'status-active'}">
                    ${user.isBlocked ? 'Blocked' : 'Active'}
                </span>
            </td>
            <td>
                <i class="fas ${user.isVerified ? 'fa-check-circle verified-badge' : 'fa-times-circle not-verified-badge'}"></i>
            </td>
            <td>${user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}</td>
            <td>${new Date(user.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-view" onclick="adminDashboard.viewUser('${user._id}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                    ${user.isBlocked ? 
                        `<button class="btn-action btn-unblock" onclick="adminDashboard.unblockUser('${user._id}')">
                            <i class="fas fa-unlock"></i> Unblock
                        </button>` :
                        `<button class="btn-action btn-block" onclick="adminDashboard.blockUser('${user._id}')">
                            <i class="fas fa-ban"></i> Block
                        </button>`
                    }
                    <button class="btn-action btn-delete" onclick="adminDashboard.deleteUser('${user._id}')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </td>
        `;

        // Add checkbox event listener
        const checkbox = row.querySelector('.user-checkbox');
        checkbox.addEventListener('change', (e) => {
            this.toggleUserSelection(user._id, e.target.checked);
        });

        return row;
    }

    toggleUserSelection(userId, isSelected) {
        if (isSelected) {
            this.selectedUsers.add(userId);
        } else {
            this.selectedUsers.delete(userId);
        }
        this.updateSelectAllState();
    }

    toggleSelectAll(selectAll) {
        const checkboxes = document.querySelectorAll('.user-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = selectAll;
            this.toggleUserSelection(checkbox.value, selectAll);
        });
    }

    updateSelectAllState() {
        const selectAll = document.getElementById('selectAll');
        const checkboxes = document.querySelectorAll('.user-checkbox');
        const checkedCount = document.querySelectorAll('.user-checkbox:checked').length;
        
        selectAll.checked = checkedCount > 0 && checkedCount === checkboxes.length;
        selectAll.indeterminate = checkedCount > 0 && checkedCount < checkboxes.length;
    }

    async applyBulkAction() {
        const bulkAction = document.getElementById('bulkAction').value;
        const selectedUserIds = Array.from(this.selectedUsers);

        if (!bulkAction || selectedUserIds.length === 0) {
            Utils.showAlert('Please select an action and at least one user', 'error');
            return;
        }

        if (!confirm(`Are you sure you want to ${bulkAction} ${selectedUserIds.length} user(s)?`)) {
            return;
        }

        try {
            const response = await fetch('/api/admin/users/bulk-action', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    action: bulkAction,
                    userIds: selectedUserIds
                })
            });

            const data = await response.json();

            if (data.success) {
                Utils.showAlert(`Successfully ${bulkAction}ed ${selectedUserIds.length} user(s)`, 'success');
                this.selectedUsers.clear();
                this.loadUsers(this.currentPage);
            } else {
                Utils.showAlert(data.message || 'Bulk action failed', 'error');
            }
        } catch (error) {
            console.error('Bulk action error:', error);
            Utils.showAlert('Network error during bulk action', 'error');
        }
    }

    async blockUser(userId) {
        if (!confirm('Are you sure you want to block this user?')) {
            return;
        }

        try {
            const response = await fetch(`/api/admin/users/${userId}/block`, {
                method: 'POST',
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                Utils.showAlert('User blocked successfully', 'success');
                this.loadUsers(this.currentPage);
            } else {
                Utils.showAlert(data.message || 'Failed to block user', 'error');
            }
        } catch (error) {
            console.error('Block user error:', error);
            Utils.showAlert('Network error while blocking user', 'error');
        }
    }

    async unblockUser(userId) {
        if (!confirm('Are you sure you want to unblock this user?')) {
            return;
        }

        try {
            const response = await fetch(`/api/admin/users/${userId}/unblock`, {
                method: 'POST',
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                Utils.showAlert('User unblocked successfully', 'success');
                this.loadUsers(this.currentPage);
            } else {
                Utils.showAlert(data.message || 'Failed to unblock user', 'error');
            }
        } catch (error) {
            console.error('Unblock user error:', error);
            Utils.showAlert('Network error while unblocking user', 'error');
        }
    }

    async deleteUser(userId) {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                Utils.showAlert('User deleted successfully', 'success');
                this.loadUsers(this.currentPage);
            } else {
                Utils.showAlert(data.message || 'Failed to delete user', 'error');
            }
        } catch (error) {
            console.error('Delete user error:', error);
            Utils.showAlert('Network error while deleting user', 'error');
        }
    }

    async viewUser(userId) {
        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                this.showUserModal(data.data.user);
            } else {
                Utils.showAlert('Failed to load user details', 'error');
            }
        } catch (error) {
            console.error('View user error:', error);
            Utils.showAlert('Network error while loading user details', 'error');
        }
    }

    showUserModal(user) {
        const modal = document.getElementById('userModal');
        const userDetails = document.getElementById('userDetails');

        userDetails.innerHTML = `
            <div class="user-detail-grid">
                <div class="detail-item">
                    <label>Name:</label>
                    <span>${user.firstName} ${user.lastName}</span>
                </div>
                <div class="detail-item">
                    <label>Email:</label>
                    <span>${user.email}</span>
                </div>
                <div class="detail-item">
                    <label>User ID:</label>
                    <span>${user._id}</span>
                </div>
                <div class="detail-item">
                    <label>Status:</label>
                    <span class="status-badge ${user.isBlocked ? 'status-blocked' : 'status-active'}">
                        ${user.isBlocked ? 'Blocked' : 'Active'}
                    </span>
                </div>
                <div class="detail-item">
                    <label>Verified:</label>
                    <span>
                        <i class="fas ${user.isVerified ? 'fa-check-circle verified-badge' : 'fa-times-circle not-verified-badge'}"></i>
                        ${user.isVerified ? 'Yes' : 'No'}
                    </span>
                </div>
                <div class="detail-item">
                    <label>Login Method:</label>
                    <span>${user.loginMethod || 'Email'}</span>
                </div>
                <div class="detail-item">
                    <label>Last Login:</label>
                    <span>${user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}</span>
                </div>
                <div class="detail-item">
                    <label>Account Created:</label>
                    <span>${new Date(user.createdAt).toLocaleString()}</span>
                </div>
                <div class="detail-item">
                    <label>Last Updated:</label>
                    <span>${new Date(user.updatedAt).toLocaleString()}</span>
                </div>
            </div>
        `;

        modal.style.display = 'block';
    }

    closeModal() {
        const modal = document.getElementById('userModal');
        modal.style.display = 'none';
    }

    searchUsers(query) {
        const rows = document.querySelectorAll('#usersTableBody tr');
        
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(query.toLowerCase()) ? '' : 'none';
        });
    }

    updatePagination() {
        const pageInfo = document.getElementById('pageInfo');
        const prevPage = document.getElementById('prevPage');
        const nextPage = document.getElementById('nextPage');

        pageInfo.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
        prevPage.disabled = this.currentPage === 1;
        nextPage.disabled = this.currentPage === this.totalPages;
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.loadUsers(this.currentPage - 1);
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.loadUsers(this.currentPage + 1);
        }
    }

    updateStats() {
        const totalUsers = this.users.length;
        const activeUsers = this.users.filter(user => !user.isBlocked).length;
        const blockedUsers = this.users.filter(user => user.isBlocked).length;
        const verifiedUsers = this.users.filter(user => user.isVerified).length;

        document.getElementById('totalUsers').textContent = totalUsers;
        document.getElementById('activeUsers').textContent = activeUsers;
        document.getElementById('blockedUsers').textContent = blockedUsers;
        document.getElementById('verifiedUsers').textContent = verifiedUsers;
    }

    async loadStatistics() {
        // This would load chart data from the server
        console.log('Loading statistics...');
        // Implement chart loading logic here
    }

    async handleLogout() {
        const logoutBtn = document.getElementById('logoutBtn');
        const originalText = logoutBtn.innerHTML;
        
        logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging out...';
        logoutBtn.disabled = true;

        try {
            // Get CSRF token first
            const csrfToken = await CSRFManager.getToken();
            
            const response = await fetch('/api/admin/logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'CSRF-Token': csrfToken  // Add CSRF token header
                },
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                Utils.showAlert('Logged out successfully!', 'success');
                setTimeout(() => {
                    window.location.href = '/admin/login';
                }, 1000);
            } else {
                Utils.showAlert('Logout failed. Please try again.', 'error');
                logoutBtn.innerHTML = originalText;
                logoutBtn.disabled = false;
            }
        } catch (error) {
            console.error('Logout error:', error);
            Utils.showAlert('Network error during logout.', 'error');
            logoutBtn.innerHTML = originalText;
            logoutBtn.disabled = false;
        }
    }
}

// Initialize admin dashboard when DOM is loaded
const adminDashboard = new AdminDashboard();