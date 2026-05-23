import { useState } from "react";
import { useApp } from "../context/AppContext";
import API from "../api";
import botAnimation from "../assets/121840-724719955.mp4";
import chatBgVideo from "../assets/Screen Recording 2026-05-05 231404.mp4";

function AIChat() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "bot", text: t("frostbotGreeting") }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setLoading(true);

    try {
      const res = await API.post("/api/ai/chat", { message: userMsg });
      setMessages(prev => [...prev, { role: "bot", text: res.data.reply }]);
    } catch {
      setMessages(prev => [...prev, { role: "bot", text: "Sorry, I'm having trouble connecting. Try again! 😊" }]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => { if (e.key === "Enter") sendMessage(); };

  return (
    <>
      <button className="chat-fab" onClick={() => setOpen(!open)} title="Chat with FrostBot">
        {open ? "✕" : (
          <video
            className="chat-fab-video"
            src={botAnimation}
            autoPlay
            loop
            muted
            playsInline
          />
        )}
      </button>

      {open && (
        <div className="chat-window">
          <video
            className="chat-bg-video"
            src={chatBgVideo}
            autoPlay
            loop
            muted
            playsInline
          />
          <div className="chat-bg-overlay" />
          <div className="chat-header">
            <div className="chat-header-left">
              <video
                className="chat-header-video"
                src={botAnimation}
                autoPlay
                loop
                muted
                playsInline
              />
              <h3>FrostBot AI</h3>
            </div>
            <button onClick={() => setOpen(false)}>✕</button>
          </div>
          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>{m.text}</div>
            ))}
            {loading && <div className="chat-msg bot" style={{ opacity: 0.6 }}>💭...</div>}
          </div>
          <div className="chat-input-area">
            <input className="chat-input" value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown} placeholder={t("askAnything")} />
            <button className="chat-send" onClick={sendMessage} disabled={loading}>➤</button>
          </div>
        </div>
      )}
    </>
  );
}

export default AIChat;
