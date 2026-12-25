import { useState, useEffect, useRef, useCallback } from "react";

// ── Anthropic Claude API helper ──────────────────────────────────────────────
async function callClaude(systemPrompt, userPrompt, onChunk) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  const data = await response.json();
  const text = data.content?.map((b) => b.text || "").join("") || "";
  if (onChunk) onChunk(text);
  return text;
}

// ── Mock Data ─────────────────────────────────────────────────────────────────
const MOCK_OPPORTUNITIES = [
  { id: "1", company_name: "Stripe", company_domain: "stripe.com", title: "Software Engineering Intern", location: "San Francisco, CA", source_platform: "wellfound", posted_at: "2026-05-10", is_remote: false, tech_stack: ["React", "Ruby", "Go", "Postgres"] },
  { id: "2", company_name: "Linear", company_domain: "linear.app", title: "Frontend Engineering Intern", location: "Remote", source_platform: "linkedin", posted_at: "2026-05-11", is_remote: true, tech_stack: ["TypeScript", "React", "GraphQL"] },
  { id: "3", company_name: "Vercel", company_domain: "vercel.com", title: "Developer Experience Intern", location: "Remote", source_platform: "career_page", posted_at: "2026-05-09", is_remote: true, tech_stack: ["Next.js", "Rust", "TypeScript"] },
  { id: "4", company_name: "Notion", company_domain: "notion.so", title: "Product Engineering Intern", location: "New York, NY", source_platform: "glassdoor", posted_at: "2026-05-08", is_remote: false, tech_stack: ["React", "Node.js", "Electron"] },
  { id: "5", company_name: "Figma", company_domain: "figma.com", title: "Software Engineer Intern (Platform)", location: "San Francisco, CA", source_platform: "wellfound", posted_at: "2026-05-12", is_remote: false, tech_stack: ["C++", "TypeScript", "WebAssembly"] },
  { id: "6", company_name: "Loom", company_domain: "loom.com", title: "Data Science Intern", location: "Remote", source_platform: "internshala", posted_at: "2026-05-07", is_remote: true, tech_stack: ["Python", "Spark", "dbt"] },
];

const PIPELINE_STAGES = ["Discovered", "Drafted", "Approved", "Sent", "Opened", "Replied", "Interview"];

const STAGE_COLORS = {
  Discovered: "#6B7280",
  Drafted: "#8B5CF6",
  Approved: "#3B82F6",
  Sent: "#F59E0B",
  Opened: "#10B981",
  Replied: "#EC4899",
  Interview: "#EF4444",
};

