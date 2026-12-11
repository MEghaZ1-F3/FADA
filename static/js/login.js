
console.log("LOGIN JS LOADED");
const loginForm = document.getElementById('loginForm');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const errorBox = document.getElementById('errorBox');
const loginBtn = document.getElementById('loginBtn');

// Show / Hide Password
togglePassword.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';

    passwordInput.type = isPassword ? 'text' : 'password';
    togglePassword.textContent = isPassword ? 'Hide' : 'Show';
});

// Login API
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log("LOGIN BUTTON CLICKED");

    errorBox.style.display = 'none';
    errorBox.textContent = '';

    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';

    const username = document.getElementById('username').value.trim();
    const password = passwordInput.value;

    try {
        const response = await fetch('/api/login/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error ||
                data.message ||
                data.detail ||
                'Invalid username or password.'
            );
        }

        // Get user information
        const user = data.user || data;

        // Save authentication details
        const token = data.token || data.access;
        const role = user.role;

        if (!token) {
            throw new Error('Authentication token not received.');
        }

        if (!role) {
            throw new Error('User role not received.');
        }

        localStorage.setItem('authToken', token);
        localStorage.setItem('username', user.username || username);
        localStorage.setItem('userRole', role);

        // Redirect to Django dashboard
        window.location.href = data.redirect_url || '/dashboard/';

    } catch (error) {
        errorBox.textContent =
            error.message || 'Server connection failed.';

        errorBox.style.display = 'block';

    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Login';
    }
});
