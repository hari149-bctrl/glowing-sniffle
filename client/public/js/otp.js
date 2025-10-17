class OTPVerification {
    constructor() {
        this.csrfToken = '';
        this.resendEnabled = false;
        this.countdown = 60;
        this.timer = null;
        this.init();
    }

    async init() {
        await this.getCSRFToken();
        this.setupURLParams();
        this.attachEventListeners();
        this.startResendTimer();
        this.setupOTPInputs();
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

    setupURLParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const email = urlParams.get('email');
        const type = urlParams.get('type') || 'verification';

        if (email) {
            document.getElementById('email').value = email;
            document.getElementById('verificationType').value = type;
            document.getElementById('userEmail').textContent = email;
        }
    }

    setupOTPInputs() {
        const digits = document.querySelectorAll('.otp-digit');
        
        digits.forEach((digit, index) => {
            digit.addEventListener('input', (e) => {
                const value = e.target.value;
                
                // Auto-tab to next input
                if (value.length === 1 && index < digits.length - 1) {
                    digits[index + 1].focus();
                }
                
                // Update hidden OTP field
                this.updateHiddenOTP();
                
                // Add filled class
                if (value) {
                    digit.classList.add('filled');
                } else {
                    digit.classList.remove('filled');
                }
            });
            
            digit.addEventListener('keydown', (e) => {
                // Handle backspace
                if (e.key === 'Backspace' && !e.target.value && index > 0) {
                    digits[index - 1].focus();
                }
                
                // Allow only numbers
                if (!/^\d$/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'Tab') {
                    e.preventDefault();
                }
            });
            
            digit.addEventListener('paste', (e) => {
                e.preventDefault();
                const pasteData = e.clipboardData.getData('text');
                const numbers = pasteData.replace(/\D/g, '').split('');
                
                numbers.forEach((num, numIndex) => {
                    if (digits[index + numIndex]) {
                        digits[index + numIndex].value = num;
                        digits[index + numIndex].classList.add('filled');
                    }
                });
                
                this.updateHiddenOTP();
                digits[Math.min(index + numbers.length - 1, digits.length - 1)].focus();
            });
        });
    }

    updateHiddenOTP() {
        const digits = document.querySelectorAll('.otp-digit');
        const otp = Array.from(digits).map(digit => digit.value).join('');
        document.getElementById('otp').value = otp;
    }

    attachEventListeners() {
        const verifyForm = document.getElementById('verifyOTPForm');
        const resendLink = document.getElementById('resendOtp');

        if (verifyForm) {
            verifyForm.addEventListener('submit', (e) => this.handleVerifyOTP(e));
        }

        if (resendLink) {
            resendLink.addEventListener('click', (e) => this.handleResendOTP(e));
        }
    }

    // async handleVerifyOTP(e) {
    //     e.preventDefault();
    //     const form = e.target;
    //     const submitBtn = form.querySelector('#submitBtn');
        
    //     this.clearErrors();
    //     this.setLoading(submitBtn, true);

    //     const formData = {
    //         email: form.email.value,
    //         otp: form.otp.value,
    //         type: form.type.value,
    //         _csrf: this.csrfToken
    //     };

    //     // Validate OTP length
    //     if (formData.otp.length !== 6) {
    //         this.showError('Please enter a valid 6-digit OTP');
    //         this.setLoading(submitBtn, false);
    //         return;
    //     }

    //     try {
    //         const response = await fetch('/api/auth/verify-otp', {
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
    //             this.showSuccess(data.message || 'Verification successful!');
                
    //             setTimeout(() => {
    //                 if (formData.type === 'verification') {
    //                     window.location.href = '/';
    //                 } else {
    //                     window.location.href = `/reset-password?email=${encodeURIComponent(formData.email)}&verified=true`;
    //                 }
    //             }, 2000);
    //         } else {
    //             this.showError(data.message || 'Verification failed');
    //             if (data.errors) {
    //                 this.displayErrors(data.errors);
    //             }
    //         }
    //     } catch (error) {
    //         console.error('OTP verification error:', error);
    //         this.showError('Network error. Please try again.');
    //     } finally {
    //         this.setLoading(submitBtn, false);
    //     }
    // }

    async handleVerifyOTP(e) {
        e.preventDefault();
        const form = e.target;
        const submitBtn = form.querySelector('#submitBtn');
        
        Utils.clearFormErrors(form);
        Utils.setLoading(submitBtn, true);

        const formData = {
            email: form.email.value,
            otp: form.otp.value,
            type: form.type.value,
            _csrf: this.csrfToken
        };

        // Validate OTP length
        if (formData.otp.length !== 6) {
            Utils.showAlert('Please enter a valid 6-digit OTP', 'error');
            Utils.setLoading(submitBtn, false);
            return;
        }

        try {
            const response = await fetch('/api/auth/verify-otp', {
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
                Utils.showAlert(data.message || 'Verification successful!', 'success');
                
                setTimeout(() => {
                    if (formData.type === 'verification') {
                        window.location.href = '/login?verified=true';
                    } else {
                        // FIX: Pass the OTP in the redirect for password reset
                        window.location.href = `/reset-password?email=${encodeURIComponent(formData.email)}&otp=${encodeURIComponent(formData.otp)}&verified=true`;
                    }
                }, 1500);
            } else {
                Utils.showAlert(data.message || 'Verification failed', 'error');
                if (data.errors) {
                    Utils.displayFormErrors(form, data.errors);
                }
            }
        } catch (error) {
            console.error('OTP verification error:', error);
            Utils.showAlert('Network error. Please try again.', 'error');
        } finally {
            Utils.setLoading(submitBtn, false);
        }
    }

    async handleResendOTP(e) {
        e.preventDefault();
        
        if (!this.resendEnabled) return;

        const email = document.getElementById('email').value;
        const type = document.getElementById('verificationType').value;

        if (!email) {
            this.showError('Email not found. Please return to the previous page.');
            return;
        }

        try {
            const endpoint = type === 'verification' ? '/api/auth/resend-verification' : '/api/auth/forgot-password';
            
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'CSRF-Token': this.csrfToken
                },
                credentials: 'include',
                body: JSON.stringify({
                    email: email,
                    _csrf: this.csrfToken
                })
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess('New OTP sent to your email!');
                this.startResendTimer();
            } else {
                this.showError(data.message || 'Failed to resend OTP');
            }
        } catch (error) {
            console.error('Resend OTP error:', error);
            this.showError('Network error. Please try again.');
        }
    }

    startResendTimer() {
        this.resendEnabled = false;
        this.countdown = 60;
        const resendLink = document.getElementById('resendOtp');
        const timerElement = document.getElementById('resendTimer');
        const countdownElement = document.getElementById('countdown');

        if (resendLink) {
            resendLink.style.pointerEvents = 'none';
            resendLink.style.opacity = '0.5';
        }

        if (timerElement) {
            timerElement.style.display = 'block';
        }

        this.timer = setInterval(() => {
            this.countdown--;
            
            if (countdownElement) {
                countdownElement.textContent = this.countdown;
            }

            if (this.countdown <= 0) {
                clearInterval(this.timer);
                this.resendEnabled = true;
                
                if (resendLink) {
                    resendLink.style.pointerEvents = 'auto';
                    resendLink.style.opacity = '1';
                }
                
                if (timerElement) {
                    timerElement.style.display = 'none';
                }
            }
        }, 1000);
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

    showError(message) {
        this.showAlert(message, 'error');
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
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
    }

    displayErrors(errors) {
        errors.forEach(error => {
            const errorElement = document.getElementById(`${error.param}Error`);
            if (errorElement) {
                errorElement.textContent = error.msg;
                errorElement.classList.add('show');
            }
        });
    }
}

// Initialize OTP verification when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new OTPVerification();
});