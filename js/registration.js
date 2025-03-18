document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registrationForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Safely get CSRF token
        // const csrfInput = document.querySelector('input[name="csrfmiddlewaretoken"]');
        // if (!csrfInput) {
        //     alert('Security token missing! Please refresh the page.');
        //     return;
        // }

        // Form data collection
        const formData = {
            username: document.getElementById('username').value,
            email: document.getElementById('email').value,
            password1: document.getElementById('password1').value,
            password2: document.getElementById('password2').value,
            department: document.getElementById('department').value,
            // csrfmiddlewaretoken: csrfInput.value
        };

        try {
            const response = await fetch('http://localhost:8000/register/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // 'X-CSRFToken': csrfInput.value
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                window.location.href = 'login.html';
            } else {
                const errorData = await response.json();
                document.getElementById('error-message').textContent = errorData.error || 'Registration failed';
            }
        } catch (error) {
            console.error('Error:', error);
            document.getElementById('error-message').textContent = 'Connection error. Please try again.';
        }
    });
});