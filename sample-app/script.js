// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in on dashboard page
    if (window.location.pathname.includes('dashboard.html')) {
        const username = sessionStorage.getItem('username');
        if (username) {
            document.getElementById('username-display').textContent = username;
        } else {
            // Redirect to login if not logged in
            window.location.href = '/login.html';
        }
    }
});

// Demo form submission
document.getElementById('demo-form')?.addEventListener('submit', (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = {};

    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }

    const resultDiv = document.getElementById('form-result');
    const resultText = document.getElementById('result-text');

    resultText.innerHTML = `
        <strong>Submitted Data:</strong><br>
        ${Object.entries(data).map(([key, value]) => `${key}: ${value}`).join('<br>')}
    `;

    resultDiv.style.display = 'block';
    resultDiv.className = 'result-message success';

    // Scroll to result
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

// Message box functionality
function showMessage(type) {
    const messageBox = document.getElementById('message-box');

    const messages = {
        success: 'Success! Operation completed successfully.',
        warning: 'Warning! Please review your input.',
        error: 'Error! Something went wrong.'
    };

    messageBox.textContent = messages[type] || 'Message displayed';
    messageBox.className = `message-box ${type}`;
    messageBox.style.display = 'block';

    // Auto-hide after 3 seconds
    setTimeout(() => {
        messageBox.style.display = 'none';
    }, 3000);
}

// Toggle element visibility
function toggleVisibility() {
    const element = document.getElementById('toggle-element');
    element.style.display = element.style.display === 'none' ? 'block' : 'none';
}

// Load dynamic content
function loadDynamicContent() {
    const contentDiv = document.getElementById('dynamic-content');
    contentDiv.innerHTML = '<div class="spinner"></div>';

    // Simulate loading
    setTimeout(() => {
        const content = `
            <h4>Dynamic Content Loaded!</h4>
            <p>This content was loaded dynamically at ${new Date().toLocaleTimeString()}</p>
            <ul>
                <li data-testid="dynamic-item-1">Item 1</li>
                <li data-testid="dynamic-item-2">Item 2</li>
                <li data-testid="dynamic-item-3">Item 3</li>
            </ul>
        `;
        contentDiv.innerHTML = content;
    }, 1000);
}

// Login form submission
document.getElementById('login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();

    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const resultDiv = document.getElementById('login-result');

    // Simple validation (for demo purposes)
    if (username === 'admin' && password === 'password123') {
        resultDiv.textContent = 'Login successful! Redirecting to dashboard...';
        resultDiv.className = 'result-message success';
        resultDiv.style.display = 'block';

        // Store username and redirect to dashboard
        sessionStorage.setItem('username', username);
        setTimeout(() => {
            window.location.href = '/dashboard.html';
        }, 1000);
    } else if (username === 'testuser' && password === 'test123') {
        resultDiv.textContent = 'Login successful! Redirecting to dashboard...';
        resultDiv.className = 'result-message success';
        resultDiv.style.display = 'block';

        sessionStorage.setItem('username', username);
        setTimeout(() => {
            window.location.href = '/dashboard.html';
        }, 1000);
    } else {
        resultDiv.textContent = 'Login failed! Invalid username or password.';
        resultDiv.className = 'result-message error';
        resultDiv.style.display = 'block';
    }
});

// Registration form submission
document.getElementById('registration-form')?.addEventListener('submit', (e) => {
    e.preventDefault();

    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    const terms = document.getElementById('reg-terms').checked;
    const resultDiv = document.getElementById('registration-result');

    // Validation
    if (password !== confirmPassword) {
        resultDiv.textContent = 'Registration failed! Passwords do not match.';
        resultDiv.className = 'result-message error';
        resultDiv.style.display = 'block';
        return;
    }

    if (!terms) {
        resultDiv.textContent = 'Registration failed! You must accept the terms and conditions.';
        resultDiv.className = 'result-message error';
        resultDiv.style.display = 'block';
        return;
    }

    const username = document.getElementById('reg-username').value;

    resultDiv.textContent = 'Registration successful! Redirecting to login...';
    resultDiv.className = 'result-message success';
    resultDiv.style.display = 'block';

    // Clear form and show login
    setTimeout(() => {
        document.getElementById('registration-form').reset();
        showLogin();

        // Pre-fill username
        document.getElementById('login-username').value = username;
    }, 1500);
});

// Show registration form
function showRegistration() {
    document.querySelector('.login-container').style.display = 'none';
    document.getElementById('registration-container').style.display = 'block';
}

// Show login form
function showLogin() {
    document.querySelector('.login-container').style.display = 'block';
    document.getElementById('registration-container').style.display = 'none';
    document.getElementById('login-result').style.display = 'none';
}

// Show forgot password (placeholder)
function showForgotPassword() {
    alert('Forgot password functionality would be implemented here.');
}

// Logout
function logout() {
    // Clear session data
    sessionStorage.removeItem('username');

    // Redirect to login page
    window.location.href = '/login.html';
}

// Test credentials helper
console.log('%c Test Credentials', 'background: #667eea; color: white; padding: 5px 10px; border-radius: 5px; font-weight: bold;');
console.log('Username: admin | Password: password123');
console.log('Username: testuser | Password: test123');

// Make functions globally available for inline onclick handlers
window.showMessage = showMessage;
window.toggleVisibility = toggleVisibility;
window.loadDynamicContent = loadDynamicContent;
window.showRegistration = showRegistration;
window.showLogin = showLogin;
window.showForgotPassword = showForgotPassword;
window.logout = logout;
