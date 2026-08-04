/**
 * Valmo Courier Franchise - Admin Login Controller
 */

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const loginBtn = document.getElementById('loginBtn');
    const loginSpinner = document.getElementById('loginSpinner');
    const alertBanner = document.getElementById('alertBanner');
    const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');

    const showAlert = (message, type = 'error') => {
        if (alertBanner) {
            alertBanner.textContent = message;
            alertBanner.className = `alert-banner ${type}`;
            alertBanner.style.display = 'block';
        }
    };

    const hideAlert = () => {
        if (alertBanner) {
            alertBanner.style.display = 'none';
        }
    };

    // Forgot password handler
    if (forgotPasswordBtn) {
        forgotPasswordBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showAlert("Password reset link request: please contact your system administrator.", "info");
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            hideAlert();

            const email = emailInput.value.trim();
            const password = passwordInput.value;

            // Basic checks
            if (!email || !password) {
                showAlert('Please fill in both email and password fields.');
                return;
            }

            // Set loading state
            loginBtn.disabled = true;
            loginBtn.classList.add('loading');
            if (loginSpinner) loginSpinner.style.display = 'block';

            if (supabaseClient) {
                try {
                    // Call Supabase Authentication
                    const { data, error } = await supabaseClient.auth.signInWithPassword({
                        email: email,
                        password: password
                    });

                    if (error) throw error;

                    // On successful login
                    showAlert('Authentication successful! Redirecting...', 'success');
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 1000);

                } catch (err) {
                    console.error('Login error:', err);
                    showAlert(err.message || 'Incorrect email or password. Please try again.');
                    resetLoginButton();
                }
            } else {
                showAlert('Supabase client is not configured. Please enter credentials in supabase.js.');
                resetLoginButton();
            }
        });
    }

    const resetLoginButton = () => {
        loginBtn.disabled = false;
        loginBtn.classList.remove('loading');
        if (loginSpinner) loginSpinner.style.display = 'none';
    };
});
