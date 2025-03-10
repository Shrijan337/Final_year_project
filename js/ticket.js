class TicketManager {
    constructor() {
        this.modal = document.getElementById('ticket-modal');
        this.ticketForm = document.getElementById('ticketForm');
        this.newTicketBtn = document.getElementById('new-ticket-btn');
        this.closeBtn = document.querySelector('.close');
        this.ticketContainer = document.getElementById('ticket-container');
        this.statusFilter = document.getElementById('status-filter');
        this.priorityFilter = document.getElementById('priority-filter');
        this.searchInput = document.querySelector('.search-bar input');
        
        this.initEventListeners();
        this.loadTickets();
    }

    initEventListeners() {
        this.newTicketBtn.addEventListener('click', () => this.openModal());
        this.closeBtn.addEventListener('click', () => this.closeModal());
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

        this.statusFilter.addEventListener('change', () => this.loadTickets());
        this.priorityFilter.addEventListener('change', () => this.loadTickets());
        this.searchInput.addEventListener('input', () => this.loadTickets());
    }

    // Modal handling methods
    openModal() {
        this.modal.style.display = 'block';
    }

    closeModal() {
        this.modal.style.display = 'none';
        this.ticketForm.reset();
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
                credentials: 'include'
            });
            const tickets = await response.json();
            this.renderTickets(tickets);
        } catch (error) {
            console.error('Error loading tickets:', error);
        }
    }

    renderTickets(tickets) {
        this.ticketContainer.innerHTML = tickets.map(ticket => `
            <div class="ticket-row" data-ticket-id="${ticket.id}">
                <span>#${ticket.id}</span>
                <span>${ticket.subject}</span>
                <span>${ticket.customer}</span>
                <span class="status ${ticket.status}">${ticket.status}</span>
                <span class="priority ${ticket.priority}">${ticket.priority}</span>
                <span>${new Date(ticket.created).toLocaleDateString()}</span>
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
        ticketData.customer = "John Doe"; // Consider getting from Django session

        try {
            const response = await fetch('http://localhost:8000/api/tickets/', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCookie('csrftoken')
                },
                credentials: 'include',
                body: JSON.stringify(ticketData)
            });
            if (response.ok) {
                this.closeModal();
                this.loadTickets();
            }
        } catch (error) {
            console.error('Error submitting ticket:', error);
        }
    }

    async deleteTicket(ticketId) {
        if (confirm('Are you sure you want to delete this ticket?')) {
            try {
                await fetch(`http://localhost:8000/api/tickets/${ticketId}/`, {
                    method: 'DELETE',
                    headers: {
                        'X-CSRFToken': this.getCookie('csrftoken')
                    },
                    credentials: 'include'
                });
                this.loadTickets();
            } catch (error) {
                console.error('Error deleting ticket:', error);
            }
        }
    }

    async editTicket(ticketId) {
        try {
            const response = await fetch(`http://localhost:8000/api/tickets/${ticketId}/`, {
                credentials: 'include'
            });
            const ticket = await response.json();
            
            // Populate form fields
            document.getElementById('subject').value = ticket.subject;
            document.getElementById('description').value = ticket.description;
            document.getElementById('priority').value = ticket.priority;
            document.getElementById('status').value = ticket.status;
            
            this.openModal();

            // Update form submit handler for editing
            this.ticketForm.onsubmit = async (e) => {
                e.preventDefault();
                const updatedData = Object.fromEntries(new FormData(this.ticketForm));
                await fetch(`http://localhost:8000/api/tickets/${ticketId}/`, {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json',
                        'X-CSRFToken': this.getCookie('csrftoken')
                    },
                    credentials: 'include',
                    body: JSON.stringify(updatedData)
                });
                this.closeModal();
                this.loadTickets();
            };
        } catch (error) {
            console.error('Error editing ticket:', error);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => new TicketManager());