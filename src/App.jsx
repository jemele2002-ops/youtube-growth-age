import { useEffect, useMemo, useState } from "react";
import {
  Activity, BarChart3, BrainCircuit, CalendarDays, Clapperboard,
  Compass, LayoutDashboard, Lightbulb, Menu, Search, Settings,
  Sparkles, Target, Youtube, Plus, Trash2, Copy, CheckCircle2,
  WandSparkles, FileText, Save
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

const STORAGE_KEY = "yga_workspace_v2";
const starterTopics = [
  "What happens inside your body when you drink coffee",
  "The hidden signs your body needs more sleep",
  "What chronic stress does to your heart",
  "Why your hands get cold",
  "What happens when you stop eating sugar"
];
const hooks = [
  "Your body does something surprising when {topic}.",
  "Most people don't know this about {topic}.",
  "Here's what actually happens inside your body when {topic}.",
  "This small habit can change what happens when {topic}."
];

function loadWorkspace() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      channel: saved.channel || localStorage.getItem("yga_channel") || "",
      competitors: Array.isArray(saved.competitors) ? saved.competitors : [],
      ideas: Array.isArray(saved.ideas) ? saved.ideas : [],
      scripts: Array.isArray(saved.scripts) ? saved.scripts : [],
      stats: saved.stats || { views: "", subscribers: "", watchHours: "" }
    };
  } catch {
    return { channel: "", competitors: [], ideas: [], scripts: [], stats: { views: "", subscribers: "", watchHours: "" } };
  }
}

