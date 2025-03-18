

document.addEventListener('DOMContentLoaded', () => {
    const chatMessages = document.getElementById('chat-messages');
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');
    
    // Handle user input
    function handleQuestion(question) {
        // Add user message
        const userDiv = document.createElement('div');
        userDiv.className = 'message user';
        userDiv.textContent = question;
        chatMessages.appendChild(userDiv);
        
        // Fetch answer from backend
        fetch(`http://localhost:8000/api/faq/?q=${encodeURIComponent(question)}`) 
            .then(response => response.json())
            .then(data => {
                const botDiv = document.createElement('div');
                botDiv.className = 'message bot';
                botDiv.textContent = data[0]?.answer || "I couldn't find an answer to that question. Please contact support.";
                chatMessages.appendChild(botDiv);
                chatMessages.scrollTop = chatMessages.scrollHeight;
            });
        
        userInput.value = '';
    }

    // Event Listeners
    sendButton.addEventListener('click', () => handleQuestion(userInput.value));
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleQuestion(userInput.value);
    });

    // Suggestions click handler
    document.querySelectorAll('.suggestion-btn').forEach(button => {
        button.addEventListener('click', () => handleQuestion(button.textContent));
    });
});
