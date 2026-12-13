import { useState } from "react";
import ChatMessage from "../components/ChatMessage";
import { sendMessage } from "../services/api";

function Chatbot() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "AI",
      message: "Namaste! Welcome to Sahara Nepal AI. How can I help you?"
    }
  ]);
  const [loading, setLoading] = useState(false);

  async function handleSend() {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setMessages((prev) => [
      ...prev,
      { sender: "You", message: userMessage }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await sendMessage(userMessage);

      setMessages((prev) => [
        ...prev,
        {
          sender: "AI",
          message: response.reply
        }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "AI",
          message: "Unable to connect to Sahara AI. Please try again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat-container">
      <h2>Sahara Nepal AI</h2>
      <p>Your intelligent assistant</p>

      <div className="chat-box">
        {messages.map((msg, index) => (
          <ChatMessage
            key={index}
            sender={msg.sender}
            message={msg.message}
          />
        ))}

        {loading && <p> Thinking...</p>}
      </div>

      <div className="chat-input">
        <input
          type="text"
          placeholder="Ask Sahara AI..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
        />

        <button onClick={handleSend} disabled={loading}>
          Send
        </button>
      </div>
    </div>
  );
}

export default Chatbot;