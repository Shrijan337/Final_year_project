//For name changing
document.addEventListener('DOMContentLoaded', function() {
    const isAgent = localStorage.getItem('is_agent') === 'true';
    const isAdmin = localStorage.getItem('is_admin') === 'true';
    
    // If not agent or admin, redirect to ticket page
    if (!isAgent && !isAdmin) {
      window.location.href = 'ticket.html';
      return;
    }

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
      document.getElementById('username-display').textContent = username;
  } catch (error) {
      console.error('Error decoding token:', error);
      window.location.href = 'login.html';
  }
  fetchTicketStats();
});

// Add this to handle logout
document.getElementById('logoutLink').addEventListener('click', function(e) {
  e.preventDefault();
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('is_agent');
  localStorage.removeItem('is_admin');
  window.location.href = 'login.html';
//   window.location.href = 'login.html';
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
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('is_agent');
  localStorage.removeItem('is_admin');
  // Add any logout API calls here if using Django authentication
  window.location.href = 'login.html';
});

document.addEventListener('DOMContentLoaded', function() {
  fetchRecentTickets();
});

// New function to fetch ticket stats and update dashboard
async function fetchTicketStats() {
  const accessToken = localStorage.getItem('access_token');
  if (!accessToken) return;

  try {
      const response = await fetch('http://localhost:8000/api/tickets/', {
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

      // Calculate counts based on status
      const openCount = tickets.filter(t => t.status === 'open').length;
      const pendingCount = tickets.filter(t => t.status === 'pending').length;
      const closedCount = tickets.filter(t => t.status === 'closed' || t.status === 'resolved').length;

      // Update the DOM with calculated counts
      document.getElementById('open-tickets-count').textContent = openCount;
      document.getElementById('pending-tickets-count').textContent = pendingCount;
      document.getElementById('closed-tickets-count').textContent = closedCount;

      renderStatusChart(openCount, pendingCount, closedCount);
      renderBarChart(openCount, pendingCount, closedCount);

      // Render recent tickets (latest 5)
      renderRecentTickets(tickets.slice(0, 5));
  } catch (error) {
      console.error('Error fetching ticket stats:', error);
  }
}

// Function to render the pie chart
function renderStatusChart(open, pending, closed) {
  const ctx = document.getElementById('statusChart').getContext('2d');
  new Chart(ctx, {
      type: 'pie',
      data: {
          labels: ['Open', 'Pending', 'Closed'],
          datasets: [{
              data: [open, pending, closed],
              backgroundColor: [
                  '#ff6384', // Red for Open
                  '#ffce56', // Yellow for Pending
                  '#36a2eb'  // Blue for Closed
              ]
          }]
      },
      options: {
          responsive: true,
          plugins: {
              legend: {
                  position: 'top'
              }
          }
      }
  });
}

// Function to render the bar chart
function renderBarChart(open, pending, closed) {
    const ctx = document.getElementById('responseChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Open', 'Pending', 'Closed'],
            datasets: [{
                label: 'Ticket Count',
                data: [open, pending, closed],
                backgroundColor: [
                    'rgba(255, 99, 132, 0.7)',  // Red
                    'rgba(255, 206, 86, 0.7)',   // Yellow
                    'rgba(75, 192, 192, 0.7)'    // Green
                ],
                borderColor: [
                    'rgba(255, 99, 132, 1)',
                    'rgba(255, 206, 86, 1)',
                    'rgba(75, 192, 192, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Tickets'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Ticket Status'
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
  }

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