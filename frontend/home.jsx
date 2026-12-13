import { Link } from "react-router-dom";

function Home() {
  return (
    <section className="hero">
      <div className="hero-content">
        <h1>
          Welcome to <span>Sahara Nepal AI</span>
        </h1>

        <p>
          Your intelligent AI assistant designed to provide
          helpful information and support.
        </p>

        <Link to="/chatbot">
          <button>Start Chatting</button>
        </Link>
      </div>

      <div className="hero-card">
        <h2>🤖 Sahara AI</h2>
        <p>Your AI-powered assistant</p>
        <div className="preview">
          <p><b>You:</b> Namaste!</p>
          <p><b>AI:</b> Namaste! How can I help you?</p>
        </div>
      </div>
    </section>
  );
}

export default Home;