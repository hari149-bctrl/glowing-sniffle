class ForgotPassword {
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
            Utils.showAlert('Failed to initialize form. Please refresh the page.', 'error');
        }
    }

    attachEventListeners() {
        const form = document.getElementById('forgotPasswordForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleForgotPassword(e));
        }
    }

    async handleForgotPassword(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        Utils.clearFormErrors(form);
        Utils.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value.trim().toLowerCase(),
            _csrf: this.csrfToken
        };

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            Utils.showAlert('Please enter a valid email address', 'error');
            Utils.setLoading(submitBtn, false);
            return;
        }

        try {
            const response = await fetch('/api/auth/forgot-password', {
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
                Utils.showAlert('If an account exists with this email, a reset code has been sent.', 'success');
                
                // Redirect to OTP verification page
                setTimeout(() => {
                    window.location.href = `/verify-otp?email=${encodeURIComponent(formData.email)}&type=reset`;
                }, 2000);
            } else {
                Utils.showAlert(data.message || 'Failed to send reset code', 'error');
                if (data.errors) {
                    Utils.displayFormErrors(form, data.errors);
                }
            }
        } catch (error) {
            console.error('Forgot password error:', error);
            Utils.showAlert('Network error. Please try again.', 'error');
        } finally {
            Utils.setLoading(submitBtn, false);
        }
    }
}

// Initialize forgot password when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ForgotPassword();
});