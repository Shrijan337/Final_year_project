class ChatManager {
  constructor() {
      this.socket = null; // No longer using Socket.IO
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
          const response = await fetch(`http://localhost:8000/api/agents/?department=${department}`);
          const agents = await response.json();
          this.renderAgents(agents);
          this.bindAgentClicks();
      } catch (error) {
          console.error('Error loading agents:', error);
      }
  }

  renderAgents(agents) {
      const container = document.getElementById('agents-list');
      container.innerHTML = agents.map(agent => `
          <div class="agent-card ${agent.status}" data-agent-id="${agent.id}">
              <div class="agent-avatar">
                  <img src="${agent.avatar}" alt="${agent.name}">
                  <span class="status-indicator"></span>
              </div>
              <div class="agent-info">
                  <h3 class="agent-name">${agent.name}</h3>
                  <span class="agent-department">${agent.department}</span>
              </div>
          </div>
      `).join('');
  }

  bindAgentClicks() {
      document.querySelectorAll('.agent-card').forEach(card => {
          card.addEventListener('click', () => {
              document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('active'));
              card.classList.add('active');
              this.startChat(card.dataset.agentId);
          });
      });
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

          this.appendMessage(message, 'user');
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
      document.getElementById('agent-chat-input').enable = !active;
      document.getElementById('agent-chat-send').enable = !active;
      document.getElementById('end-chat-btn').enable = !active;
  }
}

// Initialize chat manager
document.addEventListener('DOMContentLoaded', () => new ChatManager());