// ── Icons ─────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 18, color = "currentColor" }) => {
  const icons = {
    rocket: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>,
    compass: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>,
    columns: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="9" height="20" x="2" y="2" rx="2"/><rect width="9" height="20" x="13" y="2" rx="2"/></svg>,
    chart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
    user: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    mail: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>,
    sparkle: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>,
    clock: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    loader: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
    eye: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>,
    arrow: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>,
    upload: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
    warning: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>,
    send: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>,
    zap: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  };
  return icons[name] || null;
};

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0A0A0F;
    --surface: #111118;
    --surface2: #16161F;
    --border: rgba(255,255,255,0.07);
    --border2: rgba(255,255,255,0.12);
    --text: #F0EEF8;
    --muted: #6E6A82;
    --accent: #7C5CFC;
    --accent2: #C084FC;
    --green: #10B981;
    --amber: #F59E0B;
    --red: #EF4444;
    --pink: #EC4899;
    --mono: 'DM Mono', monospace;
    --sans: 'Syne', sans-serif;
    --serif: 'Instrument Serif', serif;
  }

  body { background: var(--bg); color: var(--text); font-family: var(--sans); }

  .app { display: flex; min-height: 100vh; }

  /* Sidebar */
  .sidebar {
    width: 220px; min-height: 100vh; background: var(--surface);
    border-right: 1px solid var(--border); display: flex; flex-direction: column;
    padding: 24px 16px; position: fixed; top: 0; left: 0; z-index: 10;
  }
  .sidebar-logo {
    display: flex; align-items: center; gap: 10px; margin-bottom: 40px; padding: 0 8px;
  }
  .logo-mark {
    width: 32px; height: 32px; background: var(--accent);
    border-radius: 8px; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 20px rgba(124,92,252,0.4);
  }
  .logo-text { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
  .logo-text span { color: var(--accent2); }

  .nav-section { margin-bottom: 8px; }
  .nav-label {
    font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--muted); padding: 0 8px; margin-bottom: 6px;
  }
  .nav-btn {
    display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px;
    border-radius: 8px; border: none; background: transparent; color: var(--muted);
    font-family: var(--sans); font-size: 14px; font-weight: 500; cursor: pointer;
    transition: all 0.15s; text-align: left; margin-bottom: 2px;
  }
  .nav-btn:hover { background: var(--surface2); color: var(--text); }
  .nav-btn.active { background: rgba(124,92,252,0.15); color: var(--accent2); }
  .nav-badge {
    margin-left: auto; background: var(--accent); color: white;
    font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 10px;
    font-family: var(--mono);
  }

  .sidebar-footer { margin-top: auto; padding: 12px 8px; }
  .ses-indicator {
    display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted);
  }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); box-shadow: 0 0 6px var(--green); }

  /* Main */
  .main { margin-left: 220px; flex: 1; padding: 32px; max-width: calc(100vw - 220px); }

  /* Page header */
  .page-header { margin-bottom: 32px; }
  .page-title { font-size: 28px; font-weight: 800; letter-spacing: -0.03em; }
  .page-sub { color: var(--muted); font-size: 14px; margin-top: 4px; font-family: var(--mono); }

  /* Cards */
  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 20px;
  }
  .card-sm { padding: 16px; }

  /* Grid */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }

  /* Stat cards */
  .stat-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    padding: 20px; position: relative; overflow: hidden;
  }
  .stat-card::after {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
  }
  .stat-card.accent::after { background: var(--accent); }
  .stat-card.green::after { background: var(--green); }
  .stat-card.amber::after { background: var(--amber); }
  .stat-card.pink::after { background: var(--pink); }
  .stat-label { font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
  .stat-value { font-size: 36px; font-weight: 800; letter-spacing: -0.04em; margin: 8px 0 4px; }
  .stat-sub { font-size: 12px; color: var(--muted); font-family: var(--mono); }

  /* Opportunity cards */
  .opp-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    padding: 20px; cursor: pointer; transition: all 0.2s; position: relative;
  }
  .opp-card:hover { border-color: var(--border2); transform: translateY(-1px); box-shadow: 0 8px 24px rgba(0,0,0,0.3); }
  .opp-company { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
  .opp-role { font-size: 13px; color: var(--muted); font-family: var(--mono); margin-bottom: 12px; }
  .opp-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .tag {
    background: rgba(255,255,255,0.05); border: 1px solid var(--border);
    border-radius: 6px; padding: 3px 8px; font-size: 11px; font-family: var(--mono); color: var(--muted);
  }
  .tag.tech { color: var(--accent2); border-color: rgba(192,132,252,0.2); background: rgba(192,132,252,0.05); }
  .source-badge {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 10px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
    padding: 3px 8px; border-radius: 4px;
  }
  .source-linkedin { background: rgba(10,102,194,0.15); color: #0a66c2; }
  .source-wellfound { background: rgba(234,69,45,0.12); color: #ea452d; }
  .source-glassdoor { background: rgba(15,179,73,0.12); color: #0fb349; }
  .source-career_page { background: rgba(124,92,252,0.12); color: var(--accent2); }
  .source-internshala { background: rgba(245,158,11,0.12); color: var(--amber); }
  .opp-meta { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; }
  .opp-location { font-size: 12px; color: var(--muted); }

  /* Apply button */
  .btn {
    display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px;
    border-radius: 8px; border: none; font-family: var(--sans); font-size: 13px;
    font-weight: 600; cursor: pointer; transition: all 0.15s;
  }
  .btn-primary { background: var(--accent); color: white; }
  .btn-primary:hover { background: #6a4aee; box-shadow: 0 0 20px rgba(124,92,252,0.4); }
  .btn-secondary { background: var(--surface2); color: var(--text); border: 1px solid var(--border); }
  .btn-secondary:hover { border-color: var(--border2); }
  .btn-ghost { background: transparent; color: var(--muted); }
  .btn-ghost:hover { color: var(--text); background: var(--surface2); }
  .btn-sm { padding: 6px 12px; font-size: 12px; }
  .btn-danger { background: rgba(239,68,68,0.15); color: var(--red); border: 1px solid rgba(239,68,68,0.2); }
  .btn-success { background: rgba(16,185,129,0.15); color: var(--green); border: 1px solid rgba(16,185,129,0.2); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Modal */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px);
    z-index: 100; display: flex; align-items: center; justify-content: center; padding: 24px;
  }
  .modal {
    background: var(--surface); border: 1px solid var(--border2); border-radius: 16px;
    width: 100%; max-width: 760px; max-height: 90vh; overflow-y: auto;
    padding: 28px; position: relative;
  }
  .modal-lg { max-width: 960px; }
  .modal-title { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
  .modal-sub { color: var(--muted); font-size: 13px; font-family: var(--mono); margin-bottom: 24px; }
  .modal-close {
    position: absolute; top: 20px; right: 20px; background: var(--surface2);
    border: 1px solid var(--border); border-radius: 8px; padding: 6px;
    cursor: pointer; color: var(--muted); display: flex;
  }
  .modal-close:hover { color: var(--text); }

  /* AI Content */
  .ai-section {
    background: rgba(124,92,252,0.05); border: 1px solid rgba(124,92,252,0.15);
    border-radius: 10px; padding: 16px; margin-bottom: 16px;
  }
  .ai-label {
    display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600;
    letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent2); margin-bottom: 10px;
  }
  .ai-text { font-size: 13px; line-height: 1.7; color: #C4BFD9; font-family: var(--mono); }
  .ai-streaming { border-right: 2px solid var(--accent2); animation: blink 1s step-end infinite; }
  @keyframes blink { 0%, 100% { border-color: var(--accent2); } 50% { border-color: transparent; } }

  /* Diff view */
  .diff-container { display: flex; gap: 12px; margin-bottom: 16px; }
  .diff-col { flex: 1; }
  .diff-label { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; }
  .diff-block {
    background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
    padding: 14px; font-size: 13px; line-height: 1.6; font-family: var(--mono);
    min-height: 80px; color: #9895AF;
  }
  .diff-added { color: var(--green); background: rgba(16,185,129,0.08); border-radius: 3px; padding: 0 2px; }
  .diff-removed { color: var(--red); background: rgba(239,68,68,0.08); border-radius: 3px; padding: 0 2px; text-decoration: line-through; }

  /* Email editor */
  .email-editor textarea {
    width: 100%; background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
    padding: 14px; font-size: 13px; line-height: 1.7; color: var(--text);
    font-family: var(--mono); resize: vertical; min-height: 120px; outline: none;
    transition: border-color 0.15s;
  }
  .email-editor textarea:focus { border-color: var(--accent); }
  .email-editor input {
    width: 100%; background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
    padding: 10px 14px; font-size: 13px; color: var(--text); font-family: var(--mono);
    outline: none; transition: border-color 0.15s;
  }
  .email-editor input:focus { border-color: var(--accent); }
  .char-count { font-size: 11px; color: var(--muted); font-family: var(--mono); text-align: right; margin-top: 4px; }
  .char-count.warn { color: var(--amber); }
  .char-count.over { color: var(--red); }
  .field-label { font-size: 12px; font-weight: 600; color: var(--muted); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.06em; }

  /* Pipeline Kanban */
  .kanban { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 16px; }
  .kanban-col { min-width: 220px; flex: 1; }
  .kanban-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 12px; border-radius: 8px 8px 0 0; margin-bottom: 8px;
    border: 1px solid var(--border); border-bottom: none;
  }
  .kanban-title { font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
  .kanban-count { font-size: 11px; font-family: var(--mono); opacity: 0.7; }
  .kanban-cards { display: flex; flex-direction: column; gap: 8px; }
  .pipeline-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 8px;
    padding: 12px; cursor: pointer; transition: all 0.15s;
  }
  .pipeline-card:hover { border-color: var(--border2); }
  .pipeline-company { font-size: 13px; font-weight: 600; margin-bottom: 2px; }
  .pipeline-role { font-size: 11px; color: var(--muted); font-family: var(--mono); margin-bottom: 8px; }
  .pipeline-date { font-size: 10px; color: var(--muted); font-family: var(--mono); }
  .pipeline-status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

  /* Analytics */
  .analytics-row { display: flex; gap: 20px; margin-bottom: 16px; }
  .progress-bar-wrap { height: 6px; background: rgba(255,255,255,0.05); border-radius: 3px; margin-top: 8px; }
  .progress-bar { height: 100%; border-radius: 3px; transition: width 0.6s ease; }

  /* Profile */
  .profile-section { margin-bottom: 28px; }
  .profile-section-title { font-size: 15px; font-weight: 700; margin-bottom: 14px; border-bottom: 1px solid var(--border); padding-bottom: 10px; }
  .upload-zone {
    border: 2px dashed var(--border); border-radius: 12px; padding: 40px 24px;
    text-align: center; cursor: pointer; transition: all 0.2s;
  }
  .upload-zone:hover { border-color: var(--accent); background: rgba(124,92,252,0.04); }
  .upload-zone.has-file { border-style: solid; border-color: rgba(16,185,129,0.3); background: rgba(16,185,129,0.04); }

  /* Toast */
  .toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 200; display: flex; flex-direction: column; gap: 8px; }
  .toast {
    background: var(--surface2); border: 1px solid var(--border2); border-radius: 10px;
    padding: 12px 16px; font-size: 13px; display: flex; align-items: center; gap: 10px;
    animation: slideIn 0.2s ease; max-width: 320px; box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  }
  @keyframes slideIn { from { transform: translateX(24px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
  .toast-success { border-color: rgba(16,185,129,0.3); }
  .toast-error { border-color: rgba(239,68,68,0.3); }

  /* Tabs */
  .tabs { display: flex; gap: 4px; margin-bottom: 24px; background: var(--surface2); padding: 4px; border-radius: 10px; width: fit-content; }
  .tab { padding: 7px 16px; border-radius: 7px; border: none; background: transparent; color: var(--muted); font-family: var(--sans); font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
  .tab.active { background: var(--surface); color: var(--text); box-shadow: 0 1px 3px rgba(0,0,0,0.3); }

  /* Misc */
  .divider { height: 1px; background: var(--border); margin: 20px 0; }
  .inline-row { display: flex; align-items: center; gap: 12px; }
  .flex-between { display: flex; align-items: center; justify-content: space-between; }
  .mb-4 { margin-bottom: 4px; }
  .mb-8 { margin-bottom: 8px; }
  .mb-12 { margin-bottom: 12px; }
  .mb-16 { margin-bottom: 16px; }
  .mb-24 { margin-bottom: 24px; }
  .mt-12 { margin-top: 12px; }
  .mt-16 { margin-top: 16px; }
  .gap-8 { gap: 8px; }
  .text-muted { color: var(--muted); }
  .text-sm { font-size: 13px; }
  .text-xs { font-size: 11px; }
  .text-mono { font-family: var(--mono); }
  .text-green { color: var(--green); }
  .text-amber { color: var(--amber); }
  .text-red { color: var(--red); }
  .text-accent { color: var(--accent2); }
  .fw-700 { font-weight: 700; }
  .spin { animation: rotate 1s linear infinite; }
  @keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .empty-state { text-align: center; padding: 60px 24px; color: var(--muted); }
  .empty-state svg { opacity: 0.3; margin-bottom: 16px; }
  .empty-title { font-size: 16px; font-weight: 600; color: var(--text); margin-bottom: 6px; }
  .empty-sub { font-size: 13px; font-family: var(--mono); }
  .chip-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip {
    padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600;
    border: 1px solid; cursor: pointer; transition: all 0.15s; font-family: var(--sans);
  }
  .chip.selected { background: rgba(124,92,252,0.15); color: var(--accent2); border-color: rgba(192,132,252,0.3); }
  .chip:not(.selected) { background: transparent; color: var(--muted); border-color: var(--border); }
  .chip:hover:not(.selected) { border-color: var(--border2); color: var(--text); }
  .intelligence-card {
    background: var(--surface2); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 12px;
  }
  .intel-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin-bottom: 10px; }
  .intel-tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .loading-bar { height: 2px; background: var(--surface2); border-radius: 1px; overflow: hidden; margin-bottom: 20px; }
  .loading-bar-fill { height: 100%; background: linear-gradient(90deg, var(--accent), var(--accent2)); animation: loadBar 1.5s ease-in-out infinite; width: 40%; }
  @keyframes loadBar { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }
  .notification-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); position: absolute; top: 6px; right: 6px; box-shadow: 0 0 8px var(--accent); }
  select {
    background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
    color: var(--text); font-family: var(--sans); font-size: 13px; padding: 8px 12px;
    outline: none; cursor: pointer;
  }
  select:focus { border-color: var(--accent); }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 3px; }

  /* Animations */
  .fade-in { animation: fadeIn 0.3s ease; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  
  .pulse-dot { animation: pulseDot 2s ease-in-out infinite; }
  @keyframes pulseDot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
`;

// ── Sub-components ─────────────────────────────────────────────────────────────

function Toast({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <Icon name={t.type === "success" ? "check" : "warning"} size={14} color={t.type === "success" ? "var(--green)" : "var(--red)"} />
          {t.message}
        </div>
      ))}
    </div>
  );
}

function LoadingBar() {
  return <div className="loading-bar"><div className="loading-bar-fill" /></div>;
}

// ── AI Generation Modal ────────────────────────────────────────────────────────
function ApplicationModal({ opp, onClose, onCreated, profile }) {
  const [step, setStep] = useState("intel"); // intel | tailor | email | review
  const [intel, setIntel] = useState("");
  const [resume, setResume] = useState("");
  const [original, setOriginal] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamText, setStreamText] = useState("");

  const userResume = profile.resume_json || {
    summary: "Passionate software engineer with experience in React, Node.js, and Python. Built multiple full-stack projects and contributed to open source.",
    experience: ["Software Engineering Intern at TechCorp — built internal dashboards using React and GraphQL", "Research Assistant at University — developed ML pipeline for NLP tasks in Python"],
    projects: ["OpenTracker: real-time analytics dashboard with React, D3, and Postgres", "QuickAPI: Node.js template generator that bootstraps REST APIs in under 30 seconds"],
    skills: ["React", "TypeScript", "Node.js", "Python", "PostgreSQL", "GraphQL", "Docker"],
  };

  const runIntel = async () => {
    setLoading(true);
    setStreamText("");
    const sys = `You are a company intelligence analyst. Extract a concise JSON profile from the job description. Return ONLY valid JSON with keys: tone (formal|semi_formal|casual), culture_signals (array of strings), tech_stack (array), size_guess (startup|mid|large), key_signals (array of 3 strings describing what this company values most).`;
    const user = `Company: ${opp.company_name}\nRole: ${opp.title}\nLocation: ${opp.location}\nTech Stack Hints: ${opp.tech_stack.join(", ")}\n\nAnalyze this company and generate the intelligence profile.`;
    const result = await callClaude(sys, user);
    try {
      const parsed = JSON.parse(result.replace(/```json|```/g, "").trim());
      setIntel(parsed);
    } catch {
      setIntel({ tone: "semi_formal", culture_signals: ["innovative", "fast-paced"], tech_stack: opp.tech_stack, size_guess: "startup", key_signals: ["strong engineering culture", "product-led growth", "remote-friendly"] });
    }
    setLoading(false);
    setStep("tailor");
  };

  const runTailor = async () => {
    setLoading(true);
    setStreamText("");
    const sys = `You are a resume tailoring expert. Your job is to REFRAME (not fabricate) the user's existing experience to match what this company cares about. Return a JSON object with keys: summary (reframed 2-sentence objective), projects (array of strings, reframed versions of their existing projects), skills_order (reordered skills array most relevant first), diff_notes (array of strings explaining what changed and why).`;
    const user = `Company: ${opp.company_name} | Role: ${opp.title}
Company intelligence: ${JSON.stringify(intel)}
User's resume:
Summary: ${userResume.summary}
Projects: ${userResume.projects.join(" | ")}
Skills: ${userResume.skills.join(", ")}

Tailor this resume for this specific company without inventing new experiences.`;
    const result = await callClaude(sys, user);
    try {
      const parsed = JSON.parse(result.replace(/```json|```/g, "").trim());
      setOriginal({ summary: userResume.summary, projects: userResume.projects });
      setResume(parsed);
    } catch {
      setOriginal({ summary: userResume.summary, projects: userResume.projects });
      setResume({ summary: `Experienced software engineer with a track record in ${opp.tech_stack[0]} and ${opp.tech_stack[1] || "modern web technologies"}. Excited about ${opp.company_name}'s approach to ${intel?.key_signals?.[0] || "engineering excellence"}.`, projects: userResume.projects, skills_order: userResume.skills, diff_notes: ["Reframed summary to highlight relevant tech", "Reordered skills to match JD requirements"] });
    }
    setLoading(false);
    setStep("email");
  };

  const runEmail = async () => {
    setLoading(true);
    setStreamText("");
    const sys = `You are a cold email expert. Write a short, personalized cold outreach email. Return JSON with: subject (max 60 chars, no spam words), body (max 180 words, plain text, no templates-sounding phrases). The email must: reference something specific about the company, connect the applicant's work to the company's needs, end with a clear CTA. Tone: ${intel?.tone || "semi_formal"}.`;
    const user = `Applicant name: ${profile.display_name || "Alex"}
Applicant email: ${profile.email || "alex@example.com"}
Applying to: ${opp.title} at ${opp.company_name}
Company signals: ${intel?.key_signals?.join(", ") || "product excellence"}
Relevant project: ${resume?.projects?.[0] || userResume.projects[0]}
Tailored summary: ${resume?.summary || userResume.summary}

Write the outreach email.`;
    const result = await callClaude(sys, user);
    try {
      const parsed = JSON.parse(result.replace(/```json|```/g, "").trim());
      setEmailSubject(parsed.subject || `Internship Application – ${opp.title} at ${opp.company_name}`);
      setEmailBody(parsed.body || "");
    } catch {
      setEmailSubject(`${opp.title} – ${profile.display_name || "Alex"}`);
      setEmailBody(`Hi,\n\nI came across ${opp.company_name}'s work on ${intel?.key_signals?.[0] || "your engineering blog"} and was impressed by the approach to ${intel?.key_signals?.[1] || "product quality"}.\n\nI'm currently a software engineering student and recently built ${resume?.projects?.[0] || userResume.projects[0]}, which directly maps to the kind of work your team does.\n\nWould love 15 minutes to explore if there's a fit for the ${opp.title} role.\n\nBest,\n${profile.display_name || "Alex"}`);
    }
    setLoading(false);
    setStep("review");
  };

  useEffect(() => {
    runIntel();
  }, []);

  const wordCount = emailBody.split(/\s+/).filter(Boolean).length;

  return (
    <div className="modal-overlay fade-in">
      <div className="modal modal-lg">
        <button className="modal-close" onClick={onClose}><Icon name="x" size={16} /></button>
        <div className="modal-title">{opp.company_name} — {opp.title}</div>
        <div className="modal-sub">{opp.location} · {opp.source_platform}</div>

        {/* Step indicators */}
        <div className="inline-row mb-24" style={{ gap: 6 }}>
          {[["intel", "Intelligence"], ["tailor", "Resume Diff"], ["email", "Email Draft"], ["review", "Review & Approve"]].map(([s, label]) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{
                width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700,
                background: step === s ? "var(--accent)" : ["intel", "tailor", "email", "review"].indexOf(step) > ["intel", "tailor", "email", "review"].indexOf(s) ? "rgba(16,185,129,0.2)" : "var(--surface2)",
                color: step === s ? "white" : ["intel", "tailor", "email", "review"].indexOf(step) > ["intel", "tailor", "email", "review"].indexOf(s) ? "var(--green)" : "var(--muted)",
                border: `1px solid ${step === s ? "var(--accent)" : "var(--border)"}`,
              }}>{["intel", "tailor", "email", "review"].indexOf(step) > ["intel", "tailor", "email", "review"].indexOf(s) ? "✓" : ["intel", "tailor", "email", "review"].indexOf(s) + 1}</div>
              <span style={{ fontSize: 12, color: step === s ? "var(--text)" : "var(--muted)", fontWeight: step === s ? 600 : 400 }}>{label}</span>
              {s !== "review" && <Icon name="arrow" size={12} color="var(--border2)" />}
            </div>
          ))}
        </div>

        {loading && <LoadingBar />}

        {/* Step: Intel */}
        {step === "intel" && (
          <div className="fade-in">
            <div className="ai-section">
              <div className="ai-label"><Icon name="sparkle" size={12} />Analyzing company intelligence...</div>
              <div className="ai-text">{loading ? "Reading job description, extracting tech stack signals, analyzing culture markers from Glassdoor and public posts..." : "Intelligence profile loaded."}</div>
            </div>
          </div>
        )}

        {/* Step: Tailor */}
        {step === "tailor" && (
          <div className="fade-in">
            <div className="ai-section mb-16">
              <div className="ai-label"><Icon name="sparkle" size={12} />Company Intelligence Profile</div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div>
                  <div className="intel-title">Tech Stack</div>
                  <div className="intel-tags">{intel?.tech_stack?.map((t) => <span key={t} className="tag tech">{t}</span>)}</div>
                </div>
                <div>
                  <div className="intel-title">Culture Signals</div>
                  <div className="intel-tags">{intel?.culture_signals?.map((c) => <span key={c} className="tag">{c}</span>)}</div>
                </div>
              </div>
              {intel?.key_signals && <div className="mt-12"><div className="intel-title">Key Signals</div>{intel.key_signals.map((s, i) => <div key={i} style={{ fontSize: 12, color: "#C4BFD9", fontFamily: "var(--mono)", marginBottom: 4 }}>→ {s}</div>)}</div>}
            </div>

            {loading ? (
              <div className="ai-section"><div className="ai-label"><Icon name="loader" size={12} />Tailoring resume...</div><div className="ai-text">Reframing your experience to match {opp.company_name}'s focus areas...</div></div>
            ) : resume && (
              <>
                <div className="field-label mb-8">Resume Diff — Summary</div>
                <div className="diff-container">
                  <div className="diff-col">
                    <div className="diff-label">Original</div>
                    <div className="diff-block">{original.summary}</div>
                  </div>
                  <div className="diff-col">
                    <div className="diff-label" style={{ color: "var(--green)" }}>Tailored ↗</div>
                    <div className="diff-block" style={{ borderColor: "rgba(16,185,129,0.2)", color: "#9BE3C5" }}>{resume.summary}</div>
                  </div>
                </div>
                {resume.diff_notes && (
                  <div className="intelligence-card">
                    <div className="intel-title">What changed & why</div>
                    {resume.diff_notes.map((n, i) => <div key={i} style={{ fontSize: 12, color: "#C4BFD9", fontFamily: "var(--mono)", marginBottom: 4 }}>· {n}</div>)}
                  </div>
                )}
                <div className="flex-between mt-16">
                  <div className="text-muted text-sm">Resume tailored for {opp.company_name}'s focus on {intel?.key_signals?.[0]}</div>
                  <button className="btn btn-primary" onClick={runEmail}><Icon name="mail" size={14} />Generate Email →</button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Step: Email */}
        {step === "email" && (
          <div className="fade-in">
            {loading ? (
              <div className="ai-section"><div className="ai-label"><Icon name="loader" size={12} />Composing personalized email...</div><div className="ai-text">Writing opening referencing {opp.company_name}'s signals, bridging to your projects...</div></div>
            ) : (
              <div className="email-editor">
                <div className="mb-12">
                  <div className="field-label mb-8">Subject Line</div>
                  <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="Subject" maxLength={80} />
                  <div className={`char-count ${emailSubject.length > 60 ? "over" : ""}`}>{emailSubject.length}/60 chars</div>
                </div>
                <div className="mb-12">
                  <div className="field-label mb-8">Email Body</div>
                  <textarea value={emailBody} onChange={(e) => setEmailBody(e.target.value)} rows={8} />
                  <div className={`char-count ${wordCount > 180 ? "over" : wordCount > 150 ? "warn" : ""}`}>{wordCount}/180 words</div>
                </div>
                <div className="mb-16">
                  <div className="field-label mb-8">Contact Email</div>
                  <input className="email-editor" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="recruiter@company.com" type="email" />
                </div>
                <div className="flex-between">
                  <button className="btn btn-ghost btn-sm" onClick={() => setStep("tailor")}><Icon name="arrow" size={12} color="currentColor" style={{ transform: "rotate(180deg)" }} />Back</button>
                  <button className="btn btn-primary" onClick={() => setStep("review")}><Icon name="eye" size={14} />Review Draft →</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step: Review */}
        {step === "review" && (
          <div className="fade-in">
            <div className="ai-section mb-16">
              <div className="ai-label"><Icon name="warning" size={12} />Human Approval Required</div>
              <div className="ai-text">Nothing sends until you approve. Review every detail below.</div>
            </div>
            <div className="card mb-16" style={{ padding: 20 }}>
              <div className="field-label mb-4">To</div>
              <div className="text-mono text-sm mb-12">{contactEmail || "(no email set — please go back and add)"}</div>
              <div className="field-label mb-4">Subject</div>
              <div className="text-sm mb-12" style={{ fontWeight: 600 }}>{emailSubject}</div>
              <div className="divider" />
              <div className="ai-text" style={{ whiteSpace: "pre-wrap" }}>{emailBody}</div>
            </div>
            <div className="intelligence-card mb-16">
              <div className="intel-title">Tailored Summary (will be attached as PDF)</div>
              <div style={{ fontSize: 13, color: "#C4BFD9", fontFamily: "var(--mono)", lineHeight: 1.6 }}>{resume?.summary}</div>
            </div>
            <div className="flex-between">
              <div className="inline-row">
                <button className="btn btn-ghost btn-sm" onClick={() => setStep("email")}><Icon name="edit" size={12} />Edit</button>
                <button className="btn btn-danger btn-sm" onClick={onClose}><Icon name="x" size={12} />Discard</button>
              </div>
              <button className="btn btn-success" onClick={() => { onCreated({ opp, intel, resume, emailSubject, emailBody, contactEmail, status: "Approved" }); onClose(); }}>
                <Icon name="check" size={14} />Approve & Schedule Send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Opportunities Page ─────────────────────────────────────────────────────────
function OpportunitiesPage({ profile, applications, onCreateApplication, addToast }) {
  const [filter, setFilter] = useState("all");
  const [discovering, setDiscovering] = useState(false);
  const [selected, setSelected] = useState(null);

  const filtered = filter === "all" ? MOCK_OPPORTUNITIES : MOCK_OPPORTUNITIES.filter((o) => o.is_remote ? filter === "remote" : filter === "onsite");

  const handleApply = (opp) => {
    const existing = applications.find((a) => a.opp.company_domain === opp.company_domain);
    if (existing) {
      if (!window.confirm(`⚠️ You already have an application for ${opp.company_name} (Status: ${existing.status}). Apply anyway for a different role?`)) return;
    }
    setSelected(opp);
  };

  const handleDiscovery = async () => {
    setDiscovering(true);
    await new Promise((r) => setTimeout(r, 2200));
    setDiscovering(false);
    addToast("success", "Discovery complete — 6 new opportunities found");
  };

  return (
    <div className="fade-in">
      <div className="page-header flex-between">
        <div>
          <div className="page-title">Opportunities</div>
          <div className="page-sub">Internships discovered across LinkedIn, Wellfound, Glassdoor, Internshala & career pages</div>
        </div>
        <button className="btn btn-primary" onClick={handleDiscovery} disabled={discovering}>
          {discovering ? <Icon name="loader" size={14} /> : <Icon name="compass" size={14} />}
          {discovering ? "Scanning..." : "Run Discovery"}
        </button>
      </div>

      {discovering && <LoadingBar />}

      <div className="tabs">
        {[["all", "All"], ["remote", "Remote"], ["onsite", "On-Site"]].map(([v, l]) => (
          <button key={v} className={`tab ${filter === v ? "active" : ""}`} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      <div className="grid-2">
        {filtered.map((opp) => {
          const applied = applications.find((a) => a.opp.company_domain === opp.company_domain);
          return (
            <div key={opp.id} className="opp-card">
              <div className="flex-between mb-4">
                <div className="opp-company">{opp.company_name}</div>
                <span className={`source-badge source-${opp.source_platform}`}>{opp.source_platform.replace("_", " ")}</span>
              </div>
              <div className="opp-role">{opp.title}</div>
              <div className="opp-tags">
                {opp.tech_stack.slice(0, 4).map((t) => <span key={t} className="tag tech">{t}</span>)}
                {opp.is_remote && <span className="tag" style={{ color: "var(--green)", borderColor: "rgba(16,185,129,0.2)" }}>Remote</span>}
              </div>
              <div className="flex-between">
                <div className="opp-location">{opp.location} · {new Date(opp.posted_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
                {applied ? (
                  <span style={{ fontSize: 12, color: "var(--green)", fontFamily: "var(--mono)", fontWeight: 600 }}>✓ {applied.status}</span>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => handleApply(opp)}>
                    <Icon name="sparkle" size={12} />AI Apply
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selected && (
        <ApplicationModal
          opp={selected}
          profile={profile}
          onClose={() => setSelected(null)}
          onCreated={(app) => { onCreateApplication(app); addToast("success", `Draft approved for ${app.opp.company_name}! Scheduled for next send window.`); }}
        />
      )}
    </div>
  );
}

// ── Pipeline Page ──────────────────────────────────────────────────────────────
function PipelinePage({ applications, onStatusChange }) {
  const [selected, setSelected] = useState(null);

  const byStage = PIPELINE_STAGES.reduce((acc, s) => {
    acc[s] = applications.filter((a) => a.status === s);
    return acc;
  }, {});

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="page-title">Application Pipeline</div>
        <div className="page-sub">{applications.length} applications across {PIPELINE_STAGES.length} stages</div>
      </div>

      {applications.length === 0 ? (
        <div className="empty-state">
          <Icon name="columns" size={48} />
          <div className="empty-title">No applications yet</div>
          <div className="empty-sub">Go to Opportunities and hit AI Apply on any listing</div>
        </div>
      ) : (
        <div className="kanban">
          {PIPELINE_STAGES.map((stage) => (
            <div key={stage} className="kanban-col">
              <div className="kanban-header" style={{ borderColor: STAGE_COLORS[stage] + "33" }}>
                <span className="kanban-title" style={{ color: STAGE_COLORS[stage] }}>{stage}</span>
                <span className="kanban-count">{byStage[stage].length}</span>
              </div>
              <div className="kanban-cards">
                {byStage[stage].map((app, i) => (
                  <div key={i} className="pipeline-card" onClick={() => setSelected(app)}>
                    <div className="flex-between mb-4">
                      <div className="pipeline-company">{app.opp.company_name}</div>
                      <div className="pipeline-status-dot" style={{ background: STAGE_COLORS[stage] }} />
                    </div>
                    <div className="pipeline-role">{app.opp.title}</div>
                    <div className="pipeline-date">{app.opp.location}</div>
                    {stage === "Sent" && <div className="mt-12" style={{ fontSize: 10, color: "var(--amber)", fontFamily: "var(--mono)" }}>↑ Follow-up due in 5d</div>}
                    {stage === "Opened" && <div className="mt-12" style={{ fontSize: 10, color: "var(--green)", fontFamily: "var(--mono)" }}>👁 Opened · no reply yet</div>}
                  </div>
                ))}
                {byStage[stage].length === 0 && (
                  <div style={{ padding: "20px 12px", textAlign: "center", color: "var(--border2)", fontSize: 12 }}>—</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)}><Icon name="x" size={16} /></button>
            <div className="modal-title">{selected.opp.company_name}</div>
            <div className="modal-sub">{selected.opp.title} · {selected.status}</div>
            <div className="intelligence-card mb-12">
              <div className="intel-title">Email Subject</div>
              <div className="text-sm">{selected.emailSubject || "(no subject)"}</div>
            </div>
            <div className="intelligence-card mb-12">
              <div className="intel-title">Email Body</div>
              <div className="ai-text" style={{ whiteSpace: "pre-wrap" }}>{selected.emailBody || "(no body)"}</div>
            </div>
            <div className="intelligence-card mb-16">
              <div className="intel-title">Tailored Summary</div>
              <div className="ai-text">{selected.resume?.summary || "(no summary)"}</div>
            </div>
            <div className="field-label mb-8">Move to Stage</div>
            <div className="chip-row">
              {PIPELINE_STAGES.map((s) => (
                <button key={s} className={`chip ${selected.status === s ? "selected" : ""}`} onClick={() => { onStatusChange(selected, s); setSelected({ ...selected, status: s }); }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Analytics Page ─────────────────────────────────────────────────────────────
function AnalyticsPage({ applications }) {
  const sent = applications.filter((a) => ["Sent", "Opened", "Replied", "Interview"].includes(a.status)).length;
  const opened = applications.filter((a) => ["Opened", "Replied", "Interview"].includes(a.status)).length;
  const replied = applications.filter((a) => ["Replied", "Interview"].includes(a.status)).length;
  const interviews = applications.filter((a) => a.status === "Interview").length;

  const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;
  const replyRate = sent > 0 ? Math.round((replied / sent) * 100) : 0;

  const weeklyData = [3, 5, 8, 6, 12, 10, 15, applications.length];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="page-title">Analytics</div>
        <div className="page-sub">Application performance and outreach metrics</div>
      </div>

      <div className="grid-4 mb-24">
        <div className="stat-card accent">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{applications.length}</div>
          <div className="stat-sub">all time</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Open Rate</div>
          <div className="stat-value" style={{ color: "var(--green)" }}>{openRate}%</div>
          <div className="stat-sub">target: 45%</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-label">Reply Rate</div>
          <div className="stat-value" style={{ color: "var(--amber)" }}>{replyRate}%</div>
          <div className="stat-sub">target: 12%</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-label">Interviews</div>
          <div className="stat-value" style={{ color: "var(--pink)" }}>{interviews}</div>
          <div className="stat-sub">conversion pipeline</div>
        </div>
      </div>

      <div className="grid-2 mb-24">
        <div className="card">
          <div className="fw-700 mb-16">Weekly Application Volume</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120 }}>
            {weeklyData.map((v, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: "100%", background: i === weeklyData.length - 1 ? "var(--accent)" : "rgba(124,92,252,0.3)", borderRadius: "4px 4px 0 0", height: `${(v / Math.max(...weeklyData)) * 100}px`, transition: "height 0.4s ease" }} />
                <span style={{ fontSize: 10, color: "var(--muted)", fontFamily: "var(--mono)" }}>W{i + 1}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="fw-700 mb-16">Funnel Metrics</div>
          {[
            { label: "Applications Sent", value: sent, total: applications.length, color: "var(--accent)" },
            { label: "Emails Opened", value: opened, total: Math.max(sent, 1), color: "var(--green)" },
            { label: "Replies Received", value: replied, total: Math.max(sent, 1), color: "var(--amber)" },
            { label: "Interviews Secured", value: interviews, total: Math.max(replied, 1), color: "var(--pink)" },
          ].map(({ label, value, total, color }) => (
            <div key={label} className="mb-12">
              <div className="flex-between mb-4">
                <span className="text-sm">{label}</span>
                <span className="text-mono text-xs text-muted">{value}/{total}</span>
              </div>
              <div className="progress-bar-wrap">
                <div className="progress-bar" style={{ width: `${total > 0 ? (value / total) * 100 : 0}%`, background: color }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="fw-700 mb-16">SES Deliverability Health</div>
        <div className="grid-3">
          {[
            { label: "Inbox Placement", value: "94.2%", target: "> 85%", ok: true },
            { label: "Bounce Rate", value: "0.3%", target: "< 2%", ok: true },
            { label: "Complaint Rate", value: "0.04%", target: "< 0.1%", ok: true },
          ].map(({ label, value, target, ok }) => (
            <div key={label} className="intelligence-card" style={{ borderColor: ok ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)" }}>
              <div className="intel-title">{label}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: ok ? "var(--green)" : "var(--red)" }}>{value}</div>
              <div className="text-xs text-muted mt-12">Target: {target}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Profile Page ───────────────────────────────────────────────────────────────
function ProfilePage({ profile, setProfile, addToast }) {
  const [name, setName] = useState(profile.display_name || "");
  const [email, setEmail] = useState(profile.email || "");
  const [sendingEmail, setSendingEmail] = useState(profile.sending_email || "");
  const [hasResume, setHasResume] = useState(!!profile.resume_json);
  const [roles, setRoles] = useState(profile.target_roles || []);
  const [saving, setSaving] = useState(false);

  const allRoles = ["SWE", "PM", "Data Science", "Design", "ML/AI", "DevRel", "Growth"];

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    setProfile({ ...profile, display_name: name, email, sending_email: sendingEmail, target_roles: roles });
    setSaving(false);
    addToast("success", "Profile saved successfully");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    addToast("success", `Resume "${file.name}" uploaded and parsed`);
    setHasResume(true);
    setProfile({ ...profile, resume_json: { summary: "Experienced software engineer specializing in full-stack development", experience: ["SWE Intern — built internal tooling with React and Node.js"], projects: ["OpenTracker: analytics dashboard", "QuickAPI: API bootstrapper"], skills: ["React", "TypeScript", "Node.js", "Python", "PostgreSQL"] } });
  };

  return (
    <div className="fade-in" style={{ maxWidth: 680 }}>
      <div className="page-header">
        <div className="page-title">Profile</div>
        <div className="page-sub">Your identity and base resume power every application</div>
      </div>

      <div className="card mb-24">
        <div className="profile-section-title">Personal Info</div>
        <div className="grid-2 mb-16">
          <div>
            <div className="field-label mb-8">Display Name</div>
            <input className="email-editor" style={{ width: "100%", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "var(--text)", fontFamily: "var(--mono)", outline: "none" }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <div className="field-label mb-8">Account Email</div>
            <input className="email-editor" style={{ width: "100%", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "var(--text)", fontFamily: "var(--mono)", outline: "none" }} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" />
          </div>
        </div>
        <div className="mb-16">
          <div className="field-label mb-8">Sending Email (SES-verified)</div>
          <input className="email-editor" style={{ width: "100%", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "var(--text)", fontFamily: "var(--mono)", outline: "none" }} value={sendingEmail} onChange={(e) => setSendingEmail(e.target.value)} placeholder="firstname@yourdomain.com" type="email" />
          <div className="text-xs text-muted mt-12" style={{ fontFamily: "var(--mono)" }}>DKIM + SPF configured · SES status: <span className="text-green">Active</span></div>
        </div>
      </div>

      <div className="card mb-24">
        <div className="profile-section-title">Base Resume</div>
        <label>
          <input type="file" accept=".pdf,.docx" style={{ display: "none" }} onChange={handleFileUpload} />
          <div className={`upload-zone ${hasResume ? "has-file" : ""}`}>
            <Icon name={hasResume ? "check" : "upload"} size={32} color={hasResume ? "var(--green)" : "var(--muted)"} />
            <div style={{ marginTop: 12, fontWeight: 600, color: hasResume ? "var(--green)" : "var(--text)" }}>
              {hasResume ? "Resume uploaded and parsed ✓" : "Upload your base resume"}
            </div>
            <div className="text-xs text-muted mt-12" style={{ fontFamily: "var(--mono)" }}>PDF or DOCX · Parsed into structured JSON for tailoring</div>
          </div>
        </label>
        {hasResume && profile.resume_json && (
          <div className="intelligence-card mt-12">
            <div className="intel-title">Parsed sections</div>
            <div className="chip-row">
              {Object.keys(profile.resume_json).map((k) => <span key={k} className="tag">{k}</span>)}
            </div>
          </div>
        )}
      </div>

      <div className="card mb-24">
        <div className="profile-section-title">Target Roles</div>
        <div className="chip-row">
          {allRoles.map((r) => (
            <button key={r} className={`chip ${roles.includes(r) ? "selected" : ""}`} onClick={() => setRoles(roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r])}>{r}</button>
          ))}
        </div>
      </div>

      <div className="card mb-24">
        <div className="profile-section-title">Daily Send Limit</div>
        <div className="inline-row">
          <select defaultValue="10">
            {[5, 7, 10].map((v) => <option key={v} value={v}>{v} emails/day</option>)}
          </select>
          <span className="text-xs text-muted text-mono">Hard max: 10/day — protects sending reputation</span>
        </div>
      </div>

      <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
        {saving ? <Icon name="loader" size={14} /> : <Icon name="check" size={14} />}
        {saving ? "Saving..." : "Save Profile"}
      </button>
    </div>
  );
}

// ── Approval Queue Page ────────────────────────────────────────────────────────
function QueuePage({ applications, onStatusChange, addToast }) {
  const pending = applications.filter((a) => a.status === "Drafted");
  const approved = applications.filter((a) => a.status === "Approved");

  const [tab, setTab] = useState("pending");

  const list = tab === "pending" ? pending : approved;

  return (
    <div className="fade-in">
      <div className="page-header flex-between">
        <div>
          <div className="page-title">Approval Queue</div>
          <div className="page-sub">Review every draft before anything sends</div>
        </div>
        {pending.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(124,92,252,0.1)", border: "1px solid rgba(124,92,252,0.2)", borderRadius: 10, padding: "8px 14px" }}>
            <div className="pulse-dot" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)" }} />
            <span style={{ fontSize: 13, color: "var(--accent2)" }}>{pending.length} awaiting review</span>
          </div>
        )}
      </div>

      <div className="tabs">
        <button className={`tab ${tab === "pending" ? "active" : ""}`} onClick={() => setTab("pending")}>Pending Review {pending.length > 0 && `(${pending.length})`}</button>
        <button className={`tab ${tab === "approved" ? "active" : ""}`} onClick={() => setTab("approved")}>Approved {approved.length > 0 && `(${approved.length})`}</button>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <Icon name="check" size={48} />
          <div className="empty-title">{tab === "pending" ? "Queue is clear" : "No approved drafts"}</div>
          <div className="empty-sub">{tab === "pending" ? "Apply to opportunities to generate drafts" : "Approve drafts from the Pending tab"}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {list.map((app, i) => (
            <div key={i} className="card">
              <div className="flex-between mb-16">
                <div>
                  <div className="fw-700" style={{ fontSize: 17 }}>{app.opp.company_name}</div>
                  <div className="text-mono text-sm text-muted">{app.opp.title} · {app.opp.location}</div>
                </div>
                <div className="inline-row">
                  {tab === "pending" && (
                    <>
                      <button className="btn btn-danger btn-sm" onClick={() => { onStatusChange(app, "Discovered"); addToast("success", "Draft discarded"); }}>
                        <Icon name="x" size={12} />Discard
                      </button>
                      <button className="btn btn-success" onClick={() => { onStatusChange(app, "Approved"); addToast("success", `✓ Approved! Scheduled for next send window.`); }}>
                        <Icon name="check" size={14} />Approve & Schedule
                      </button>
                    </>
                  )}
                  {tab === "approved" && (
                    <span style={{ fontSize: 12, color: "var(--green)", fontFamily: "var(--mono)", fontWeight: 600 }}>
                      ✓ Approved · Scheduled
                    </span>
                  )}
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <div className="field-label mb-8">Email Subject</div>
                  <div className="intelligence-card" style={{ padding: 12 }}>
                    <div className="text-sm">{app.emailSubject || "No subject generated"}</div>
                  </div>
                  <div className="field-label mb-8 mt-12">Email Body Preview</div>
                  <div className="intelligence-card" style={{ padding: 12 }}>
                    <div className="ai-text" style={{ fontSize: 12, whiteSpace: "pre-wrap", maxHeight: 140, overflow: "hidden" }}>{(app.emailBody || "").substring(0, 300)}{app.emailBody?.length > 300 ? "..." : ""}</div>
                  </div>
                </div>
                <div>
                  <div className="field-label mb-8">Tailored Summary (Diff)</div>
                  <div className="diff-block" style={{ borderColor: "rgba(16,185,129,0.2)", color: "#9BE3C5" }}>
                    {app.resume?.summary || "No tailoring available"}
                  </div>
                  {app.intel && (
                    <div className="intelligence-card mt-12">
                      <div className="intel-title">Company Intelligence</div>
                      <div className="intel-tags">
                        <span className="tag">Tone: {app.intel.tone}</span>
                        <span className="tag">{app.intel.size_guess}</span>
                        {app.intel.culture_signals?.slice(0, 2).map((c) => <span key={c} className="tag">{c}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function InternPilot() {
  const [page, setPage] = useState("opportunities");
  const [applications, setApplications] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [profile, setProfile] = useState({
    display_name: "Divyank",
    email: "divyank@example.com",
    sending_email: "divyank@myportfolio.dev",
    target_roles: ["SWE", "PM"],
    ses_status: "active",
  });

  const addToast = useCallback((type, message) => {
    const id = Date.now();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const onCreateApplication = useCallback((app) => {
    setApplications((prev) => [...prev, { ...app, status: "Approved", createdAt: new Date().toISOString() }]);
  }, []);

  const onStatusChange = useCallback((app, newStatus) => {
    setApplications((prev) => prev.map((a) => a.opp.id === app.opp.id ? { ...a, status: newStatus } : a));
  }, []);

  const pendingCount = applications.filter((a) => a.status === "Drafted").length;

  const navItems = [
    { id: "opportunities", icon: "compass", label: "Discover" },
    { id: "queue", icon: "mail", label: "Queue", badge: pendingCount || null },
    { id: "pipeline", icon: "columns", label: "Pipeline" },
    { id: "analytics", icon: "chart", label: "Analytics" },
    { id: "profile", icon: "user", label: "Profile" },
  ];

  return (
    <>
      <style>{styles}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <div className="logo-mark"><Icon name="rocket" size={16} color="white" /></div>
            <div className="logo-text">Intern<span>Pilot</span></div>
          </div>

          <div className="nav-section">
            <div className="nav-label">Navigation</div>
            {navItems.map(({ id, icon, label, badge }) => (
              <button key={id} className={`nav-btn ${page === id ? "active" : ""}`} onClick={() => setPage(id)} style={{ position: "relative" }}>
                <Icon name={icon} size={16} />
                {label}
                {badge ? <span className="nav-badge">{badge}</span> : null}
              </button>
            ))}
          </div>

          <div className="sidebar-footer">
            <div className="ses-indicator">
              <div className="dot" />
              <span>SES Active · DKIM ✓</span>
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: "var(--muted)", fontFamily: "var(--mono)" }}>
              {applications.filter((a) => ["Sent", "Opened", "Replied", "Interview"].includes(a.status)).length}/10 sent today
            </div>
          </div>
        </aside>

        <main className="main">
          {page === "opportunities" && <OpportunitiesPage profile={profile} applications={applications} onCreateApplication={onCreateApplication} addToast={addToast} />}
          {page === "queue" && <QueuePage applications={applications} onStatusChange={onStatusChange} addToast={addToast} />}
          {page === "pipeline" && <PipelinePage applications={applications} onStatusChange={onStatusChange} />}
          {page === "analytics" && <AnalyticsPage applications={applications} />}
          {page === "profile" && <ProfilePage profile={profile} setProfile={setProfile} addToast={addToast} />}
        </main>

        <Toast toasts={toasts} />
      </div>
    </>
  );
}
