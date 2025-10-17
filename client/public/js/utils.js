// Utility functions for CSRF token management
class CSRFManager {
    static async getToken() {
        try {
            const response = await fetch('/api/csrf-token', {
                credentials: 'include'
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch CSRF token');
            }
            
            const data = await response.json();
            return data.csrfToken;
        } catch (error) {
            console.error('Error getting CSRF token:', error);
            throw error;
        }
    }

    static async ensureToken() {
        try {
            const token = await this.getToken();
            // Set token in all hidden CSRF fields
            const csrfInputs = document.querySelectorAll('input[name="_csrf"]');
            csrfInputs.forEach(input => {
                input.value = token;
            });
            return token;
        } catch (error) {
            console.error('Failed to ensure CSRF token:', error);
            throw error;
        }
    }
}

// General utility functions
class Utils {
    static showAlert(message, type = 'info', duration = 5000) {
        // Remove existing alerts
        const existingAlert = document.querySelector('.alert');
        if (existingAlert) {
            existingAlert.remove();
        }

        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `
            <div class="alert-content">
                <span class="alert-message">${message}</span>
                <button class="alert-close">&times;</button>
            </div>
        `;

        document.body.appendChild(alert);
        
        // Add show class after a frame
        setTimeout(() => {
            alert.classList.add('show');
        }, 10);

        // Close button
        alert.querySelector('.alert-close').addEventListener('click', () => {
            alert.remove();
        });

        // Auto remove
        if (duration > 0) {
            setTimeout(() => {
                if (alert.parentNode) {
                    alert.remove();
                }
            }, duration);
        }

        return alert;
    }

    static setLoading(button, isLoading) {
        const btnText = button.querySelector('.btn-text');
        const btnLoader = button.querySelector('.btn-loader');
        
        if (isLoading) {
            button.disabled = true;
            if (btnText) btnText.style.opacity = '0';
            if (btnLoader) btnLoader.style.display = 'block';
        } else {
            button.disabled = false;
            if (btnText) btnText.style.opacity = '1';
            if (btnLoader) btnLoader.style.display = 'none';
        }
    }

    static clearFormErrors(form) {
        const errorMessages = form.querySelectorAll('.error-message');
        errorMessages.forEach(error => {
            error.classList.remove('show');
        });
        
        const inputs = form.querySelectorAll('input');
        inputs.forEach(input => {
            input.classList.remove('error');
        });
    }

    static displayFormErrors(form, errors) {
        this.clearFormErrors(form);
        
        errors.forEach(error => {
            const field = form.querySelector(`[name="${error.param}"]`);
            const errorElement = form.querySelector(`#${error.param}Error`);
            
            if (field && errorElement) {
                field.classList.add('error');
                errorElement.textContent = error.msg;
                errorElement.classList.add('show');
            }
        });
    }
}