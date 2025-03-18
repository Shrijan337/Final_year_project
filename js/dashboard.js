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

class Dashboard {
    constructor() {
    this.initLoadingState();
    this.initCharts();
    this.initRealTimeUpdates();
    this.addEventListeners();
    }

    initLoadingState() {
        const container = document.getElementById('ticket-container');
        container.classList.add('loading');
        
        // Simulate API call
        setTimeout(() => {
            container.classList.remove('loading');
            this.renderSampleTickets();
        }, 1500);
    }
    
    renderSampleTickets() {
        const tickets = [
            { id: 1, subject: "Login Issues", customer: "John Doe", status: "open", priority: "high", created: "2023-07-20" },
            { id: 2, subject: "Payment Problem", customer: "Jane Smith", status: "pending", priority: "medium", created: "2023-07-19" }
        ];
        
        const container = document.getElementById('ticket-container');
        container.innerHTML = tickets.map(ticket => `
            <div class="ticket-row" data-ticket-id="${ticket.id}">
                <span>#${ticket.id}</span>
                <span>${ticket.subject}</span>
                <span>${ticket.customer}</span>
                <span class="status ${ticket.status}">${ticket.status}</span>
                <span class="priority ${ticket.priority}">${ticket.priority}</span>
                <span>${new Date(ticket.created).toLocaleDateString()}</span>
            </div>
        `).join('');
    }
  
    initCharts() {
      // Ticket Status Chart
      this.statusChart = new Chart(document.getElementById('statusChart'), {
        type: 'doughnut',
        data: {
          labels: ['Open', 'Pending', 'Resolved'],
          datasets: [{
            data: [24, 12, 18],
            backgroundColor: ['#22a6b3', '#fdcb6e', '#00b894']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
  
      // Response Time Chart
      this.responseChart = new Chart(document.getElementById('responseChart'), {
        type: 'line',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          datasets: [{
            label: 'Average Response Time (hours)',
            data: [2.4, 1.8, 2.1, 1.9, 2.0],
            borderColor: '#6c5ce7',
            tension: 0.4
          }]
        },
        options: { responsive: true }
      });
    }
  
    initRealTimeUpdates() {
      this.socket = io.connect('http://localhost:3000');
      this.socket.on('ticketUpdate', data => {
        this.updateTicket(data);
      });
    }
  
    updateTicket(ticket) {
      const ticketRow = document.querySelector(`[data-ticket-id="${ticket.id}"]`);
      if (ticketRow) {
        ticketRow.querySelector('.status').className = `status ${ticket.status}`;
        ticketRow.querySelector('.priority').textContent = ticket.priority;
      }
    }
  
    addEventListeners() {
      document.querySelectorAll('.ticket-row').forEach(row => {
        row.addEventListener('click', () => this.showTicketModal(row.dataset.ticketId));
      });
    }
  
    showTicketModal(ticketId) {
      // Implement ticket modal display
    }
  }
  
  // Initialize dashboard
  document.addEventListener('DOMContentLoaded', () => new Dashboard());