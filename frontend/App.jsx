
import { useEffect, useState } from "react";
import "./App.css";
import {
  loginUser,
  sendMessage as sendChatMessage,
  signupUser,
  submitIncident,
} from "./service/api";

const emergencyNumbers = [
  { name: "Nepal Police", number: "100", icon: "🚓" },
  { name: "Fire Brigade", number: "101", icon: "🚒" },
  { name: "Ambulance", number: "102", icon: "🚑" },
];

const provincialHospitals = [
  {
    province: "Koshi",
    name: "B.P. Koirala Institute of Health Sciences",
    location: "Dharan",
    phones: ["+977 25 525 555"],
    website: "https://www.bpkihs.edu/contact",
  },
  {
    province: "Madhesh",
    name: "Madhesh Institute of Health Sciences",
    location: "Janakpurdham",
    phones: ["+977 41 590 867", "+977 41 590 868"],
    website: "https://mihs.edu.np/contact",
  },
  {
    province: "Bagmati",
    name: "Patan Hospital",
    location: "Lalitpur",
    phones: ["+977 1 5422 278", "+977 1 5422 266"],
    ambulance: "+977 9840255888",
    website: "https://web.pahs.edu.np/contact-us/",
  },
  {
    province: "Gandaki",
    name: "Western Regional Hospital (PoAHS)",
    location: "Pokhara",
    phones: ["+977 61 570 066", "+977 61 570 067 (hotline)"],
    website: "https://poahs.edu.np/contact-us/",
  },
  {
    province: "Lumbini",
    name: "Lumbini Provincial Hospital",
    location: "Butwal",
    phones: ["+977 71 532 248 (administration)"],
    website: "https://lphospital.gov.np/",
  },
  {
    province: "Karnali",
    name: "Karnali Academy of Health Sciences Teaching Hospital",
    location: "Jumla",
    phones: ["+977 87 520 115 (hospital)", "+977 87 520 355 (administration)"],
    website: "https://kahs.edu.np/",
  },
  {
    province: "Sudurpashchim",
    name: "Seti Provincial Hospital",
    location: "Dhangadhi",
    phones: ["+977 91 525 911"],
    website: "https://sph.gov.np/",
  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(
    () => window.localStorage.getItem("sahara-theme") !== "light"
  );
  const [page, setPage] = useState("Home");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "AI",
      text: "Namaste! Welcome to Sahara Nepal AI. How can I help you?"
    }
  ]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    location: "",
    category: "Other",
    description: ""
  });
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [signupForm, setSignupForm] = useState({ name: "", email: "", password: "" });
  const [reportImage, setReportImage] = useState(null);
  const [reportResult, setReportResult] = useState(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  const sendMessage = async () => {
    if (!message.trim()) return;
    const userMessage = message.trim();
    setMessages((previous) => [...previous, { sender: "You", text: userMessage }]);
    setMessage("");

    try {
      const data = await sendChatMessage(userMessage);
      setMessages((previous) => [...previous, { sender: "AI", text: data.reply }]);
    } catch {
      setMessages((previous) => [
        ...previous,
        { sender: "AI", text: "Unable to connect to Sahara AI. Please try again." }
      ]);
    }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setSubmittingReport(true);
    setReportResult(null);
    try {
      const result = await submitIncident({
        ...form,
        image_data: reportImage?.data,
        image_mime: reportImage?.mime,
      });
      setReportResult(result.incident);
      alert("Incident report submitted successfully!");
      setForm({
        name: "",
        phone: "",
        location: "",
        category: "Other",
        description: ""
      });
      setReportImage(null);
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const data = await loginUser(loginForm.email, loginForm.password);
      alert(`Welcome, ${data.user.name}!`);
    } catch (error) {
      alert(error.message);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      await signupUser(signupForm.name, signupForm.email, signupForm.password);
      alert("Account created successfully!");
      setSignupForm({ name: "", email: "", password: "" });
      setPage("Login");
    } catch (error) {
      alert(error.message);
    }
  };

  const menu = ["Home", "Dashboard", "Report Incident", "AI Assistant", "Emergency"];

  useEffect(() => {
    window.localStorage.setItem("sahara-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  return (
    <div className={`app${darkMode ? " dark-mode" : ""}`}>
      <header className="navbar">
        <div className="brand" onClick={() => setPage("Home")}>
          <span className="brand-icon">✚</span>
          <div>
            <h2>SAHARA <span>NEPAL</span></h2>
            <small>AI PUBLIC SAFETY SYSTEM</small>
          </div>
        </div>

        <nav>
          {menu.map((item) => (
            <button
              key={item}
              className={page === item ? "active" : ""}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <button className="login-btn" onClick={() => setPage("Login")}>
          Login
        </button>
        <button
          className="theme-toggle"
          type="button"
          aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}
          aria-pressed={darkMode}
          onClick={() => setDarkMode((enabled) => !enabled)}
        >
          {darkMode ? "☀️ Light" : "🌙 Dark"}
        </button>
      </header>

      <main>
        {page === "Home" && (
          <section className="hero">
            <div className="hero-content">
              <span className="tag">AI POWERED PUBLIC SAFETY</span>
              <h1>Your Safety.<br />
                <span>Our Priority.</span>
              </h1>
              <p>
                Sahara Nepal AI helps people report incidents,
                access emergency services and receive AI-powered
                safety guidance.
              </p>

              <div className="hero-buttons">
                <button onClick={() => setPage("Dashboard")}>
                  Get Started →
                </button>
                <button onClick={() => setPage("Report Incident")}>
                  Report an Incident →
                </button>
                <button className="secondary"
                  onClick={() => setPage("AI Assistant")}>
                  Talk to AI
                </button>
              </div>

              <div className="hero-stats">
                <div><h2>24/7</h2><p>Safety Support</p></div>
                <div><h2>AI</h2><p>Smart Assistance</p></div>
                <div><h2>Nepal</h2><p>Community Focus</p></div>
              </div>
            </div>

            <div className="hero-image">
            <div className="shield" aria-hidden="true">🛡️</div>
            <h2>SAFETY FIRST</h2>
            <p>Get practical guidance and report local safety concerns.</p>
            <div className="status">● COMMUNITY SAFETY SUPPORT</div>
            </div>
          </section>
        )}

        {page === "Dashboard" && (
          <section className="section">
            <h1>Welcome to Your Dashboard</h1>
            <p>Manage your safety activities from one place.</p>

            <div className="cards">
              <div className="card">
                <span>🤖</span>
                <h2>AI Assistant</h2>
                <p>Get safety guidance and assistance.</p>
                <button onClick={() => setPage("AI Assistant")}>Open Assistant</button>
              </div>

              <div className="card">
                <span>📝</span>
                <h2>Report Incident</h2>
                <p>Submit an incident report.</p>
                <button onClick={() => setPage("Report Incident")}>Report Now</button>
              </div>

              <div className="card">
                <span>🚨</span>
                <h2>Emergency Support</h2>
                <p>Find important emergency contacts.</p>
                <button onClick={() => setPage("Emergency")}>View Contacts</button>
              </div>
            </div>
          </section>
        )}

        {page === "Report Incident" && (
          <section className="section">
            <div className="form-card">
              <h1>Report an Incident</h1>
              <p>Provide information about the incident.</p>

              <form onSubmit={submitReport}>
                <label>Full Name</label>
                <input required placeholder="Enter your name"
                  value={form.name}
                  onChange={e => setForm({...form, name:e.target.value})}/>

                <label>Phone Number</label>
                <input required placeholder="Enter phone number"
                  value={form.phone}
                  onChange={e => setForm({...form, phone:e.target.value})}/>

                <label>Incident Location</label>
                <input required placeholder="Enter your location"
                  value={form.location}
                  onChange={e => setForm({...form, location:e.target.value})}/>

                <label>Incident Category</label>
                <select value={form.category}
                  onChange={e => setForm({...form, category:e.target.value})}>
                  <option>Other</option>
                  <option>Accident</option>
                  <option>Fire</option>
                  <option>Medical Emergency</option>
                  <option>Public Safety</option>
                  <option>Natural Disaster</option>
                </select>

                <label>Incident Description</label>
                <textarea required placeholder="Describe the incident..."
                  value={form.description}
                  onChange={e => setForm({...form, description:e.target.value})}/>

                <label htmlFor="incident-image">Photo (optional)</label>
                <input
                  id="incident-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={event => {
                    const file = event.target.files?.[0];
                    if (!file) {
                      setReportImage(null);
                      return;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      alert("Please choose an image smaller than 5 MB.");
                      event.target.value = "";
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      const dataUrl = reader.result;
                      if (typeof dataUrl === "string") {
                        setReportImage({
                          data: dataUrl.split(",")[1],
                          mime: file.type,
                          preview: dataUrl,
                        });
                      }
                    };
                    reader.onerror = () => alert("Could not read the selected image.");
                    reader.readAsDataURL(file);
                  }}
                />
                {reportImage && (
                  <img className="incident-preview" src={reportImage.preview} alt="Selected incident" />
                )}
                <p className="form-note">
                  The photo is saved with your report. If Gemini is configured, the photo and description are also sent for an advisory assessment.
                </p>
                <button type="submit" disabled={submittingReport}>
                  {submittingReport ? "Assessing and submitting..." : "Submit Report"}
                </button>
              </form>
              {reportResult && (
                <div className={`assessment assessment-${reportResult.danger_level.toLowerCase()}`} role="status">
                  <h2>Advisory danger level: {reportResult.danger_level}</h2>
                  <p>{reportResult.solution}</p>
                  {reportResult.analysis_note && <p>{reportResult.analysis_note}</p>}
                  <small>Automated guidance can be wrong. For immediate danger, contact emergency services directly.</small>
                </div>
              )}
            </div>
          </section>
        )}

        {page === "AI Assistant" && (
          <section className="section">
            <div className="chat-card">
              <div className="chat-header">
                <div>
                  <h2>🤖 Sahara AI Assistant</h2>
                  <small>Public Safety Support</small>
                </div>
                <span className="online">● Safety guidance</span>
              </div>

              <div className="chat-messages">
                {messages.map((msg, i) => (
                  <div key={i} className={`message ${msg.sender === "You" ? "user" : ""}`}>
                    <b>{msg.sender}</b>
                    <p>{msg.text}</p>
                  </div>
                ))}
              </div>

              <div className="chat-input">
                <input
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && sendMessage()}
                  placeholder="Ask something about safety..."
                />
                <button onClick={sendMessage}>Send ↑</button>
              </div>
            </div>
          </section>
        )}

        {page === "Emergency" && (
          <section className="section">
            <h1>Emergency Contacts</h1>
            <p>National emergency short codes and selected referral hospitals by province.</p>

            <div className="cards emergency-grid">
              {emergencyNumbers.map(({ name, number, icon }) => (
                <article className="card emergency" key={number}>
                  <span aria-hidden="true">{icon}</span>
                  <h2>{name}</h2>
                  <a className="emergency-number" href={`tel:${number}`}>{number}</a>
                  <a className="call-link" href={`tel:${number}`}>Call {name}</a>
                </article>
              ))}
            </div>

            <h2 className="directory-heading">Hospitals by Province</h2>
            <div className="cards hospital-grid">
              {provincialHospitals.map((hospital) => (
                <article className="card hospital-card" key={hospital.province}>
                  <span className="province-label">{hospital.province} Province</span>
                  <h2>{hospital.name}</h2>
                  <p>{hospital.location}</p>
                  <div className="hospital-phones">
                    {hospital.phones.map((phone) => (
                      <a key={phone} href={`tel:${phone.replace(/[^\d+]/g, "")}`}>
                        {phone}
                      </a>
                    ))}
                    {hospital.ambulance && (
                      <a href={`tel:${hospital.ambulance.replace(/[^\d+]/g, "")}`}>
                        Ambulance: {hospital.ambulance}
                      </a>
                    )}
                  </div>
                  <a className="source-link" href={hospital.website} target="_blank" rel="noreferrer">
                    Hospital contact page
                  </a>
                </article>
              ))}
            </div>
            <p className="notice">
              These are selected hospital switchboards, not a complete hospital list. Phone numbers and service availability can change; confirm details on each hospital's official page. If a short code does not connect, try the hospital directly.
            </p>
          </section>
        )}

        {page === "Login" && (
          <section className="section">
            <div className="form-card">
              <h1>Welcome Back</h1>
              <p>Login to Sahara Nepal AI</p>
              <form onSubmit={handleLogin}>
                <label>Email</label>
                <input type="email" required placeholder="Enter email"
                  value={loginForm.email}
                  onChange={e => setLoginForm({...loginForm, email: e.target.value})}/>
                <label>Password</label>
                <input type="password" required placeholder="Enter password"
                  value={loginForm.password}
                  onChange={e => setLoginForm({...loginForm, password: e.target.value})}/>
                <button>Login</button>
              </form>
              <p>Don't have an account?
                <button className="text-btn" onClick={() => setPage("Signup")}>Sign Up</button>
              </p>
            </div>
          </section>
        )}

        {page === "Signup" && (
          <section className="section">
            <div className="form-card">
              <h1>Create Account</h1>
              <p>Join Sahara Nepal AI</p>
              <form onSubmit={handleSignup}>
                <label>Full Name</label>
                <input required minLength="2" placeholder="Your name"
                  value={signupForm.name}
                  onChange={e => setSignupForm({...signupForm, name: e.target.value})}/>
                <label>Email</label>
                <input type="email" required placeholder="Your email"
                  value={signupForm.email}
                  onChange={e => setSignupForm({...signupForm, email: e.target.value})}/>
                <label>Password</label>
                <input type="password" required minLength="8" placeholder="Create password"
                  value={signupForm.password}
                  onChange={e => setSignupForm({...signupForm, password: e.target.value})}/>
                <button>Create Account</button>
              </form>
              <p>Already registered?
                <button className="text-btn" onClick={() => setPage("Login")}>Login</button>
              </p>
            </div>
          </section>
        )}
      </main>

      <footer>
        <h2>✚ SAHARA NEPAL AI</h2>
        <p>Technology for a safer Nepal.</p>
        <small>© 2026 Sahara Nepal AI | Third Semester Project</small>
      </footer>
    </div>
  );
}
