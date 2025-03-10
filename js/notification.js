class NotificationSystem {
    constructor() {
      this.notificationCount = 0;
      this.initWebSocket();
      this.initEventListeners();
    }
  
    initWebSocket() {
      this.socket = io.connect('http://localhost:3000');
      this.socket.on('newNotification', data => this.showNotification(data));
    }
  
    showNotification(data) {
      this.notificationCount++;
      this.updateBadge();
      
      const notification = document.createElement('div');
      notification.className = 'notification-item';
      notification.innerHTML = `
        <div class="notification-icon">🔔</div>
        <div class="notification-content">
          <p>${data.message}</p>
          <small>${new Date().toLocaleTimeString()}</small>
        </div>
      `;
      
      document.querySelector('.notifications-dropdown').appendChild(notification);
    }
  
    updateBadge() {
      const badge = document.querySelector('.notification-badge');
      badge.textContent = this.notificationCount;
      badge.style.display = this.notificationCount > 0 ? 'block' : 'none';
    }
  
    initEventListeners() {
      document.querySelector('.notifications').addEventListener('click', e => {
        document.querySelector('.notifications-dropdown').classList.toggle('show');
      });
    }
  }
  
  // Initialize notification system
  document.addEventListener('DOMContentLoaded', () => new NotificationSystem());