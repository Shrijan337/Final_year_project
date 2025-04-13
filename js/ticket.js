async function verifyToken() {
    if (!localStorage.getItem('refresh_token')) {
        window.location.href = 'login.html';
        return false;
    }

    try {
        // Refresh token if needed
        const refreshRes = await fetch('http://localhost:8000/api/token/refresh/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh: localStorage.getItem('refresh_token') })
        });
        
        if (!refreshRes.ok) throw new Error('Refresh failed');
        
        const { access } = await refreshRes.json();
        localStorage.setItem('access_token', access);
        return true;
    } catch (error) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = 'login.html';
        return false;
    }
}

// Add this at the beginning of ticket.js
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

let allTickets = [];
let currentTickets = [];

async function verifyToken() {
    if (!localStorage.getItem('refresh_token')) {
        window.location.href = 'login.html';
        return false;
    }

    try {
        // Refresh expired tokens
        const refreshRes = await fetch('http://localhost:8000/api/token/refresh/', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ refresh: localStorage.getItem('refresh_token') })
        });
        
        if (!refreshRes.ok) throw new Error('Refresh failed');
        
        const { access } = await refreshRes.json();
        localStorage.setItem('access_token', access);
        return true;
    } catch (error) {
        localStorage.clear();
        window.location.href = 'login.html';
        return false;
    }
}

// Modified fetch and display function
async function fetchAndDisplayTickets() {
    if (!await verifyToken()) return;
    
    try {
        const response = await fetch('http://localhost:8000/api/tickets/', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.status === 401) {
            localStorage.clear();
            window.location.href = 'login.html';
            return;
        }
        
        allTickets = await response.json();
        allTickets.sort((a, b) => new Date(b.created) - new Date(a.created));
        currentTickets = [...allTickets];
        renderTickets();
    } catch (error) {
        console.error('Error fetching tickets:', error);
    }
}


class TicketManager {
    constructor() {
        this.modal = document.getElementById('ticket-modal');
        this.ticketForm = document.getElementById('ticketForm');
        this.newTicketBtn = document.getElementById('new-ticket-btn');
        this.closeBtn = this.modal.querySelector('.close'); 
        this.ticketContainer = document.getElementById('ticket-container');
        this.statusFilter = document.getElementById('status-filter');
        this.priorityFilter = document.getElementById('priority-filter');
        this.searchInput = document.querySelector('.search-bar input');
        this.detailsModal = document.getElementById('ticket-details-modal');
        this.detailsCloseBtn = this.detailsModal.querySelector('.close');
        this.searchBtn = document.querySelector('.search-btn');
        this.modalTitle = this.modal.querySelector('h2');
        this.statusSelect = document.getElementById('status');
        this.originalStatusHTML = this.statusSelect.innerHTML;
        
        this.currentTicketId = null;
        this.initEventListeners();
        this.loadTickets();

        this.detailsCloseBtn.addEventListener('click', () => this.closeDetailsModal());
        window.addEventListener('click', (e) => {
            if (e.target === this.detailsModal) this.closeDetailsModal();
        });
        this.closeBtn.addEventListener('click', () => 
            this.closeModal()
        );
    }

