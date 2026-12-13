import { Link } from "react-router-dom";

function Dashboard() {
  return (
    <section className="dashboard">
      <h1>User Dashboard</h1>
      <p>Welcome to Sahara Nepal AI.</p>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3>AI Assistant</h3>
          <p>Get help from your AI assistant.</p>
          <Link to="/chatbot">Open Chat</Link>
        </div>

        <div className="dashboard-card">
          <h3>Chat History</h3>
          <p>Your previous conversations will appear here.</p>
        </div>

        <div className="dashboard-card">
          <h3>My Profile</h3>
          <p>Manage your account information.</p>
        </div>
      </div>
    </section>
  );
}

export default Dashboard;