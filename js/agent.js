class ChatManager {
  constructor() {
      this.socket = null;
      this.currentAgent = null;
      this.init();
  }

  init() {
    console.log('init')
    this.initEventListeners();
    this.loadAgents();
    console.log('init')
  }

  initEventListeners() {
      document.getElementById('agent-chat-send').addEventListener('click', () => this.sendMessage());
      document.getElementById('end-chat-btn').addEventListener('click', () => this.endChat());
      document.getElementById('department-filter').addEventListener('change', () => this.loadAgents());
  }

  async loadAgents() {
      const department = document.getElementById('department-filter').value;
      console.log('department', department);
      try {
          const response = await fetch(`http://localhost:8000/api/agents/?department=${department}`);
          const agents = await response.json();
          this.renderAgents(agents);
          this.bindAgentClicks();
      } catch (error) {
          console.error('Error loading agents:', error);
      }
  }

  renderAgents(agents) {
    const departmentMap = {
        'technical': 'Technical Support',
        'billing': 'Billing Support',
        'general': 'General Support'
    };
    const container = document.getElementById('agents-list');
    container.innerHTML = agents.map(agent => `
        <div class="agent-card ${agent.status}" data-agent-id="${agent.id}">
            <div class="agent-avatar">
                <img src="${agent.avatar || 'img/default-avatar.png'}" alt="${agent.name}">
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
        card.addEventListener('click', (e) => {
            console.log('agent', card);
            document.querySelectorAll('.agent-card').forEach(c => 
                c.classList.remove('active')
            );            
            card.classList.add('active');
            
            // Update chat header
            const agentName = card.querySelector('.agent-name').textContent;
            const agentStatus = card.classList.contains('online') ? 'Online' : 
                              card.classList.contains('busy') ? 'Busy' : 'Away';
            document.querySelector('#active-agent-name').textContent = agentName;
            document.querySelector('#active-agent-status-text').textContent = agentStatus;
            
            this.startChat(card.dataset.agentId);
        });
    });
  }

  async loadAgents() {
    const department = document.getElementById('department-filter').value;
    try {
        const response = await fetch(`http://localhost:8000/api/agents/?department=${department}`);
        if (!response.ok) throw new Error('Failed to fetch');
        const agents = await response.json();
        this.renderAgents(agents);
        this.bindAgentClicks();
        
        // Show/hide no agents message
        const noAgentsMsg = document.createElement('div');
        noAgentsMsg.className = 'welcome-message';
        noAgentsMsg.textContent = 'No agents available in this department';
        document.getElementById('agents-list').prepend(
            // agents.length === 0 ? noAgentsMsg : null
        );
    } catch (error) {
        console.error('Error loading agents:', error);
    }
}

  startChat(agentId) {
      this.currentAgent = agentId;

      // Connect to Django Channels WebSocket
      this.socket = new WebSocket(`ws://localhost:8000/ws/chat/${agentId}/`);

      this.socket.onopen = () => {
          console.log('WebSocket connection established');
          this.toggleChatInterface(true);
      };

      this.socket.onmessage = (event) => {
          const data = JSON.parse(event.data);
          console.log('message data',data)
          this.appendMessage(data.message, data.sender);
      };

      this.socket.onclose = () => {
          console.log('WebSocket connection closed');
          this.toggleChatInterface(false);
      };

      this.socket.onerror = (error) => {
          console.error('WebSocket error:', error);
      };
  }

  sendMessage() {
      const messageInput = document.getElementById('agent-chat-input');
      const message = messageInput.value.trim();

      if (message && this.socket) {
          this.socket.send(JSON.stringify({
              message,
              sender: 'user'
          }));

        //   this.appendMessage(message, 'user');
          messageInput.value = '';
      }
  }

  appendMessage(message, sender) {
      const messagesContainer = document.getElementById('agent-chat-messages');
      const messageElement = document.createElement('div');
      messageElement.className = `message ${sender}`;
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
  }

  toggleChatInterface(active) {
      document.getElementById('agent-chat-input').disabled = !active;
      document.getElementById('agent-chat-send').disabled = !active;
      document.getElementById('end-chat-btn').disabled = !active;
  }
}

// Initialize chat manager
document.addEventListener('DOMContentLoaded', () => new ChatManager());