    initEventListeners() {
        this.newTicketBtn.addEventListener('click', () => this.openModal());
        
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });
        
        this.ticketForm.addEventListener('submit', (e) => this.handleSubmit(e));
        
        this.ticketContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-btn')) {
                this.deleteTicket(e.target.dataset.id);
            }
            if (e.target.classList.contains('edit-btn')) {
                this.editTicket(e.target.dataset.id);
            }
        });

        this.ticketContainer.addEventListener('click', (e) => {
            // Handle edit/delete buttons first
            if (e.target.closest('.edit-btn, .delete-btn')) {
                if (e.target.classList.contains('delete-btn')) {
                    this.deleteTicket(e.target.dataset.id);
                } else if (e.target.classList.contains('edit-btn')) {
                    this.editTicket(e.target.dataset.id);
                }
                return; // Exit early to prevent details modal
            }
        
            // Handle ticket row click
            if (e.target.closest('.ticket-row')) {
                this.showTicketDetails(e.target.closest('.ticket-row').dataset.ticketId);
            }
        });

        this.statusFilter.addEventListener('change', () => this.loadTickets());
        this.priorityFilter.addEventListener('change', () => this.loadTickets());
        this.searchBtn.addEventListener('click', () => this.loadTickets());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.loadTickets();
            }
        });

        window.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
            if (e.target === this.detailsModal) this.closeDetailsModal();
        });

    }

     // Add these methods
     async showTicketDetails(ticketId) {
        if (!await verifyToken()) return;

        try {
        const accessToken = localStorage.getItem('access_token');
        const response = await fetch(`http://localhost:8000/api/tickets/${ticketId}/`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
            const ticket = await response.json();
            
            const detailsContent = document.getElementById('ticket-details-content');
            detailsContent.innerHTML = `
                <p><strong>ID:</strong> #${ticket.id}</p>
                <p><strong>Subject:</strong> ${ticket.subject}</p>
                <p><strong>Description:</strong> ${ticket.description}</p>
                <p><strong>Customer:</strong> ${ticket.customer}</p>
                <p><strong>Status:</strong> <span class="status ${ticket.status}">${ticket.status}</span></p>
                <p><strong>Priority:</strong> <span class="priority ${ticket.priority}">${ticket.priority}</span></p>
                <p><strong>Created:</strong> ${this.formatDate(ticket.created_at)}</p>
                ${ticket.assigned_agent ? `<p><strong>Assigned Agent:</strong> ${ticket.assigned_agent}</p>` : ''}
                ${ticket.closed ? `<p><strong>Closed:</strong> ${this.formatDate(ticket.closed)}</p>` : '<p><strong>Closed:</strong> N/A</p>'}
            `;
            
            this.detailsModal.style.display = 'block';
        } catch (error) {
            console.error('Error loading ticket details:', error);
        }
    }

    closeDetailsModal() {
        this.detailsModal.style.display = 'none';
    }

    // Modal handling methods
    openModal() {
        this.modal.style.display = 'block';
        this.statusSelect.innerHTML = '';

        if (this.currentTicketId) {
            this.modalTitle.textContent = 'Edit Ticket'; // Edit mode
        } else {
            this.modalTitle.textContent = 'Create New Ticket'; // Create mode
        }

        if (!this.currentTicketId) { // New ticket
            const option = document.createElement('option');
            option.value = 'open';
            option.textContent = 'Open';
            this.statusSelect.appendChild(option);
        } else { // Editing
            ['pending', 'closed'].forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value.charAt(0).toUpperCase() + value.slice(1);
                this.statusSelect.appendChild(option);
            });
        }
    }

    closeModal() {
        this.modal.style.display = 'none';
        this.ticketForm.reset();
        this.currentTicketId = null;
        this.statusSelect.innerHTML = this.originalStatusHTML;
        document.getElementById('description-history').innerHTML = ''; // Reset editing state
    }

    // CSRF token handling
    getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    async loadTickets() {
        try {
            const params = new URLSearchParams({
                status: this.statusFilter.value,
                priority: this.priorityFilter.value,
                search: this.searchInput.value 
            });
    
            const response = await fetch(`http://localhost:8000/api/tickets/?${params}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json'
                }
            });
    
            if (response.status === 401) {
                localStorage.clear();
                window.location.href = 'login.html';
                return;
            }
            const tickets = await response.json();
    
            // Ensure tickets is an array
            if (!Array.isArray(tickets)) {
                throw new Error('Invalid tickets data format');
            }
    
            // Split tickets into open and closed
            const openTickets = tickets.filter(t => t.status !== 'closed');
            const closedTickets = tickets.filter(t => t.status === 'closed');
    
            this.renderTickets(openTickets, this.ticketContainer);
            this.renderTickets(closedTickets, document.getElementById('closed-ticket-container'));
        } catch (error) {
            console.error('Error loading tickets:', error);
        }
    }
    

    renderTickets(tickets, container) {
        container.innerHTML = tickets.map(ticket => `
            <div class="ticket-row" data-ticket-id="${ticket.id}">
                <span>#${ticket.id}</span>
                <span>${ticket.subject}</span>
                <span>${ticket.customer}</span>
                <span class="status ${ticket.status}">${ticket.status}</span>
                <span class="priority ${ticket.priority}">${ticket.priority}</span>
                <span>${this.formatDate(ticket.created_at)}</span>
                <div class="ticket-actions">
                    <button class="edit-btn" data-id="${ticket.id}">✏️</button>
                    <button class="delete-btn" data-id="${ticket.id}">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    async handleSubmit(e) {
        e.preventDefault();
        const formData = new FormData(this.ticketForm);
        const ticketData = Object.fromEntries(formData);
    
        // Add token verification
        if (!await verifyToken()) return;
    
        try {
            const url = this.currentTicketId 
                ? `http://localhost:8000/api/tickets/${this.currentTicketId}/`
                : 'http://localhost:8000/api/tickets/';
                
            const method = this.currentTicketId ? 'PUT' : 'POST';
    
            const response = await fetch(url, {
                method: method,
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`, // Add JWT
                    'X-CSRFToken': this.getCookie('csrftoken')
                },
                credentials: 'include',
                body: JSON.stringify(ticketData)
            });

            if (response.ok) {
                this.closeModal();
                this.loadTickets();
                if (method === 'POST') {
                    this.showPopup('Ticket created successfully! 🎉');
                }
            }
        } catch (error) {
            console.error('Error submitting ticket:', error);
        }
    }

    showPopup(message) {
        const popup = document.createElement('div');
        popup.className = 'popup-notification';
        popup.textContent = message;
        document.body.appendChild(popup);

        // Trigger reflow to enable transition
        void popup.offsetHeight;

        popup.classList.add('show');

        // Remove after animation
        setTimeout(() => {
            popup.classList.remove('show');
            popup.addEventListener('transitionend', () => popup.remove());
        }, 3000);
    }

    async deleteTicket(ticketId) {
        if (confirm('Are you sure you want to delete this ticket?')) {
            if (!await verifyToken()) return;
    
            try {
                const accessToken = localStorage.getItem('access_token');
                const response = await fetch(`http://localhost:8000/api/tickets/${ticketId}/`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'X-CSRFToken': this.getCookie('csrftoken')
                    }
                });
    
                if (!response.ok) {
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }
                this.loadTickets();
            } catch (error) {
                console.error('Error deleting ticket:', error);
            }
        }
    }

    async editTicket(ticketId) {
        if (!await verifyToken()) return;

        try {
            const accessToken = localStorage.getItem('access_token');
            const response = await fetch(`http://localhost:8000/api/tickets/${ticketId}/`, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
            const ticket = await response.json();
            
            // Populate form fields
            document.getElementById('subject').value = ticket.subject;
            document.getElementById('description').value = ticket.description;
            document.getElementById('priority').value = ticket.priority;
            document.getElementById('status').value = ticket.status;
            // document.getElementById('assigned_agent').value = ticket.assigned_agent;
            document.getElementById('assigned_agent').value = ticket.assigned_agent || '';
            document.getElementById('customer').value = ticket.customer;

            // Check if current status is valid in the new options
            const statusSelect = document.getElementById('status');
            const availableStatuses = Array.from(statusSelect.options).map(opt => opt.value);
            if (!availableStatuses.includes(ticket.status)) {
                statusSelect.value = availableStatuses[0] || ''; // Set to first available option
            }

            // Populate description history (assuming API returns description_history)
            const historyContainer = document.getElementById('description-history');
                historyContainer.innerHTML = (ticket.history || [])
                    .map(entry => `
                        <div class="history-entry">
                            <div class="history-description">${entry.description}</div>
                            <div class="history-meta">
                                ${entry.edited_by ? `Edited by ${entry.edited_by} • ` : ''}
                                ${this.formatDate(entry.timestamp)} <!-- Fix: Removed extra parenthesis -->
                            </div>
                        </div>
                    `).join('');
            this.currentTicketId = ticketId;
            this.openModal();
        } catch (error) {
            console.error('Error editing ticket:', error);
        }
    }
    // Add date formatting method
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        try {
            const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
            return new Date(dateString).toLocaleDateString('en-US', options);
        } catch (e) {
            console.error('Invalid date format:', dateString);
            return 'N/A';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => new TicketManager());