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
        

        const roleCheck = await fetch('http://localhost:8000/api/check_agent/', {
            headers: {
                'Authorization': `Bearer ${data.access}`,
                'Content-Type': 'application/json'
            }
        });

        if (!roleCheck.ok) throw new Error('Role verification failed');
        
        const { is_agent, is_admin } = await roleCheck.json();

        if (is_agent || is_admin) {
            window.location.href = 'dashboard.html';
        } else {
            window.location.href = 'ticket.html';
        }


        // Verify token by accessing a protected route
        // const ticketsUrl = 'http://localhost:8000/api/tickets/';

        // const ticketResponse = await fetch(ticketsUrl, {
        //     headers: {
        //         'Authorization': `Bearer ${data.access}`,
        //         'Content-Type': 'application/json'
        //     }
        // });

        // if (!ticketResponse.ok) {
        //     throw new Error('Token verification failed');
        // }

        // // Redirect to dashboard if everything is fine
        // window.location.href = 'dashboard.html';

    } catch (error) {
        errorMessage.textContent = error.message || 'Invalid username or password';
        errorMessage.style.display = 'block';
    }
});
