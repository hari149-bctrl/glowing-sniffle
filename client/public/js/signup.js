class SignupForm {
    constructor() {
        this.csrfToken = '';
        this.init();
    }

    async init() {
        try {
            await this.getCSRFToken();
            this.attachEventListeners();
            this.setupPasswordValidation();
        } catch (error) {
            console.error('Failed to initialize signup form:', error);
            Utils.showAlert('Failed to initialize form. Please refresh the page.', 'error');
        }
    }

    // async getCSRFToken() {
    //     try {
    //         const response = await fetch('/api/auth/csrf-token', {
    //             credentials: 'include'
    //         });
    //         const data = await response.json();
            
    //         if (data.success) {
    //             this.csrfToken = data.csrfToken;
    //             const csrfInput = document.getElementById('csrfToken');
    //             if (csrfInput) {
    //                 csrfInput.value = this.csrfToken;
    //             }
    //         }
    //     } catch (error) {
    //         console.error('Failed to get CSRF token:', error);
    //     }
    // }

    async getCSRFToken() {
        this.csrfToken = await CSRFManager.getToken();
        const csrfInput = document.getElementById('csrfToken');
        if (csrfInput) {
            csrfInput.value = this.csrfToken;
        }
    }

    attachEventListeners() {
        const signupForm = document.getElementById('signupForm');
        const passwordInput = document.getElementById('password');
        const confirmPasswordInput = document.getElementById('confirmPassword');

        if (signupForm) {
            signupForm.addEventListener('submit', (e) => this.handleSignup(e));
        }

        // Real-time password validation
        if (passwordInput) {
            passwordInput.addEventListener('input', () => this.validatePassword());
        }

        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('input', () => this.validatePasswordMatch());
        }
    }

    setupPasswordValidation() {
        // Initial validation setup
        this.validatePassword();
    }

    validatePassword() {
        const password = document.getElementById('password').value;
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
        const passwordInput = document.getElementById('password');
        if (password.length === 0) {
            passwordInput.classList.remove('valid', 'invalid');
        } else if (Object.values(requirements).every(req => req)) {
            passwordInput.classList.add('valid');
            passwordInput.classList.remove('invalid');
        } else {
            passwordInput.classList.add('invalid');
            passwordInput.classList.remove('valid');
        }

        // Also validate password match
        this.validatePasswordMatch();
    }

    validatePasswordMatch() {
        const password = document.getElementById('password').value;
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
        this.clearErrors();

        // First Name validation
        const firstName = document.getElementById('firstName').value.trim();
        if (!firstName) {
            this.showFieldError('firstName', 'First name is required');
            isValid = false;
        } else if (firstName.length > 50) {
            this.showFieldError('firstName', 'First name must be less than 50 characters');
            isValid = false;
        }

        // Last Name validation
        const lastName = document.getElementById('lastName').value.trim();
        if (!lastName) {
            this.showFieldError('lastName', 'Last name is required');
            isValid = false;
        } else if (lastName.length > 50) {
            this.showFieldError('lastName', 'Last name must be less than 50 characters');
            isValid = false;
        }

        // Email validation
        const email = document.getElementById('email').value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) {
            this.showFieldError('email', 'Email is required');
            isValid = false;
        } else if (!emailRegex.test(email)) {
            this.showFieldError('email', 'Please enter a valid email address');
            isValid = false;
        }

        // Password validation
        const password = document.getElementById('password').value;
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
        if (!password) {
            this.showFieldError('password', 'Password is required');
            isValid = false;
        } else if (password.length < 8) {
            this.showFieldError('password', 'Password must be at least 8 characters long');
            isValid = false;
        } else if (!passwordRegex.test(password)) {
            this.showFieldError('password', 'Password must contain uppercase, lowercase, number, and special character');
            isValid = false;
        }

        // Confirm Password validation
        const confirmPassword = document.getElementById('confirmPassword').value;
        if (!confirmPassword) {
            this.showFieldError('confirmPassword', 'Please confirm your password');
            isValid = false;
        } else if (password !== confirmPassword) {
            this.showFieldError('confirmPassword', 'Passwords do not match');
            isValid = false;
        }

        // Terms validation
        const terms = document.getElementById('terms').checked;
        if (!terms) {
            this.showFieldError('terms', 'You must agree to the terms and conditions');
            isValid = false;
        }

        return isValid;
    }

    // async handleSignup(e) {
    //     e.preventDefault();
    //     const form = e.target;
    //     const submitBtn = form.querySelector('#submitBtn');
        
    //     this.clearErrors();

    //     // Client-side validation
    //     if (!this.validateForm()) {
    //         return;
    //     }

    //     this.setLoading(submitBtn, true);

    //     const formData = {
    //         firstName: form.firstName.value.trim(),
    //         lastName: form.lastName.value.trim(),
    //         email: form.email.value.trim().toLowerCase(),
    //         password: form.password.value,
    //         _csrf: this.csrfToken
    //     };

    //     try {
    //         const response = await fetch('/api/auth/signup', {
    //             method: 'POST',
    //             headers: {
    //                 'Content-Type': 'application/json',
    //                 'CSRF-Token': this.csrfToken
    //             },
    //             credentials: 'include',
    //             body: JSON.stringify(formData)
    //         });

    //         const data = await response.json();

    //         if (data.success) {
    //             this.showAlert('Account created successfully! Please check your email for verification code.', 'success');
                
    //             // Redirect to OTP verification page after 2 seconds
    //             setTimeout(() => {
    //                 window.location.href = `/verify-otp?email=${encodeURIComponent(formData.email)}&type=verification`;
    //             }, 2000);
    //         } else {
    //             this.showAlert(data.message || 'Signup failed. Please try again.', 'error');
    //             if (data.errors) {
    //                 this.displayErrors(data.errors);
    //             }
    //         }
    //     } catch (error) {
    //         console.error('Signup error:', error);
    //         this.showAlert('Network error. Please check your connection and try again.', 'error');
    //     } finally {
    //         this.setLoading(submitBtn, false);
    //     }
    // }

    async handleSignup(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        if (submitBtn.disabled) {
            return;
        }

        Utils.clearFormErrors(form);

        // Client-side validation
        if (!this.validateForm()) {
            return;
        }

        Utils.setLoading(submitBtn, true);
        submitBtn.disabled = true;

        const formData = {
            firstName: form.firstName.value.trim(),
            lastName: form.lastName.value.trim(),
            email: form.email.value.trim().toLowerCase(),
            password: form.password.value,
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
                Utils.showAlert('Account created successfully! Please check your email for verification code.', 'success');
                
                setTimeout(() => {
                    window.location.href = `/verify-otp?email=${encodeURIComponent(formData.email)}&type=verification`;
                }, 2000);
            } else {
                Utils.showAlert(data.message || 'Signup failed. Please try again.', 'error');
                if (data.errors) {
                    Utils.displayFormErrors(form, data.errors);
                }
            }
        } catch (error) {
            console.error('Signup error:', error);
            
            if (error.message.includes('CSRF')) {
                // CSRF token expired, get a new one
                await this.getCSRFToken();
                Utils.showAlert('Session expired. Please try again.', 'error');
            } else {
                Utils.showAlert('Network error. Please check your connection and try again.', 'error');
            }
        } finally {
            Utils.setLoading(submitBtn, false);
            submitBtn.disabled = false;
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

    clearErrors() {
        const errorMessages = document.querySelectorAll('.error-message');
        errorMessages.forEach(error => {
            error.classList.remove('show');
        });
        
        const inputs = document.querySelectorAll('input');
        inputs.forEach(input => {
            input.classList.remove('invalid');
        });
    }

    displayErrors(errors) {
        errors.forEach(error => {
            this.showFieldError(error.param, error.msg);
        });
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
        if (form) {
            form.parentNode.insertBefore(alert, form);
            alert.classList.add('show');
            
            setTimeout(() => {
                if (alert.parentNode) {
                    alert.remove();
                }
            }, 5000);
        }
    }
}

// Initialize signup form when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SignupForm();
});