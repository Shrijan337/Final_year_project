//For name changing
document.addEventListener('DOMContentLoaded', function() {
  const profileName = document.getElementById('profileDropdown');
  const accessToken = localStorage.getItem('access_token');

  if (!accessToken) {
      window.location.href = 'login.html';
      return;
  }

  try {
      // Decode JWT token
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      const username = payload.username;
      profileName.textContent = username;
  } catch (error) {
      console.error('Error decoding token:', error);
      window.location.href = 'login.html';
  }
});

// Add this to handle logout
document.getElementById('logoutLink').addEventListener('click', function(e) {
  e.preventDefault();
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  window.location.href = 'login.html';
});
//to here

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

document.addEventListener('DOMContentLoaded', function() {
  fetchRecentTickets();
});

async function fetchRecentTickets() {
  const accessToken = localStorage.getItem('access_token');
  if (!accessToken) return;

  try {
      const response = await fetch('http://localhost:8000/api/tickets/?ordering=-created&limit=5', {
          headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
          }
      });

      if (response.status === 401) {
          localStorage.clear();
          window.location.href = 'login.html';
          return;
      }

      const tickets = await response.json();
      renderRecentTickets(tickets.slice(0, 5)); 
  } catch (error) {
      console.error('Error fetching recent tickets:', error);
  }
}

function renderRecentTickets(tickets) {
  const container = document.getElementById('ticket-container');
  if (!container) return;

  if (tickets.length === 0) {
    container.innerHTML = '<div class="loading">No recent tickets found</div>';
    return;
  }
  container.innerHTML = tickets.map(ticket => `
      <div class="ticket-row">
          <span>#${ticket.id}</span>
          <span>${ticket.subject}</span>
          <span>${ticket.customer}</span>
          <span class="status ${ticket.status}">${ticket.status}</span>
          <span class="priority ${ticket.priority}">${ticket.priority}</span>
          <span>${formatDate(ticket.created)}</span>
      </div>
  `).join('');
}

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  try {
      const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
      return new Date(dateString).toLocaleDateString('en-US', options);
  } catch (e) {
      return 'N/A';
  }
}