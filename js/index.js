// Profile dropdown functionality
document.getElementById('profileDropdown').addEventListener('click', function(e) {
    e.stopPropagation();
    document.getElementById('userDropdown').classList.toggle('show');
});

// Close dropdown when clicking outside
window.onclick = function(e) {
    if (!e.target.matches('#profileDropdown')) {
        const dropdowns = document.getElementsByClassName('dropdown-content');
        for (let i = 0; i < dropdowns.length; i++) {
            const openDropdown = dropdowns[i];
            if (openDropdown.classList.contains('show')) {
                openDropdown.classList.remove('show');
            }
        }
    }
}

// Logout functionality (optional - can handle with Django)
document.getElementById('logoutLink').addEventListener('click', function(e) {
    e.preventDefault();
    // Add any logout API calls here if using Django authentication
    window.location.href = 'login.html';
});