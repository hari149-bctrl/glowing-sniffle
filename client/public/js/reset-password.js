class ResetPassword {
    constructor() {
        this.csrfToken = '';
        this.init();
    }

    async init() {
        await this.getCSRFToken();
        this.setupURLParams();
        this.attachEventListeners();
        this.setupPasswordValidation();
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

    setupURLParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const email = urlParams.get('email');
        const otp = urlParams.get('otp');
        const verified = urlParams.get('verified');

        console.log('URL Parameters:', { email, otp, verified });

        if (email && otp && verified) {
            document.getElementById('email').value = email;
            document.getElementById('otp').value = otp;
            console.log('Reset password parameters set successfully');
        } else {
            console.error('Missing reset password parameters:', { email, otp, verified });
            Utils.showAlert('Invalid reset link. Please request a new password reset.', 'error');
            setTimeout(() => {
                window.location.href = '/forgot-password';
            }, 3000);
        }
    }

    attachEventListeners() {
        const form = document.getElementById('resetPasswordForm');
        const passwordInput = document.getElementById('newPassword');
        const confirmPasswordInput = document.getElementById('confirmPassword');

        if (form) {
            form.addEventListener('submit', (e) => this.handleResetPassword(e));
        }

        if (passwordInput) {
            passwordInput.addEventListener('input', () => this.validatePassword());
        }

        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('input', () => this.validatePasswordMatch());
        }
    }

    setupPasswordValidation() {
        this.validatePassword();
    }

    validatePassword() {
        const password = document.getElementById('newPassword').value;
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[@$!%*?&]/.test(password)
        };

        // Update requirement indicators
        Object.keys(requirements).forEach(key => {
            const element = document.getElementById(key);
            if (element) {
                if (requirements[key]) {
                    element.classList.add('valid');
                } else {
                    element.classList.remove('valid');
                }
            }
        });

        // Update input styling
        const passwordInput = document.getElementById('newPassword');
        if (password.length === 0) {
            passwordInput.classList.remove('valid', 'invalid');
        } else if (Object.values(requirements).every(req => req)) {
            passwordInput.classList.add('valid');
            passwordInput.classList.remove('invalid');
        } else {
            passwordInput.classList.add('invalid');
            passwordInput.classList.remove('valid');
        }

        this.validatePasswordMatch();
    }

    validatePasswordMatch() {
        const password = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const confirmInput = document.getElementById('confirmPassword');
        const errorElement = document.getElementById('confirmPasswordError');

        if (confirmPassword.length === 0) {
            confirmInput.classList.remove('valid', 'invalid');
            errorElement.classList.remove('show');
            return;
        }

        if (password === confirmPassword && password.length > 0) {
            confirmInput.classList.add('valid');
            confirmInput.classList.remove('invalid');
            errorElement.classList.remove('show');
        } else {
            confirmInput.classList.add('invalid');
            confirmInput.classList.remove('valid');
            errorElement.textContent = 'Passwords do not match';
            errorElement.classList.add('show');
        }
    }

    validateForm() {
        let isValid = true;
        Utils.clearFormErrors(document.getElementById('resetPasswordForm'));

        const password = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;

        if (!password) {
            this.showFieldError('newPassword', 'New password is required');
            isValid = false;
        } else if (password.length < 8) {
            this.showFieldError('newPassword', 'Password must be at least 8 characters long');
            isValid = false;
        } else if (!passwordRegex.test(password)) {
            this.showFieldError('newPassword', 'Password must contain uppercase, lowercase, number, and special character');
            isValid = false;
        }

        if (!confirmPassword) {
            this.showFieldError('confirmPassword', 'Please confirm your password');
            isValid = false;
        } else if (password !== confirmPassword) {
            this.showFieldError('confirmPassword', 'Passwords do not match');
            isValid = false;
        }

        return isValid;
    }

    async handleResetPassword(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        Utils.clearFormErrors(form);

        if (!this.validateForm()) {
            return;
        }

        Utils.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value,
            otp: form.otp.value,
            newPassword: form.newPassword.value,
            _csrf: this.csrfToken
        };

        try {
            const response = await fetch('/api/auth/reset-password', {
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
                Utils.showAlert('Password reset successfully! Redirecting to login...', 'success');
                
                setTimeout(() => {
                    window.location.href = '/login?reset=true';
                }, 2000);
            } else {
                Utils.showAlert(data.message || 'Password reset failed', 'error');
                if (data.errors) {
                    Utils.displayFormErrors(form, data.errors);
                }
            }
        } catch (error) {
            console.error('Reset password error:', error);
            Utils.showAlert('Network error. Please try again.', 'error');
        } finally {
            Utils.setLoading(submitBtn, false);
        }
    }

    showFieldError(fieldName, message) {
        const errorElement = document.getElementById(`${fieldName}Error`);
        const inputElement = document.getElementById(fieldName);
        
        if (errorElement && inputElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
            inputElement.classList.add('invalid');
            inputElement.focus();
        }
    }
}

// Initialize reset password when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ResetPassword();
});