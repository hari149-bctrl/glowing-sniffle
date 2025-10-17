class AdminLogin {
    constructor() {
        this.csrfToken = '';
        this.init();
    }

    async init() {
        await this.getCSRFToken();
        this.attachEventListeners();
    }

    async getCSRFToken() {
        try {
            this.csrfToken = await CSRFManager.getToken();
            const csrfInput = document.getElementById('csrfToken');
            if (csrfInput) {
                csrfInput.value = this.csrfToken;
            }
        } catch (error) {
            console.error('Failed to get CSRF token:', error);
            Utils.showAlert('Failed to initialize login form. Please refresh the page.', 'error');
        }
    }

    attachEventListeners() {
        const loginForm = document.getElementById('adminLoginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleAdminLogin(e));
        }
    }

    async handleAdminLogin(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        Utils.clearFormErrors(form);
        Utils.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value.trim().toLowerCase(),
            password: form.password.value,
            _csrf: this.csrfToken
        };

        // Basic validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            Utils.showAlert('Please enter a valid admin email address', 'error');
            Utils.setLoading(submitBtn, false);
            return;
        }

        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'CSRF-Token': this.csrfToken
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (data.success) {
                Utils.showAlert('Admin access granted! Redirecting...', 'success');
                
                setTimeout(() => {
                    window.location.href = '/admin/dashboard';
                }, 1000);
            } else {
                Utils.showAlert(data.message || 'Admin login failed', 'error');
                if (data.errors) {
                    Utils.displayFormErrors(form, data.errors);
                }
            }
        } catch (error) {
            console.error('Admin login error:', error);
            Utils.showAlert('Network error. Please try again.', 'error');
        } finally {
            Utils.setLoading(submitBtn, false);
        }
    }
}

// Initialize admin login when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AdminLogin();
});