function App() {
  const [active, setActive] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workspace, setWorkspace] = useState(loadWorkspace);
  const [channelInput, setChannelInput] = useState("");
  const [competitorInput, setCompetitorInput] = useState("");
  const [topicInput, setTopicInput] = useState("");
  const [selectedIdea, setSelectedIdea] = useState("");
  const [scriptTitle, setScriptTitle] = useState("");
  const [scriptLength, setScriptLength] = useState("45");
  const [scriptText, setScriptText] = useState("");
  const [message, setMessage] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [statsInput, setStatsInput] = useState({ views: "", subscribers: "", watchHours: "" });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    localStorage.setItem("yga_channel", workspace.channel);
  }, [workspace]);

  const setField = (key, value) => setWorkspace(current => ({ ...current, [key]: value }));
  const notify = value => { setMessage(value); window.setTimeout(() => setMessage(""), 3200); };

  const addChannel = () => {
    const value = channelInput.trim();
    if (!value) return notify("Enter a YouTube channel URL or @handle first.");
    if (!/youtube\.com|youtu\.be|^@|^UC[a-zA-Z0-9_-]{20,}$/.test(value)) return notify("Please enter a valid YouTube channel URL, @handle or channel ID.");
    setField("channel", value);
    setChannelInput("");
    notify("Channel saved in this browser. Live YouTube import still needs Google/API authorization.");
  };

  const addCompetitor = () => {
    const value = competitorInput.trim();
    if (!value) return notify("Enter a competitor channel URL or name.");
    if (workspace.competitors.some(x => x.toLowerCase() === value.toLowerCase())) return notify("This competitor is already in your list.");
    setField("competitors", [...workspace.competitors, value]);
    setCompetitorInput("");
    notify("Competitor added to your research list.");
  };

  const generateIdeas = async () => {
    const topic = topicInput.trim();
    if (!topic) return notify("Enter a topic or subject to generate ideas.");
    setAiBusy(true);
    try {
      const response = await fetch("/.netlify/functions/generate-content", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "ideas", topic })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "AI generation failed.");
      let parsed;
      try {
        const cleaned = String(result.text || "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
        parsed = JSON.parse(cleaned);
      } catch { throw new Error("Gemini returned an unexpected format. Please try again."); }
      const rows = Array.isArray(parsed) ? parsed : parsed.ideas;
      if (!Array.isArray(rows) || !rows.length) throw new Error("Gemini did not return any ideas.");
      const ideas = rows.slice(0, 4).map((item, index) => ({
        id: Date.now() + index, title: String(item.title || "Untitled concept"),
        topic, angle: String(item.angle || "AI concept"),
        hook: String(item.hook || ""), outline: String(item.outline || ""),
        visualDirection: String(item.visualDirection || ""), status: "Draft",
        createdAt: new Date().toISOString()
      }));
      setField("ideas", [...ideas, ...workspace.ideas]);
      setTopicInput("");
      notify("Gemini created fresh concepts for your idea board.");
    } catch (error) {
      notify(error.message || "Could not connect to Gemini. Please try again.");
    } finally { setAiBusy(false); }
  };

  const makeScript = async () => {
    if (!scriptTitle.trim()) return notify("Choose or enter a video title first.");
    setAiBusy(true);
    try {
      const response = await fetch("/.netlify/functions/generate-content", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "script", title: scriptTitle.trim(), duration: Number(scriptLength) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "AI script generation failed.");
      if (!result.text) throw new Error("Gemini returned an empty script.");
      setScriptText(result.text);
      notify("Gemini generated your video script. Verify medical claims and references before publishing.");
    } catch (error) {
      notify(error.message || "Could not connect to Gemini. Please try again.");
    } finally { setAiBusy(false); }
  };

  const saveScript = () => {
    if (!scriptTitle.trim() || !scriptText.trim()) return notify("Create a script before saving.");
    setField("scripts", [{ id: Date.now(), title: scriptTitle.trim(), body: scriptText, createdAt: new Date().toISOString() }, ...workspace.scripts]);
    notify("Script saved in your workspace.");
  };

  const copyText = async value => {
    try { await navigator.clipboard.writeText(value); notify("Copied to clipboard."); }
    catch { notify("Copy is unavailable in this browser. Select the text and copy it manually."); }
  };

  const totalIdeas = workspace.ideas.length;
  const totalScripts = workspace.scripts.length;

  const selectedIdeaItem = workspace.ideas.find(item => String(item.id) === String(selectedIdea));
  const recentActivity = useMemo(() => [
    ...workspace.ideas.map(x => ({ label: "Idea created", detail: x.title, date: x.createdAt })),
    ...workspace.scripts.map(x => ({ label: "Script saved", detail: x.title, date: x.createdAt }))
  ].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5), [workspace.ideas, workspace.scripts]);

  return (
    <div className={sidebarOpen ? "app-shell sidebar-open" : "app-shell"}>
      <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><BrainCircuit size={22} /></div><div><strong>Growth Agent</strong><span>YouTube Intelligence</span></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{navigation.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); setSidebarOpen(false); }}><Icon size={18} /><span>{label}</span></button>)}</nav>
        <div className="sidebar-bottom"><div className="status-dot" /><span>Workspace saved locally</span><span className="version">v0.2</span></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div className="breadcrumb">Workspace <span>/</span> {active}</div>
          <div className="topbar-right"><span className="status-pill"><span /> {isSupabaseConfigured ? "Database keys detected" : "Local workspace"}</span></div>
        </header>

        <section className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={14} /> YOUR AI YOUTUBE PARTNER</div><h1>{active === "Overview" ? "Grow smarter. Create better." : active}</h1><p className="subtitle">A practical workspace to organize channel research, competitor lists, content concepts and scripts.</p></div>
            <div className="date-chip"><CalendarDays size={16} /> Your growth workspace</div>
          </div>
          {message && <div className="toast-message" role="status">{message}</div>}

          {active === "Overview" && <>
            <div className="stats-row">
              <div className="mini-stat"><span>Saved channel</span><strong>{workspace.channel ? "1" : "0"}</strong><small>{workspace.channel ? "Channel profile added" : "Add your channel"}</small></div>
              <div className="mini-stat"><span>Competitors</span><strong>{workspace.competitors.length}</strong><small>In your research list</small></div>
              <div className="mini-stat"><span>Content ideas</span><strong>{totalIdeas}</strong><small>Saved concepts</small></div>
              <div className="mini-stat"><span>Scripts</span><strong>{totalScripts}</strong><small>Saved drafts</small></div>
            </div>
            <div className="connect-card">
              <div className="connect-icon"><Youtube size={25} /></div>
              <div className="connect-copy"><span className="card-kicker">START HERE · CHANNEL BASELINE</span><h2>{workspace.channel ? "Your channel is saved" : "Start with your YouTube channel"}</h2><p>{workspace.channel || "Add your channel URL or @handle. This workspace stores it so you can organize your research. Live import of videos and analytics requires Google/YouTube authorization."}</p><div className="channel-form"><input value={channelInput} onChange={e => setChannelInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addChannel()} placeholder="Paste your YouTube channel URL or @handle" /><button onClick={addChannel}>{workspace.channel ? "Update channel" : "Add channel"} <span>→</span></button></div><small>Read-only planning workspace. Nothing is published automatically.</small></div>
              <div className="connect-art"><div className="art-ring"><Youtube size={42} /></div><div className="art-spark">✦</div></div>
            </div>
            <div className="section-heading"><div><h2>Your workflow</h2><p>Move from research to a publish-ready video.</p></div><span className="phase-label">WORKSPACE</span></div>
            <div className="workflow-grid">
              <article className="workflow-card"><div className="step-number">01</div><div className="workflow-icon purple"><Search size={20} /></div><h3>Study your channel</h3><p>Save your channel profile and organize topics already covered.</p><button className="text-action" onClick={() => setActive("Channel research")}>Open research →</button></article>
              <article className="workflow-card"><div className="step-number">02</div><div className="workflow-icon blue"><Target size={20} /></div><h3>Track competitors</h3><p>Keep a shortlist of channels for manual competitive review.</p><button className="text-action" onClick={() => setActive("Competitors")}>Add competitors →</button></article>
              <article className="workflow-card"><div className="step-number">03</div><div className="workflow-icon amber"><Lightbulb size={20} /></div><h3>Generate concepts</h3><p>Create structured hooks and angles from a topic you choose.</p><button className="text-action" onClick={() => setActive("Content ideas")}>Create ideas →</button></article>
              <article className="workflow-card"><div className="step-number">04</div><div className="workflow-icon green"><Clapperboard size={20} /></div><h3>Draft a video</h3><p>Turn a concept into a timed script and production notes.</p><button className="text-action" onClick={() => setActive("Video studio")}>Open studio →</button></article>
            </div>
            <div className="section-heading"><div><h2>Recent activity</h2><p>Your latest saved work.</p></div></div>
            <div className="activity-list">{recentActivity.length ? recentActivity.map((item,i) => <div className="activity-item" key={i}><span className="activity-dot" /><div><strong>{item.label}</strong><p>{item.detail}</p></div><time>{new Date(item.date).toLocaleDateString()}</time></div>) : <div className="empty-state">No activity yet. Add a channel, create an idea or draft your first script.</div>}</div>
          </>}

          {active === "Channel research" && <section className="feature-page">
            <div className="feature-card"><span className="card-kicker">STEP 1 · YOUR CHANNEL</span><h2>Channel baseline</h2><p>Save the channel you want to grow. To import its videos and private analytics, a secure Google/YouTube authorization flow and YouTube API configuration must still be connected.</p><div className="channel-form"><input value={channelInput} onChange={e => setChannelInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addChannel()} placeholder="Channel URL, @handle or channel ID" /><button onClick={addChannel}>Save channel <span>→</span></button></div><div className="saved-channel">{workspace.channel || "No channel saved yet"}</div></div>
            <div className="feature-card"><span className="card-kicker">RESEARCH CHECKLIST</span><h2>Baseline data needed</h2><div className="feature-list"><div>✓ Channel URL and identity</div><div>◦ Published video titles and IDs</div><div>◦ Publish dates and durations</div><div>◦ Public views, likes and comments</div><div>◦ Your private analytics after OAuth</div></div><p className="small-note">The checklist is not evidence that YouTube data has been imported yet.</p></div>
          </section>}

          {active === "Competitors" && <section className="feature-page">
            <div className="feature-card"><span className="card-kicker">STEP 2 · COMPETITIVE INTELLIGENCE</span><h2>Competitor watchlist</h2><p>Add competitor channel URLs or handles to keep your research organized. Automated discovery and public video metrics are not connected yet.</p><div className="channel-form"><input value={competitorInput} onChange={e => setCompetitorInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addCompetitor()} placeholder="Competitor channel URL or @handle" /><button onClick={addCompetitor}><Plus size={15} /> Add</button></div><div className="saved-list">{workspace.competitors.length ? workspace.competitors.map((item,i) => <div className="saved-list-item" key={i}><span><Youtube size={15} />{item}</span><button aria-label="Remove competitor" onClick={() => setField("competitors", workspace.competitors.filter((_,index) => index !== i))}><Trash2 size={15} /></button></div>) : <div className="empty-state">No competitors saved yet. Add a channel above.</div>}</div></div>
            <div className="feature-card"><span className="card-kicker">WHAT TO COMPARE</span><h2>Public signals</h2><div className="feature-list"><div>✓ Topic and title positioning</div><div>✓ Video upload frequency</div><div>✓ Public view counts</div><div>✓ Repeated themes and formats</div><div>× Private retention and CTR</div></div><p className="small-note">Competitor private analytics such as retention and click-through rate are not publicly accessible.</p></div>
          </section>}

          {active === "Content ideas" && <section className="feature-page">
            <div className="feature-card"><span className="card-kicker">STEP 3 · CONTENT STRATEGY</span><h2>Idea generator</h2><p>Enter a topic. The workspace creates four hook-and-angle variations to help you brainstorm. These are template-based drafts, not live AI research.</p><div className="channel-form"><input value={topicInput} onChange={e => setTopicInput(e.target.value)} onKeyDown={e => e.key === "Enter" && generateIdeas()} placeholder="e.g. What happens when you sleep only 5 hours?" /><button onClick={generateIdeas} disabled={aiBusy}><WandSparkles size={15} /> {aiBusy ? "Gemini is thinking..." : "Generate ideas with AI"}</button></div><div className="quick-topics"><span>Try:</span>{starterTopics.slice(0,3).map(topic => <button key={topic} onClick={() => setTopicInput(topic)}>{topic}</button>)}</div></div>
            <div className="feature-card"><span className="card-kicker">IDEA BOARD · {totalIdeas} SAVED</span><h2>Your concepts</h2><div className="idea-list">{workspace.ideas.length ? workspace.ideas.map(item => <div className="idea-item" key={item.id}><div><span className="idea-angle">{item.angle}</span><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleDateString()}</small></div><div className="idea-actions"><button title="Use in video studio" onClick={() => {setSelectedIdea(String(item.id));setScriptTitle(item.title);setActive("Video studio");}}><FileText size={15} /></button><button title="Delete idea" onClick={() => setField("ideas", workspace.ideas.filter(x => x.id !== item.id))}><Trash2 size={15} /></button></div></div>) : <div className="empty-state">Your generated ideas will appear here.</div>}</div></div>
          </section>}

          {active === "Video studio" && <section className="feature-page studio-layout">
            <div className="feature-card"><span className="card-kicker">STEP 4 · VIDEO PRODUCTION</span><h2>Script studio</h2><p>Build a structured first draft. Verify all medical statements and add trustworthy references before publishing.</p><label className="field-label">Video title / concept</label><input className="wide-input" value={scriptTitle} onChange={e => setScriptTitle(e.target.value)} placeholder="Enter your video concept" /><label className="field-label">Target duration</label><select className="wide-input" value={scriptLength} onChange={e => setScriptLength(e.target.value)}><option value="30">30 seconds</option><option value="45">45 seconds</option><option value="60">60 seconds</option><option value="90">90 seconds</option></select><div className="studio-actions"><button className="primary-action" onClick={makeScript} disabled={aiBusy}><WandSparkles size={15} /> {aiBusy ? "Gemini is writing..." : "Generate script with AI"}</button><button className="secondary-action" onClick={saveScript}><Save size={15} /> Save script</button></div></div>
            <div className="feature-card"><span className="card-kicker">SCRIPT EDITOR</span><h2>Production draft</h2><textarea className="script-editor" value={scriptText} onChange={e => setScriptText(e.target.value)} placeholder="Your script will appear here. You can edit it directly." /><div className="studio-actions"><button className="secondary-action" onClick={() => copyText(scriptText)} disabled={!scriptText}><Copy size={15} /> Copy script</button></div><div className="saved-list">{workspace.scripts.slice(0,5).map(item => <div className="saved-list-item" key={item.id}><button className="script-load" onClick={() => {setScriptTitle(item.title);setScriptText(item.body);}}>{item.title}</button><button aria-label="Delete script" onClick={() => setField("scripts", workspace.scripts.filter(x => x.id !== item.id))}><Trash2 size={15} /></button></div>)}</div></div>
          </section>}

          {active === "Analytics" && <section className="feature-page">
            <div className="feature-card"><span className="card-kicker">YOUR CHANNEL · MANUAL SNAPSHOT</span><h2>Record your latest results</h2><p>Until YouTube Analytics OAuth is connected, enter numbers from YouTube Studio manually. These values are stored in this browser only.</p><label className="field-label">Views</label><input className="wide-input" inputMode="numeric" value={statsInput.views} onChange={e => setStatsInput(s => ({...s,views:e.target.value}))} placeholder="e.g. 12500" /><label className="field-label">Subscribers</label><input className="wide-input" inputMode="numeric" value={statsInput.subscribers} onChange={e => setStatsInput(s => ({...s,subscribers:e.target.value}))} placeholder="e.g. 2400" /><label className="field-label">Watch hours</label><input className="wide-input" inputMode="decimal" value={statsInput.watchHours} onChange={e => setStatsInput(s => ({...s,watchHours:e.target.value}))} placeholder="e.g. 320" /><button className="primary-action" onClick={() => {setField("stats",statsInput);notify("Analytics snapshot saved.");}}>Save snapshot</button></div>
            <div className="feature-card"><span className="card-kicker">LATEST SNAPSHOT</span><h2>Channel performance</h2><div className="analytics-grid"><div><strong>{workspace.stats.views || "—"}</strong><span>Views</span></div><div><strong>{workspace.stats.subscribers || "—"}</strong><span>Subscribers</span></div><div><strong>{workspace.stats.watchHours || "—"}</strong><span>Watch hours</span></div></div><p className="small-note">No live metrics are being fetched from YouTube yet.</p></div>
          </section>}

          {active === "Settings" && <section className="settings-grid">
            <div className="settings-card"><span className="card-kicker">PROJECT STATUS</span><h2>Workspace configuration</h2><div className="setting-row"><span>Supabase URL/key</span><strong className={isSupabaseConfigured ? "ok" : "warning"}>{isSupabaseConfigured ? "Environment configured" : "Missing"}</strong></div><div className="setting-row"><span>Current storage</span><strong>Browser local storage</strong></div><div className="setting-row"><span>YouTube OAuth</span><strong className="warning">Not connected</strong></div><div className="setting-row"><span>AI generation API</span><strong className="ok">Gemini server connection configured</strong></div><div className="setting-row"><span>Auto publishing</span><strong>Disabled · approval required</strong></div></div>
            <div className="settings-card"><span className="card-kicker">WORKSPACE DATA</span><h2>Backup your work</h2><p className="settings-help">Your current channel, competitors, ideas, scripts and manual analytics are saved in this browser. Export a backup before changing devices or clearing browser data.</p><button className="secondary-action" onClick={() => copyText(JSON.stringify(workspace,null,2))}><Copy size={15} /> Copy workspace backup</button><button className="danger-action" onClick={() => {if(window.confirm("Delete all locally saved channel, competitor, idea, script and analytics data?")){setWorkspace({channel:"",competitors:[],ideas:[],scripts:[],stats:{views:"",subscribers:"",watchHours:""}});notify("Local workspace cleared.");}}}><Trash2 size={15} /> Clear local workspace</button></div>
          </section>}
        </section>
      </main>
    </div>
  );
}

export default App;
