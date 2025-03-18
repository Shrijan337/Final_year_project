class UserChatPanel {
    constructor() {
        this.socket = null;
        this.agentId = null;
        this.init();
    }

    init() {
        this.initEventListeners();
        this.loadAgents();
    }

    initEventListeners() {
        document.getElementById('connect-btn').addEventListener('click', () => this.connectToAgent());
        document.getElementById('disconnect-btn').addEventListener('click', () => this.disconnectFromAgent());
        document.getElementById('send-btn').addEventListener('click', () => this.sendMessage());
        document.getElementById('message-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
    }

    async loadAgents() {
        try {
            const response = await fetch('http://localhost:8000/api/agents/');
            if (!response.ok) throw new Error('Failed to fetch agents');
            
            const agents = await response.json();
            const select = document.getElementById('agent-select');
            
            agents.forEach(agent => {
                const option = document.createElement('option');
                option.value = agent.id;
                option.textContent = `${agent.name} (${agent.department_display})`;
                select.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading agents:', error);
            this.updateStatus('Failed to load agents. Please check console for details.', true);
        }
    }

    connectToAgent() {
        const agentSelect = document.getElementById('agent-select');
        this.agentId = agentSelect.value;
        
        if (!this.agentId) {
            this.updateStatus('Please select an agent first', true);
            return;
        }

        // Create WebSocket connection
        const wsProtocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
        const wsUrl = `http://localhost:8000/ws/chat/${this.agentId}/`;
        
        this.socket = new WebSocket(wsUrl);
        
        this.socket.onopen = () => {
            console.log('WebSocket connection established');
            this.updateStatus(`Connected to agent #${this.agentId}`);
            this.toggleChatInterface(true);
            
            // Clear chat area
            const chatArea = document.getElementById('chat-area');
            chatArea.innerHTML = '';
            
            // Add system message
            this.appendMessage('You are now connected to the agent. Start typing to chat.', 'system');
        };
        
        this.socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.appendMessage(data.message, data.sender);
        };
        
        this.socket.onclose = () => {
            console.log('WebSocket connection closed');
            this.updateStatus('Disconnected from agent', true);
            this.toggleChatInterface(false);
        };
        
        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.updateStatus('Connection error. See console for details.', true);
            this.toggleChatInterface(false);
        };
    }

    disconnectFromAgent() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        this.toggleChatInterface(false);
        this.updateStatus('Not connected to any agent');
    }

    sendMessage() {
        const messageInput = document.getElementById('message-input');
        const message = messageInput.value.trim();
        
        if (message && this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                message,
                sender: 'user'
            }));
            
            this.appendMessage(message, 'user');
            messageInput.value = '';
            messageInput.focus();
        }
    }

    appendMessage(message, sender) {
        const chatArea = document.getElementById('chat-area');
        const messageElement = document.createElement('div');
        
        if (sender === 'system') {
            messageElement.className = 'welcome-message';
        } else {
            messageElement.className = `message ${sender}`;
        }
        
        messageElement.textContent = message;
        chatArea.appendChild(messageElement);
        chatArea.scrollTop = chatArea.scrollHeight;
    }

    toggleChatInterface(active) {
        document.getElementById('message-input').disabled = !active;
        document.getElementById('send-btn').disabled = !active;
        document.getElementById('connect-btn').disabled = active;
        document.getElementById('disconnect-btn').disabled = !active;
        document.getElementById('agent-select').disabled = active;
    }

    updateStatus(message, isError = false) {
        const statusElement = document.getElementById('connection-status');
        statusElement.textContent = message;
        statusElement.style.color = isError ? '#f44336' : '#4caf50';
    }
}

// Initialize user chat panel when DOM is loaded
document.addEventListener('DOMContentLoaded', () => new UserChatPanel());