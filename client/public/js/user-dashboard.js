class UserDashboard {
    constructor() {
        this.init();
    }

    async init() {
        await this.checkAuthentication();
        this.attachEventListeners();
        this.initializeFacebookSDK();
    }

    async checkAuthentication() {
        try {
            const response = await fetch('/api/auth/session', {
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (!data.success || !data.data.user) {
                window.location.href = '/login';
                return;
            }
            
            console.log('User authenticated:', data.data.user);
        } catch (error) {
            console.error('Authentication check failed:', error);
            window.location.href = '/login';
        }
    }

    attachEventListeners() {
        const fbloginBtn = document.querySelector('.fbloginBtn');
        const fblogoutBtn = document.querySelector('.fblogoutBtn');
        const logoutBtn = document.getElementById('logoutBtn');

        if (fbloginBtn) {
            fbloginBtn.addEventListener('click', () => {
                this.facebookLogin();
            });
        }

        if (fblogoutBtn) {
            fblogoutBtn.addEventListener('click', () => {
                this.facebookLogout();
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }
    }

    initializeFacebookSDK() {
        // Facebook SDK
        window.fbAsyncInit = function() {
            FB.init({
                appId: '1341248386997024',
                cookie: true,
                xfbml: true,
                version: 'v22.0'
            });

            FB.getLoginStatus(function(response) {
                if (response.status === 'connected') {
                    this.keepLogin(response);
                }
            }.bind(this));
        }.bind(this);

        // Load Facebook SDK
        (function(d, s, id) {
            var js, fjs = d.getElementsByTagName(s)[0];
            if (d.getElementById(id)) return;
            js = d.createElement(s); js.id = id;
            js.src = "https://connect.facebook.net/en_US/sdk.js";
            fjs.parentNode.insertBefore(js, fjs);
        })(document, 'script', 'facebook-jssdk');
    }

    // ... REST OF YOUR EXISTING FUNCTIONS (keepLogin, facebookLogin, facebookLogout, etc.)
    // Just convert them to class methods by adding "this." prefix and removing "function" keyword

    async keepLogin(response){
        try{
            const info = await fetch(`/user/loggedIn/${response.authResponse.userID}`);
            const infoJson = await info.json();
            console.log("infoJson", infoJson);
            
            // ... rest of your existing keepLogin code
        } catch(err) {
            console.log("error", err);
            this.showAlert("Error loading user data", "error");
        }
    }

    facebookLogin() {
        FB.login(function(response) {
            if (response.authResponse) {
                const accessToken = response.authResponse.accessToken;
                fetch('/auth/facebook/callback', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ token: accessToken })
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        window.location.href = "/user";
                    } else {
                        if (data.error === 'NO_PAGES') {
                            this.showAlert("No Facebook pages found. Please create a Facebook Page first.", "error");
                            FB.logout();
                        } else {
                            this.showAlert("Login failed: " + (data.message || 'Unknown error'), "error");
                        }
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    this.showAlert("Login error occurred", "error");
                });
            } else {
                this.showAlert("User cancelled login or failed to authorize", "error");
            }
        }.bind(this), { 
            scope: 'pages_show_list, instagram_manage_comments, business_management, instagram_manage_messages, pages_read_engagement, instagram_basic'
        });
    }

    facebookLogout() {
        FB.getLoginStatus(function(response) {
            if (response.status === 'connected') {
                FB.logout(function(response) {
                    localStorage.removeItem('fbToken');
                    window.location.href = "/";
                });
            }
        });
    }

    // showToast(message, type = 'info') {
    //     const toastContainer = document.getElementById('toast-container');
    //     const toast = document.createElement('div');
    //     toast.className = `toast show ${type}`;
    //     toast.textContent = message;

    //     toastContainer.appendChild(toast);

    //     setTimeout(() => {
    //         toast.classList.remove('show');
    //         toast.addEventListener('transitionend', () => toast.remove());
    //     }, 3000);
    // }

    // async handleLogout() {
    //     const logoutBtn = document.getElementById('logoutBtn');
    //     const originalText = logoutBtn.innerHTML;
        
    //     logoutBtn.innerHTML = 'Logging out...';
    //     logoutBtn.disabled = true;

    //     try {
    //         const csrfToken = await CSRFManager.getToken();
            
    //         const response = await fetch('/api/auth/logout', {
    //             method: 'POST',
    //             headers: {
    //                 'Content-Type': 'application/json',
    //                 'CSRF-Token': csrfToken
    //             },
    //             credentials: 'include'
    //         });

    //         const data = await response.json();

    //         if (data.success) {
    //             setTimeout(() => {
    //                 window.location.href = '/login';
    //             }, 1000);
    //         } else {
    //             this.showAlert('Logout failed. Please try again.', 'error');
    //             logoutBtn.innerHTML = originalText;
    //             logoutBtn.disabled = false;
    //         }
    //     } catch (error) {
    //         console.error('Logout error:', error);
    //         this.showAlert('Network error during logout.', 'error');
    //         logoutBtn.innerHTML = originalText;
    //         logoutBtn.disabled = false;
    //     }
    // }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new UserDashboard();
});