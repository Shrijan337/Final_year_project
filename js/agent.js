class ChatManager {
    constructor() {
        this.socket = null;
        this.currentAgent = null;
        this.notificationSocket = null;
        this.unreadMessages = new Map(); // Map to track unread messages by agent
        this.init();
    }

    init() {
        this.initEventListeners();
        this.loadAgents();
        this.connectNotificationSocket();
    }

    initEventListeners() {
        document.getElementById('agent-chat-send').addEventListener('click', () => this.sendMessage());
        document.getElementById('agent-chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        document.getElementById('end-chat-btn').addEventListener('click', () => this.endChat());
        document.getElementById('department-filter').addEventListener('change', () => this.loadAgents());
    }

    connectNotificationSocket() {
        // Connect to a separate WebSocket for notifications
        this.notificationSocket = new WebSocket(`ws://localhost:8000/ws/chat/notifications/?token=${localStorage.getItem('access_token')}`);
        
        this.notificationSocket.onopen = () => {
            console.log('Notification WebSocket connected');
        };
        
        this.notificationSocket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            
            if (data.type === 'notification') {
                this.handleNotification(data);
            }
        };
        
        this.notificationSocket.onclose = () => {
            console.log('Notification WebSocket closed');
            // Try to reconnect after a delay
            setTimeout(() => this.connectNotificationSocket(), 5000);
        };
    }
    
    handleNotification(data) {
        const agentId = data.agent_id.toString();
        
        // Update unread count
        if (!this.unreadMessages.has(agentId)) {
            this.unreadMessages.set(agentId, 0);
        }
        this.unreadMessages.set(agentId, this.unreadMessages.get(agentId) + 1);
        
        // Update UI to show notification
        const agentCard = document.querySelector(`.agent-card[data-agent-id="${agentId}"]`);
        if (agentCard) {
            // Create or update badge
            let badge = agentCard.querySelector('.unread-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'unread-badge';
                agentCard.appendChild(badge);
            }
            
            badge.textContent = this.unreadMessages.get(agentId);
            badge.style.display = 'flex';
            
            // Highlight the agent card
            agentCard.classList.add('has-notification');
            
            // Add a preview of the message
            let preview = agentCard.querySelector('.message-preview');
            if (!preview) {
                preview = document.createElement('div');
                preview.className = 'message-preview';
                agentCard.querySelector('.agent-info').appendChild(preview);
            }
            preview.textContent = data.message_preview;
            
            // Show desktop notification
            this.showDesktopNotification(data);
        }
    }
    
    showDesktopNotification(data) {
        // Check if the browser supports notifications
        if (!("Notification" in window)) {
            return;
        }
        
        // Check if we already have permission
        if (Notification.permission === "granted") {
            const notification = new Notification(`New message from ${data.username}`, {
                body: data.message_preview,
                icon: '/img/notification-icon.png'
            });
            
            notification.onclick = () => {
                window.focus();
                this.selectAgent(data.agent_id);
            };
        } 
        // Otherwise, ask for permission
        else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    this.showDesktopNotification(data);
                }
            });
        }
    }

    async loadAgents() {
        const department = document.getElementById('department-filter').value;
        try {
            const response = await fetch(`http://localhost:8000/api/api/agents/?department=${department}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) throw new Error('Failed to fetch agents');
            const agents = await response.json();
            this.renderAgents(agents);
            this.bindAgentClicks();
            
            // Restore notification badges
            this.restoreNotificationBadges();

            const container = document.getElementById('agents-list');
            const existingMessage = container.querySelector('.welcome-message');
            if (existingMessage) existingMessage.remove();
            if (agents.length === 0) {
                const noAgentsMsg = document.createElement('div');
                noAgentsMsg.className = 'welcome-message';
                noAgentsMsg.textContent = 'No agents available in this department';
                container.prepend(noAgentsMsg);
            }
        } catch (error) {
            console.error('Error loading agents:', error);
            alert('Failed to load agents. Please try again.');
        }
    }
    
    restoreNotificationBadges() {
        // After rendering agents, restore notification badges
        this.unreadMessages.forEach((count, agentId) => {
            if (count > 0) {
                const agentCard = document.querySelector(`.agent-card[data-agent-id="${agentId}"]`);
                if (agentCard) {
                    // Create badge
                    let badge = document.createElement('div');
                    badge.className = 'unread-badge';
                    badge.textContent = count;
                    agentCard.appendChild(badge);
                    
                    // Highlight card
                    agentCard.classList.add('has-notification');
                }
            }
        });
    }

    renderAgents(agents) {
        const departmentMap = {
            technical: 'Technical Support',
            billing: 'Billing Support',
            general: 'General Support'
        };
        const container = document.getElementById('agents-list');
        container.innerHTML = agents.map(agent => `
            <div class="agent-card status-${agent.status}" data-agent-id="${agent.id}">
                <div class="agent-avatar">
                    <img src="${agent.avatar || 'img/836.jpg'}" alt="${agent.name}">
                    <span class="status-indicator"></span>
                </div>
                <div class="agent-info">
                    <h3 class="agent-name">${agent.name}</h3>
                    <span class="agent-department">${departmentMap[agent.department]}</span>
                </div>
            </div>
        `).join('');
    }

    bindAgentClicks() {
        document.querySelectorAll('.agent-card').forEach(card => {
            card.addEventListener('click', () => {
                this.selectAgent(card.dataset.agentId);
            });
        });
    }
    
    selectAgent(agentId) {
        const card = document.querySelector(`.agent-card[data-agent-id="${agentId}"]`);
        if (!card) return;
        
        document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        
        // Clear notification
        card.classList.remove('has-notification');
        const badge = card.querySelector('.unread-badge');
        if (badge) {
            badge.remove();
        }
        
        // Reset unread count
        this.unreadMessages.set(agentId, 0);
        
        // Clear message preview
        const preview = card.querySelector('.message-preview');
        if (preview) {
            preview.remove();
        }
        
        const agentName = card.querySelector('.agent-name').textContent;
        const agentStatus = card.classList.contains('status-online') ? 'Online' : 
                          card.classList.contains('status-busy') ? 'Busy' : 'Away';
        const agentAvatar = card.querySelector('.agent-avatar img').src;
        const agentDepartment = card.querySelector('.agent-department').textContent;

        document.querySelector('#active-agent-avatar').src = agentAvatar;
        document.querySelector('#active-agent-name').textContent = agentName;
        document.querySelector('#active-agent-status-text').textContent = agentStatus;
        
        // Clear previous messages
        document.getElementById('agent-chat-messages').innerHTML = '';

        // Start the chat
        this.startChat(agentId);
    }

    async loadChatHistory(agentId) {
        try {
            const response = await fetch(`http://localhost:8000/api/api/chat_history/?agent_id=${agentId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) throw new Error('Failed to fetch chat history');
            const messages = await response.json();
            messages.forEach(msg => this.appendMessage(msg.text, msg.sender_type));
        } catch (error) {
            console.error('Error loading chat history:', error);
        }
    }

    startChat(agentId) {
        // Close any existing connection
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.close();
        }
        
        this.currentAgent = agentId;
        this.loadChatHistory(agentId);
        
        // Clear messages container and add connecting message
        const messagesContainer = document.getElementById('agent-chat-messages');
        messagesContainer.innerHTML = '<div class="connecting-message">Connecting to agent...</div>';
        
        // Initialize WebSocket connection
        this.socket = new WebSocket(`ws://localhost:8000/ws/chat/${agentId}/?token=${localStorage.getItem('access_token')}`);

        this.socket.onopen = () => {
            console.log('WebSocket connection established');
            this.toggleChatInterface(true);
            // Remove connecting message if it exists
            const connectingMsg = messagesContainer.querySelector('.connecting-message');
            if (connectingMsg) connectingMsg.remove();
            // Add welcome message
            this.appendSystemMessage('Connected to agent. You can start chatting now.');
        };

        this.socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.appendMessage(data.message, data.sender_type);
        };

        this.socket.onclose = () => {
            console.log('WebSocket connection closed');
            this.toggleChatInterface(false);
            this.appendSystemMessage('Chat session ended.');
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.appendSystemMessage('Error connecting to chat. Please try again.');
            this.toggleChatInterface(false);
        };
    }

    sendMessage() {
        const messageInput = document.getElementById('agent-chat-input');
        const message = messageInput.value.trim();
        if (!message || !this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        
        // Send the message through WebSocket
        this.socket.send(JSON.stringify({ 
            message, 
            sender: 'user',
            agent_id: this.currentAgent
        }));
        
        // Add the message to the chat display immediately
        this.appendMessage(message, 'user');
        
        // Clear the input field
        messageInput.value = '';
    }

    appendMessage(message, senderType) {
        const messagesContainer = document.getElementById('agent-chat-messages');
        const messageElement = document.createElement('div');
        messageElement.className = `message ${senderType}`;
        messageElement.textContent = message;
        messagesContainer.appendChild(messageElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    appendSystemMessage(message) {
        const messagesContainer = document.getElementById('agent-chat-messages');
        const messageElement = document.createElement('div');
        messageElement.className = 'message system';
        messageElement.textContent = message;
        messagesContainer.appendChild(messageElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    endChat() {
        if (this.socket) {
            this.socket.close();
        }
        this.toggleChatInterface(false);
        this.currentAgent = null;
        
        // Update UI to show chat ended
        document.querySelector('#active-agent-name').textContent = 'Select an Agent';
        document.querySelector('#active-agent-status-text').textContent = 'No active chat';
        document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('active'));
        
        // Show welcome message
        const messagesContainer = document.getElementById('agent-chat-messages');
        messagesContainer.innerHTML = '<div class="welcome-message">Select an agent to start chatting</div>';
    }

    toggleChatInterface(active) {
        document.getElementById('agent-chat-input').disabled = !active;
        document.getElementById('agent-chat-send').disabled = !active;
        document.getElementById('end-chat-btn').disabled = !active;
    }
}

document.addEventListener('DOMContentLoaded', () => new ChatManager());