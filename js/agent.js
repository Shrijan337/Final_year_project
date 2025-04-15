class ChatManager {
    constructor() {
        this.socket = null;
        this.currentAgent = null;
        this.currentUser = null;
        this.notificationSocket = null;
        this.unreadMessages = new Map(); // Map to track unread messages by chat ID
        this.activeChats = new Set(); // Track active chat sessions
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
        const userId = data.user_id.toString();
        const username = data.username;
        const messagePreview = data.message_preview;
        
        // Create a unique identifier for this chat
        const chatId = `user-${userId}-agent-${agentId}`;
        
        // Update unread count
        if (!this.unreadMessages.has(chatId)) {
            this.unreadMessages.set(chatId, 0);
        }
        this.unreadMessages.set(chatId, this.unreadMessages.get(chatId) + 1);
        
        // Check if this is a new chat or existing one
        const existingCard = document.querySelector(`.user-chat-card[data-chat-id="${chatId}"]`);
        
        if (existingCard) {
            // Update existing card
            let badge = existingCard.querySelector('.unread-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'unread-badge';
                existingCard.appendChild(badge);
            }
            
            badge.textContent = this.unreadMessages.get(chatId);
            badge.style.display = 'flex';
            
            // Update the message preview
            let preview = existingCard.querySelector('.message-preview');
            if (!preview) {
                preview = document.createElement('div');
                preview.className = 'message-preview';
                existingCard.querySelector('.user-info').appendChild(preview);
            }
            preview.textContent = messagePreview;
            
            // Highlight the card
            existingCard.classList.add('has-notification');
        } else {
            // Create a new chat card for this user
            this.createNewUserChatCard(chatId, userId, username, agentId, messagePreview);
        }
        
        // Show desktop notification
        this.showDesktopNotification(data);
    }
    
    createNewUserChatCard(chatId, userId, username, agentId, messagePreview) {
        // Add this chat to active chats
        this.activeChats.add(chatId);
        
        // Create user chat section if it doesn't exist
        let userChatsSection = document.getElementById('user-chats-section');
        if (!userChatsSection) {
            userChatsSection = document.createElement('div');
            userChatsSection.id = 'user-chats-section';
            userChatsSection.className = 'user-chats-section';
            
            const title = document.createElement('h3');
            title.textContent = 'Active User Chats';
            title.className = 'section-title';
            userChatsSection.appendChild(title);
            
            // Insert before the agents list
            const agentsList = document.querySelector('.agents-list');
            agentsList.parentNode.insertBefore(userChatsSection, agentsList);
        }
        
        // Create the new user card
        const userCard = document.createElement('div');
        userCard.className = 'user-chat-card has-notification';
        userCard.dataset.chatId = chatId;
        userCard.dataset.userId = userId;
        userCard.dataset.agentId = agentId;
        
        userCard.innerHTML = `
            <div class="user-avatar">
                <img src="img/user-default.jpg" alt="${username}">
                <span class="status-indicator online"></span>
            </div>
            <div class="user-info">
                <h3 class="user-name">${username}</h3>
                <div class="message-preview">${messagePreview}</div>
            </div>
            <div class="unread-badge">${this.unreadMessages.get(chatId)}</div>
        `;
        
        // Add click event to open chat
        userCard.addEventListener('click', () => {
            this.selectUserChat(userId, agentId, username);
        });
        
        // Add to the DOM
        userChatsSection.appendChild(userCard);
    }
    
    selectUserChat(userId, agentId, username) {
        const chatId = `user-${userId}-agent-${agentId}`;
        
        // Update UI to show active chat
        document.querySelectorAll('.user-chat-card').forEach(c => c.classList.remove('active'));
        document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('active'));
        
        const card = document.querySelector(`.user-chat-card[data-chat-id="${chatId}"]`);
        if (card) {
            card.classList.add('active');
            card.classList.remove('has-notification');
            
            // Clear notification badge
            const badge = card.querySelector('.unread-badge');
            if (badge) {
                badge.style.display = 'none';
            }
            
            // Reset unread count
            this.unreadMessages.set(chatId, 0);
        }
        
        // Update chat header
        document.querySelector('#active-agent-name').textContent = `Chat with ${username}`;
        document.querySelector('#active-agent-status-text').textContent = 'Active';
        
        // Clear previous messages
        document.getElementById('agent-chat-messages').innerHTML = '';
        
        // Load chat history and start chat socket
        this.loadUserChatHistory(userId, agentId);
        this.startUserChat(userId, agentId);
    }
    
    async loadUserChatHistory(userId, agentId) {
        try {
            const response = await fetch(`http://localhost:8000/api/api/chat_history/?agent_id=${agentId}&user_id=${userId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) throw new Error('Failed to fetch chat history');
            const messages = await response.json();
            
            // Clear existing messages
            const messagesContainer = document.getElementById('agent-chat-messages');
            messagesContainer.innerHTML = '';
            
            // Add messages to chat
            messages.forEach(msg => this.appendMessage(msg.text, msg.sender_type));
            
            // Scroll to bottom
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        } catch (error) {
            console.error('Error loading chat history:', error);
            this.appendSystemMessage('Error loading chat history');
        }
    }
    
    startUserChat(userId, agentId) {
        // Close any existing connection
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.close();
        }
        
        this.currentAgent = agentId;
        this.currentUser = userId;
        
        // Clear messages container and add connecting message
        const messagesContainer = document.getElementById('agent-chat-messages');
        const connectingMsg = document.createElement('div');
        connectingMsg.className = 'connecting-message';
        connectingMsg.textContent = 'Connecting to user chat...';
        messagesContainer.appendChild(connectingMsg);
        
        // Initialize WebSocket connection
        this.socket = new WebSocket(`ws://localhost:8000/ws/chat/${agentId}/?token=${localStorage.getItem('access_token')}`);

        this.socket.onopen = () => {
            console.log('WebSocket connection established');
            this.toggleChatInterface(true);
            // Remove connecting message if it exists
            const connectingMsg = messagesContainer.querySelector('.connecting-message');
            if (connectingMsg) connectingMsg.remove();
            // Add welcome message
            this.appendSystemMessage('Connected to user chat. You can start chatting now.');
            
            // Send a join message to ensure we're subscribed to the right channel
            this.socket.send(JSON.stringify({
                action: 'join',
                agent_id: agentId,
                customer_id: userId
            }));
        };

        this.socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.message) {
                this.appendMessage(data.message, data.sender_type);
            }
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
                this.selectUserChat(data.user_id, data.agent_id, data.username);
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
        this.unreadMessages.forEach((count, chatId) => {
            if (count > 0) {
                const userCard = document.querySelector(`.user-chat-card[data-chat-id="${chatId}"]`);
                if (userCard) {
                    // Create badge
                    let badge = document.createElement('div');
                    badge.className = 'unread-badge';
                    badge.textContent = count;
                    userCard.appendChild(badge);
                    
                    // Highlight card
                    userCard.classList.add('has-notification');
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
        document.querySelectorAll('.user-chat-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        
        // Clear notification
        card.classList.remove('has-notification');
        const badge = card.querySelector('.unread-badge');
        if (badge) {
            badge.remove();
        }
        
        // Reset current user
        this.currentUser = null;
        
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
            
            // Clear existing messages
            const messagesContainer = document.getElementById('agent-chat-messages');
            messagesContainer.innerHTML = '';
            
            // Add messages
            messages.forEach(msg => this.appendMessage(msg.text, msg.sender_type));
            
            // Scroll to bottom
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        } catch (error) {
            console.error('Error loading chat history:', error);
            this.appendSystemMessage('Error loading chat history');
        }
    }

    startChat(agentId) {
        // Close any existing connection
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.close();
        }
        
        this.currentAgent = agentId;
        this.currentUser = null;
        this.loadChatHistory(agentId);
        
        // Clear messages container and add connecting message
        const messagesContainer = document.getElementById('agent-chat-messages');
        const connectingMsg = document.createElement('div');
        connectingMsg.className = 'connecting-message';
        connectingMsg.textContent = 'Connecting to agent...';
        messagesContainer.appendChild(connectingMsg);
        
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
            if (data.message) {
                this.appendMessage(data.message, data.sender_type);
            }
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
        
        // Prepare message data
        const messageData = { 
            message,
            sender: 'agent',
            agent_id: this.currentAgent
        };
        
        // If we're chatting with a specific user, include their ID
        if (this.currentUser) {
            messageData.customer_id = this.currentUser;
        }
        
        // Send the message through WebSocket
        this.socket.send(JSON.stringify(messageData));
        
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
        this.currentUser = null;
        
        // Update UI to show chat ended
        document.querySelector('#active-agent-name').textContent = 'Select an Agent';
        document.querySelector('#active-agent-status-text').textContent = 'No active chat';
        document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('active'));
        document.querySelectorAll('.user-chat-card').forEach(c => c.classList.remove('active'));
        
        // Show welcome message
        const messagesContainer = document.getElementById('agent-chat-messages');
        messagesContainer.innerHTML = '<div class="welcome-message">Select an agent or user to start chatting</div>';
    }

    toggleChatInterface(active) {
        document.getElementById('agent-chat-input').disabled = !active;
        document.getElementById('agent-chat-send').disabled = !active;
        document.getElementById('end-chat-btn').disabled = !active;
    }
}

document.addEventListener('DOMContentLoaded', () => new ChatManager());