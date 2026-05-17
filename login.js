// Constants
const MAX_LOGIN_ATTEMPTS = 3;
const LOCKOUT_TIME = 15 * 60 * 1000; // 15 minutes in milliseconds

// Initialize login state
let loginAttempts = parseInt(localStorage.getItem('loginAttempts') || '0');
let lastAttemptTime = parseInt(localStorage.getItem('lastAttemptTime') || '0');

// Toggle password visibility
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleButton = document.querySelector('.toggle-password i');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleButton.classList.remove('fa-eye');
        toggleButton.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleButton.classList.remove('fa-eye-slash');
        toggleButton.classList.add('fa-eye');
    }
}

// Check if user is locked out
function isLockedOut() {
    if (loginAttempts >= MAX_LOGIN_ATTEMPTS) {
        const timeElapsed = Date.now() - lastAttemptTime;
        if (timeElapsed < LOCKOUT_TIME) {
            const minutesLeft = Math.ceil((LOCKOUT_TIME - timeElapsed) / 60000);
            return `Too many failed attempts. Please try again in ${minutesLeft} minutes.`;
        } else {
            // Reset attempts after lockout period
            loginAttempts = 0;
            localStorage.setItem('loginAttempts', '0');
        }
    }
    return false;
}

// Validate input fields
function validateInput(username, password) {
    const errors = [];

    if (!username.trim()) {
        errors.push('Username is required');
    }

    if (!password) {
        errors.push('Password is required');
    } else if (password.length < 8) {
        errors.push('Password must be at least 8 characters long');
    }

    return errors;
}

// Handle login form submission
function handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('errorMessage');
    const submitButton = document.querySelector('button[type="submit"]');

    // Check for lockout
    const lockoutMessage = isLockedOut();
    if (lockoutMessage) {
        errorMessage.textContent = lockoutMessage;
        return false;
    }

    // Validate input
    const errors = validateInput(username, password);
    if (errors.length > 0) {
        errorMessage.textContent = errors.join('. ');
        return false;
    }

    // Disable submit button
    submitButton.disabled = true;

    try {
        // Check credentials (replace with proper authentication in production)
        if (username.trim() === 'admin' && password === 'admin12345') {
            // Success
            errorMessage.textContent = '';
            loginAttempts = 0;
            localStorage.setItem('loginAttempts', '0');
            localStorage.setItem('lastLoginTime', Date.now().toString());
            localStorage.setItem('username', username);

            // Redirect to home page
            window.location.href = 'home.html';
        } else {
            // Failed attempt
            loginAttempts++;
            lastAttemptTime = Date.now();
            localStorage.setItem('loginAttempts', loginAttempts.toString());
            localStorage.setItem('lastAttemptTime', lastAttemptTime.toString());

            if (loginAttempts >= MAX_LOGIN_ATTEMPTS) {
                errorMessage.textContent = isLockedOut();
            } else {
                errorMessage.textContent = `Invalid username or password. ${MAX_LOGIN_ATTEMPTS - loginAttempts} attempts remaining.`;
            }
        }
    } catch (error) {
        console.error('Login error:', error);
        errorMessage.textContent = 'An error occurred. Please try again.';
    } finally {
        submitButton.disabled = false;
    }

    return false;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const lockoutMessage = isLockedOut();
    if (lockoutMessage) {
        document.getElementById('errorMessage').textContent = lockoutMessage;
    }
}); 