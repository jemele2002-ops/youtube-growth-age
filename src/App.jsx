import { useState } from "react";
import {
  Activity, BarChart3, BrainCircuit, CalendarDays, Clapperboard,
  Compass, LayoutDashboard, Lightbulb, Menu, Search, Settings,
  Sparkles, Target, Youtube
} from "lucide-react";
import { isSupabaseConfigured } from "./lib/supabase";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Channel research", icon: Youtube },
  { label: "Competitors", icon: Compass },
  { label: "Content ideas", icon: Lightbulb },
  { label: "Video studio", icon: Clapperboard },
  { label: "Analytics", icon: BarChart3 },
  { label: "Settings", icon: Settings }
];

function App() {
  const [active, setActive] = useState("Overview");
  const [channelUrl, setChannelUrl] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [savedChannel, setSavedChannel] = useState(() => localStorage.getItem("yga_channel") || "");
  const [message, setMessage] = useState("");

  return (
    <div className={sidebarOpen ? "app-shell sidebar-open" : "app-shell"}>
      <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><BrainCircuit size={22} /></div>
          <div><strong>Growth Agent</strong><span>YouTube Intelligence</span></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); setSidebarOpen(false); }}>
              <Icon size={18} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-dot" />
          <span>Agent workspace</span>
          <span className="version">v0.1</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div className="breadcrumb">Workspace <span>/</span> {active}</div>
          <div className="topbar-right"><span className="status-pill"><span /> Setup in progress</span></div>
        </header>

        <section className="page-content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow"><Sparkles size={14} /> YOUR AI YOUTUBE PARTNER</div>
              <h1>{active === "Overview" ? "Grow smarter. Create better." : active}</h1>
              <p className="subtitle">Research your channel, understand competitors, and discover your next winning video.</p>
            </div>
            <div className="date-chip"><CalendarDays size={16} /> Your growth workspace</div>
          </div>

          {!isSupabaseConfigured && (
            <div className="notice">
              <Activity size={18} />
              <div><strong>Database connection not configured</strong><p>The app interface is ready. Supabase will be connected after the project URL and public anon key are added securely in deployment settings.</p></div>
            </div>
          )}

          {active === "Settings" ? (
            <section className="settings-grid">
              <div className="settings-card">
                <span className="card-kicker">PROJECT STATUS</span>
                <h2>Agent configuration</h2>
                <div className="setting-row"><span>Supabase</span><strong className={isSupabaseConfigured ? "ok" : "warning"}>{isSupabaseConfigured ? "Configured" : "Not configured"}</strong></div>
                <div className="setting-row"><span>Channel baseline</span><strong>{savedChannel ? "Saved" : "Not added"}</strong></div>
                <div className="setting-row"><span>Publishing</span><strong>Approval required</strong></div>
              </div>
              <div className="settings-card">
                <span className="card-kicker">CHANNEL</span>
                <h2>Current channel</h2>
                <p className="settings-help">Your channel is stored locally for now. Database sync will be enabled once the channel tables are created.</p>
                <div className="saved-channel">{savedChannel || "No channel added yet"}</div>
              </div>
            </section>
          ) : active === "Channel research" ? (
            <section className="feature-page">
              <div className="feature-card"><span className="card-kicker">STEP 1 · RESEARCH</span><h2>Channel baseline</h2><p>Connect your YouTube channel so the agent can review published videos, titles, dates and public performance data before generating new ideas.</p><div className="channel-form"><input value={channelUrl} onChange={e => setChannelUrl(e.target.value)} placeholder="Paste your YouTube channel URL or @handle" /><button onClick={() => { const value=channelUrl.trim(); if(value){localStorage.setItem("yga_channel",value);setSavedChannel(value);setMessage("Channel saved.");} else setMessage("Please enter your channel URL."); }}>Save channel <span>→</span></button></div>{message && <div className="form-message">{message}</div>}</div>
              <div className="feature-card"><span className="card-kicker">RESEARCH QUEUE</span><h2>What the agent will collect</h2><div className="feature-list"><div>✓ Published video titles</div><div>✓ Publish dates and video IDs</div><div>✓ Public views, likes and comments</div><div>✓ Topics and repeated content patterns</div></div></div>
            </section>
          ) : active === "Competitors" ? (
            <section className="feature-page"><div className="feature-card"><span className="card-kicker">STEP 2 · COMPETITIVE INTELLIGENCE</span><h2>Competitor research</h2><p>Add competitor channels and the agent will compare their publicly available videos, topics, titles and view trends.</p><div className="empty-state">No competitors added yet.<br/><span>Competitor discovery will be connected after channel research is active.</span></div></div></section>
          ) : active === "Content ideas" ? (
            <section className="feature-page"><div className="feature-card"><span className="card-kicker">STEP 3 · CONTENT STRATEGY</span><h2>Content ideas</h2><p>The agent will combine your channel history with competitor research to generate differentiated topics, hooks and video concepts.</p><div className="empty-state">No ideas generated yet.<br/><span>Ideas will appear here after channel research is connected.</span></div></div></section>
          ) : active === "Video studio" ? (
            <section className="feature-page"><div className="feature-card"><span className="card-kicker">STEP 4 · PRODUCTION</span><h2>Video studio</h2><p>Turn an approved idea into a script, scene plan and production-ready assets. Publishing always requires your approval.</p><div className="empty-state">Studio is ready for the production workflow.</div></div></section>
          ) : active === "Analytics" ? (
            <section className="feature-page"><div className="feature-card"><span className="card-kicker">PERFORMANCE</span><h2>Analytics</h2><p>Your own authorized YouTube analytics will appear here after Google/YouTube authorization is connected.</p><div className="analytics-grid"><div><strong>—</strong><span>Views</span></div><div><strong>—</strong><span>Watch time</span></div><div><strong>—</strong><span>Subscribers</span></div></div></div></section>
          ) : (
            <section className="connect-card">
              <div className="connect-icon"><Youtube size={25} /></div>
              <div className="connect-copy">
                <span className="card-kicker">STEP 1 · CHANNEL BASELINE</span>
                <h2>Start with your YouTube channel</h2>
                <p>The agent must review your existing videos first, so it can avoid repeated topics and build ideas around what you have already published.</p>
                <div className="channel-form">
                  <input value={channelUrl} onChange={e => setChannelUrl(e.target.value)} placeholder="Paste your YouTube channel URL or @handle" />
                  <button onClick={() => { const value=channelUrl.trim(); if(!value){setMessage("Please enter your channel URL.");return;} localStorage.setItem("yga_channel",value);setSavedChannel(value);setMessage("Channel saved. Database import will be connected next."); }}>Add channel <span>→</span></button>
                </div>
                <small>Read-only research first. No video will be published without your approval.</small>{message && <div className="form-message">{message}</div>}
              </div>
              <div className="connect-art"><div className="art-ring"><Youtube size={42} /></div><div className="art-spark">✦</div></div>
            </section>
          )}

          {active === "Overview" && <div className="section-heading"><div><h2>Agent workflow</h2><p>Designed to move from research to a publish-ready video.</p></div><span className="phase-label">FOUNDATION</span></div>}
          {active === "Overview" && <div className="workflow-grid">
            <article className="workflow-card"><div className="step-number">01</div><div className="workflow-icon purple"><Search size={20} /></div><h3>Study your channel</h3><p>Import published videos, titles, dates, and public performance data to prevent repetition.</p><span className="state">Next step</span></article>
            <article className="workflow-card"><div className="step-number">02</div><div className="workflow-icon blue"><Target size={20} /></div><h3>Analyze competitors</h3><p>Review public videos, topics, titles, and view trends to identify content gaps.</p><span className="state planned">Planned</span></article>
            <article className="workflow-card"><div className="step-number">03</div><div className="workflow-icon amber"><Lightbulb size={20} /></div><h3>Generate ideas</h3><p>Create differentiated concepts, hooks, scripts, and scene-by-scene plans.</p><span className="state planned">Planned</span></article>
            <article className="workflow-card"><div className="step-number">04</div><div className="workflow-icon green"><Clapperboard size={20} /></div><h3>Prepare & publish</h3><p>Prepare production assets and request your approval before any upload.</p><span className="state planned">Planned</span></article>
          </div>}
          {active === "Overview" && <div className="bottom-note"><Activity size={16} /><span>Competitor private analytics are not accessible. The agent will use publicly available YouTube data and your own authorized channel analytics.</span></div>}
        </section>
      </main>
    </div>
  );
}

export default App;