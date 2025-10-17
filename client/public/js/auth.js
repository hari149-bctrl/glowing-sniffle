class Auth {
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
            const response = await fetch('/api/auth/csrf-token', {
                credentials: 'include'
            });
            const data = await response.json();
            
            if (data.success) {
                this.csrfToken = data.csrfToken;
                const csrfInput = document.getElementById('csrfToken');
                if (csrfInput) {
                    csrfInput.value = this.csrfToken;
                }
            }
        } catch (error) {
            console.error('Failed to get CSRF token:', error);
        }
    }

    attachEventListeners() {
        const loginForm = document.getElementById('loginForm');
        const signupForm = document.getElementById('signupForm');
        const forgotPasswordForm = document.getElementById('forgotPasswordForm');
        const resetPasswordForm = document.getElementById('resetPasswordForm');
        const verifyOTPForm = document.getElementById('verifyOTPForm');

        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }
        if (signupForm) {
            signupForm.addEventListener('submit', (e) => this.handleSignup(e));
        }
        if (forgotPasswordForm) {
            forgotPasswordForm.addEventListener('submit', (e) => this.handleForgotPassword(e));
        }
        if (resetPasswordForm) {
            resetPasswordForm.addEventListener('submit', (e) => this.handleResetPassword(e));
        }
        if (verifyOTPForm) {
            verifyOTPForm.addEventListener('submit', (e) => this.handleVerifyOTP(e));
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        const btnText = submitBtn.querySelector('.btn-text');
        const btnLoader = submitBtn.querySelector('.btn-loader');

        this.clearErrors();
        this.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value.trim(),
            password: form.password.value,
            _csrf: this.csrfToken
        };

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            if (data.success) {
                this.showAlert(`Login successful! ${data.data.user.firstName}...`, 'success');
                if(!data.data.user.isFbConnected){
                    setTimeout(() => {
                        window.location.href = '/facebook-login';
                    }, 1000);
                }else{
                    setTimeout(() => {
                        window.location.href = '/dashboard';
                    }, 1000);
                }
            } else {
                this.showAlert(data.message || 'Login failed', 'error');
                if (data.errors) {
                    this.displayErrors(data.errors);
                }
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        } finally {
            this.setLoading(submitBtn, false);
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        this.clearErrors();
        this.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value.trim(),
            password: form.password.value,
            firstName: form.firstName.value.trim(),
            lastName: form.lastName.value.trim(),
            _csrf: this.csrfToken
        };

        try {
            const response = await fetch('/api/auth/signup', {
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
                this.showAlert('Account created! Please check your email for verification OTP.', 'success');
                setTimeout(() => {
                    window.location.href = `/verify-otp?email=${encodeURIComponent(formData.email)}&type=verification`;
                }, 2000);
            } else {
                this.showAlert(data.message || 'Signup failed', 'error');
                if (data.errors) {
                    this.displayErrors(data.errors);
                }
            }
        } catch (error) {
            console.error('Signup error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        } finally {
            this.setLoading(submitBtn, false);
        }
    }

    async handleForgotPassword(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        this.clearErrors();
        this.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value.trim(),
            _csrf: this.csrfToken
        };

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
                this.showAlert('If the email exists, a reset OTP has been sent.', 'success');
                setTimeout(() => {
                    window.location.href = `/verify-otp?email=${encodeURIComponent(formData.email)}&type=reset`;
                }, 2000);
            } else {
                this.showAlert(data.message || 'Request failed', 'error');
            }
        } catch (error) {
            console.error('Forgot password error:', error);
            this.showAlert('Network error. Please try again.', 'error');
        } finally {
            this.setLoading(submitBtn, false);
        }
    }

    setLoading(button, isLoading) {
        const btnText = button.querySelector('.btn-text');
        const btnLoader = button.querySelector('.btn-loader');
        
        if (isLoading) {
            button.disabled = true;
            btnText.style.opacity = '0';
            btnLoader.style.display = 'block';
        } else {
            button.disabled = false;
            btnText.style.opacity = '1';
            btnLoader.style.display = 'none';
        }
    }

    showAlert(message, type) {
        // Remove existing alerts
        const existingAlert = document.querySelector('.alert');
        if (existingAlert) {
            existingAlert.remove();
        }

        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.textContent = message;
        
        const form = document.querySelector('.auth-form');
        form.parentNode.insertBefore(alert, form);
        
        alert.classList.add('show');
        
        setTimeout(() => {
            alert.remove();
        }, 5000);
    }

    clearErrors() {
        const errorMessages = document.querySelectorAll('.error-message');
        errorMessages.forEach(error => {
            error.classList.remove('show');
        });
        
        const inputs = document.querySelectorAll('input');
        inputs.forEach(input => {
            input.classList.remove('error');
        });
    }

    displayErrors(errors) {
        errors.forEach(error => {
            const field = document.getElementById(error.param);
            const errorElement = document.getElementById(`${error.param}Error`);
            
            if (field && errorElement) {
                field.classList.add('error');
                errorElement.textContent = error.msg;
                errorElement.classList.add('show');
            }
        });
    }
}

// Initialize auth when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Auth();
});