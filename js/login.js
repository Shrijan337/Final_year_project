document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('error-message');

    // Clear previous error messages
    errorMessage.style.display = 'none';

    // Basic validation
    if (!username || !password) {
        errorMessage.textContent = 'Please fill in all fields';
        errorMessage.style.display = 'block';
        return;
    }

    // API endpoint for login
    const loginUrl = 'http://localhost:8000/api/token/';

    try {
        const response = await fetch(loginUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        if (!response.ok) {
            let errorText = 'Login failed';
            try {
                const errorData = await response.json();
                errorText = errorData.detail || 'Invalid username or password';
            } catch {
                errorText = 'Server error. Please try again later.';
            }
            throw new Error(errorText);
        }

        const data = await response.json();

        // Store tokens
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        
        // Check user role
        const roleCheck = await fetch('http://localhost:8000/api/check_agent/', {
            headers: {
                'Authorization': `Bearer ${data.access}`,
                'Content-Type': 'application/json'
            }
        });

        if (!roleCheck.ok) throw new Error('Role verification failed');
        
        const { is_agent, is_admin } = await roleCheck.json();
        
        // Store user role in localStorage for additional checks
        localStorage.setItem('is_agent', is_agent);
        localStorage.setItem('is_admin', is_admin);

        // Redirect based on role
        if (is_agent || is_admin) {
            window.location.href = 'dashboard.html';
        } else {
            // Regular user goes to ticket page
            window.location.href = 'ticket.html';
        }

    } catch (error) {
        errorMessage.textContent = error.message || 'Invalid username or password';
        errorMessage.style.display = 'block';
    }
});