class ChatManager {
    constructor() {
        this.socket = null;
        this.currentAgent = null;
        this.init();
    }

    init() {
        this.initEventListeners();
        this.loadAgents();
    }

    initEventListeners() {
        document.getElementById('agent-chat-send').addEventListener('click', () => this.sendMessage());
        document.getElementById('end-chat-btn').addEventListener('click', () => this.endChat());
        document.getElementById('department-filter').addEventListener('change', () => this.loadAgents());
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
                document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                
                const agentName = card.querySelector('.agent-name').textContent;
                const agentStatus = card.classList.contains('online') ? 'Online' : 
                                  card.classList.contains('busy') ? 'Busy' : 'Away';
                const agentAvatar = card.querySelector('.agent-avatar img').src;
                const agentDepartment = card.querySelector('.agent-department').textContent;

                document.querySelector('#active-agent-avatar').src = agentAvatar;
                document.querySelector('#active-agent-name').textContent = agentName;
                document.querySelector('#active-agent-status-text').textContent = agentStatus;
                // document.querySelector('#agent-department').textContent = agentDepartment;
                
                const departmentElement = document.querySelector('#active-agent-department');
                if (departmentElement) {
                    departmentElement.textContent = agentDepartment;
                }

                // Clear previous messages to avoid appending issue
                document.getElementById('agent-chat-messages').innerHTML = '';

                // Start the chat
                this.startChat(card.dataset.agentId);
            });
        });
    }

    async loadChatHistory(agentId) {
        try {
            const response = await fetch(`http://localhost:8000/api/api/chat_history/?agent_id=${agentId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                    'Content-Type': 'application/json'
                }
            });
            const messages = await response.json();
            messages.forEach(msg => this.appendMessage(msg.text, msg.sender_type));
        } catch (error) {
            console.error('Error loading chat history:', error);
        }
    }

    startChat(agentId) {
        
        this.currentAgent = agentId;
        this.loadChatHistory(agentId);
        this.socket = new WebSocket(`ws://localhost:8000/ws/chat/${agentId}/?token=${localStorage.getItem('access_token')}`);

        this.socket.onopen = () => {
            console.log('WebSocket connection established');
            this.toggleChatInterface(true);
        };

        this.socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.appendMessage(data.message, data.sender_type);
        };

        this.socket.onclose = () => {
            console.log('WebSocket connection closed');
            this.toggleChatInterface(false);
            alert('Chat connection closed.');
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            alert('Unable to connect to chat. Please try again.');
        };
    }

    sendMessage() {
        const messageInput = document.getElementById('agent-chat-input');
        const message = messageInput.value.trim();
        if (!message || !this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        this.socket.send(JSON.stringify({ message, sender: 'user' }));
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

    endChat() {
        if (this.socket) this.socket.close();
        this.toggleChatInterface(false);
        this.currentAgent = null;
    }

    toggleChatInterface(active) {
        document.getElementById('agent-chat-input').disabled = !active;
        document.getElementById('agent-chat-send').disabled = !active;
        document.getElementById('end-chat-btn').disabled = !active;
    }
}

document.addEventListener('DOMContentLoaded', () => new ChatManager());