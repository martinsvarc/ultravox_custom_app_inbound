"use client";

import { useState, useRef, useCallback, useEffect, ReactNode } from "react";

interface Closer {
  name: string;
  phone: string;
  priority: number;
}

interface DayHours {
  enabled: boolean;
  open: string;
  close: string;
}

interface Settings {
  system_prompt: string;
  opener: string;
  opener_speaks_first: boolean;
  transfer_enabled: boolean;
  closers: Closer[];
  twilio_sid: string;
  twilio_auth_token: string;
  twilio_phone: string;
  ultravox_api_key: string;
  ultravox_agent_id: string;
  ultravox_voice_id: string;
  ghl_calendar_id: string;
  business_hours: Record<string, DayHours>;
  scenario_a_script: string;
  scenario_b_script: string;
  transfer_connecting_msg: string;
  transfer_retry_msg: string;
  scenario_a_opener: string;
  transfer_error_msg: string;
}

function showToast(msg: string) {
  const t = document.getElementById("toast");
  const m = document.getElementById("toast-msg");
  if (t && m) {
    m.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2800);
  }
}

function Section({
  title,
  subtitle,
  defaultOpen = true,
  children,
}: {
  title: string;
  subtitle: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ marginBottom: "8px" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "none",
          border: "none",
          borderBottom: "1px solid var(--border)",
          padding: "18px 0 14px",
          cursor: "pointer",
          color: "var(--text-primary)",
        }}
      >
        <div style={{ textAlign: "left" }}>
          <div
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.1rem",
              fontWeight: 500,
              letterSpacing: "0.02em",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "0.72rem",
              color: "var(--text-muted)",
              fontWeight: 300,
              marginTop: "4px",
            }}
          >
            {subtitle}
          </div>
        </div>
        <span
          style={{
            fontSize: "0.7rem",
            color: "var(--text-muted)",
            transition: "transform 0.2s",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        >
          ▼
        </span>
      </button>
      {open && <div style={{ paddingTop: "16px" }}>{children}</div>}
    </div>
  );
}

export function SettingsClient({
  initialSettings,
}: {
  initialSettings: Settings;
}) {
  const [transferEnabled, setTransferEnabled] = useState(
    initialSettings.transfer_enabled
  );
  const [closers, setClosers] = useState<Closer[]>(initialSettings.closers);
  const [opener, setOpener] = useState(initialSettings.opener);
  const [openerSpeaksFirst, setOpenerSpeaksFirst] = useState(
    initialSettings.opener_speaks_first
  );
  const [prompt, setPrompt] = useState(initialSettings.system_prompt);
  const [businessHours, setBusinessHours] = useState<Record<string, DayHours>>(
    initialSettings.business_hours
  );
  const [scenarioAScript, setScenarioAScript] = useState(
    initialSettings.scenario_a_script
  );
  const [scenarioBScript, setScenarioBScript] = useState(
    initialSettings.scenario_b_script
  );
  const [transferConnectingMsg, setTransferConnectingMsg] = useState(
    initialSettings.transfer_connecting_msg
  );
  const [transferRetryMsg, setTransferRetryMsg] = useState(
    initialSettings.transfer_retry_msg
  );
  const [scenarioAOpener, setScenarioAOpener] = useState(
    initialSettings.scenario_a_opener
  );
  const [transferErrorMsg, setTransferErrorMsg] = useState(
    initialSettings.transfer_error_msg
  );
  const [saving, setSaving] = useState(false);

  // Credentials
  const [twilioSid, setTwilioSid] = useState(initialSettings.twilio_sid);
  const [twilioAuth, setTwilioAuth] = useState(
    initialSettings.twilio_auth_token
  );
  const [twilioPhone, setTwilioPhone] = useState(
    initialSettings.twilio_phone
  );
  const [ultravoxKey, setUltravoxKey] = useState(
    initialSettings.ultravox_api_key
  );
  const [ultravoxAgentId, setUltravoxAgentId] = useState(
    initialSettings.ultravox_agent_id
  );
  const [ultravoxVoiceId, setUltravoxVoiceId] = useState(
    initialSettings.ultravox_voice_id
  );
  const [ghlCalendarId, setGhlCalendarId] = useState(
    initialSettings.ghl_calendar_id
  );

  function addCloser() {
    setClosers([
      ...closers,
      { name: "", phone: "", priority: closers.length + 1 },
    ]);
  }

  function removeCloser(index: number) {
    const updated = closers
      .filter((_, i) => i !== index)
      .map((c, i) => ({ ...c, priority: i + 1 }));
    setClosers(updated);
  }

  function updateCloser(index: number, field: "name" | "phone", value: string) {
    const updated = [...closers];
    updated[index] = { ...updated[index], [field]: value };
    setClosers(updated);
  }

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

  const saveSettings = useCallback(async () => {
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        system_prompt: prompt,
        opener,
        opener_speaks_first: openerSpeaksFirst,
        transfer_enabled: transferEnabled,
        closers,
        business_hours: businessHours,
        scenario_a_script: scenarioAScript,
        scenario_b_script: scenarioBScript,
        transfer_connecting_msg: transferConnectingMsg,
        transfer_retry_msg: transferRetryMsg,
        scenario_a_opener: scenarioAOpener,
        transfer_error_msg: transferErrorMsg,
        twilio_phone: twilioPhone,
        ultravox_agent_id: ultravoxAgentId,
        ultravox_voice_id: ultravoxVoiceId,
        ghl_calendar_id: ghlCalendarId,
      };

      if (!twilioSid.startsWith("****")) body.twilio_sid = twilioSid;
      if (!twilioAuth.startsWith("****")) body.twilio_auth_token = twilioAuth;
      if (!ultravoxKey.startsWith("****")) body.ultravox_api_key = ultravoxKey;

      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to save");
      showToast("Saved — live on next call");
    } catch {
      showToast("Error saving settings");
    } finally {
      setSaving(false);
    }
  }, [
    prompt, opener, openerSpeaksFirst, transferEnabled, closers, businessHours,
    scenarioAScript, scenarioBScript, transferConnectingMsg, transferRetryMsg,
    scenarioAOpener, transferErrorMsg, twilioPhone, ultravoxAgentId,
    ultravoxVoiceId, ghlCalendarId, twilioSid, twilioAuth, ultravoxKey,
  ]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveSettings();
    }, 1000);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [saveSettings]);

  const autoSaveLabel = (
    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
      {saving ? "Saving..." : "Auto-saves"}
    </span>
  );

  return (
    <div>
      <div className="page-header">
        <div className="page-tag">Configuration</div>
        <h2>Settings</h2>
        <p>
          Changes auto-save and go live on the next inbound call.{" "}
          {saving && (
            <span style={{ color: "var(--whiskey)" }}>Saving...</span>
          )}
        </p>
      </div>

      {/* ─────────────── SECTION 1: CALL ROUTING ─────────────── */}
      <Section
        title="Call Routing"
        subtitle="How qualified leads get connected — transfers, hours, and closers"
        defaultOpen={true}
      >
        {/* Live Transfer Toggle */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Live Transfer</div>
          </div>
          <div className="toggle-row">
            <div className="toggle-label">
              <strong>Enable live transfers to closer</strong>
              <span>
                When on, qualified leads are transferred immediately. When off,
                Rose sends a callback text instead (Scenario A).
              </span>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={transferEnabled}
                onChange={(e) => setTransferEnabled(e.target.checked)}
              />
              <span className="toggle-track"></span>
            </label>
          </div>
          <div
            style={{
              marginTop: "16px",
              fontSize: "0.75rem",
              color: transferEnabled ? "#4caf76" : "var(--text-muted)",
              fontWeight: 500,
            }}
          >
            {transferEnabled
              ? "● Live transfers active"
              : "○ Callback text only — transfers disabled"}
          </div>
        </div>

        {/* Business Hours */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Business Hours</div>
            <span
              style={{
                fontSize: "0.7rem",
                color: "var(--text-muted)",
                fontWeight: 400,
                letterSpacing: "0.04em",
              }}
            >
              Eastern Time (EST/EDT)
            </span>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "20px",
              lineHeight: 1.6,
            }}
          >
            During these hours, Rose tries to transfer or sends a callback text.
            Outside these hours, she locks in their info for a morning callback.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {[
              "monday",
              "tuesday",
              "wednesday",
              "thursday",
              "friday",
              "saturday",
              "sunday",
            ].map((day) => {
              const d = businessHours[day] || {
                enabled: false,
                open: "09:00",
                close: "18:00",
              };
              const shortDay = day.slice(0, 3).charAt(0).toUpperCase() + day.slice(1, 3);
              return (
                <div
                  key={day}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    opacity: d.enabled ? 1 : 0.35,
                    transition: "opacity 0.15s",
                  }}
                >
                  <label
                    className="toggle-switch"
                    style={{ transform: "scale(0.7)", flexShrink: 0 }}
                  >
                    <input
                      type="checkbox"
                      checked={d.enabled}
                      onChange={(e) =>
                        setBusinessHours({
                          ...businessHours,
                          [day]: { ...d, enabled: e.target.checked },
                        })
                      }
                    />
                    <span className="toggle-track"></span>
                  </label>
                  <span
                    style={{
                      width: "36px",
                      fontSize: "0.78rem",
                      fontWeight: 500,
                      flexShrink: 0,
                    }}
                  >
                    {shortDay}
                  </span>
                  <input
                    type="time"
                    value={d.open}
                    disabled={!d.enabled}
                    onChange={(e) =>
                      setBusinessHours({
                        ...businessHours,
                        [day]: { ...d, open: e.target.value },
                      })
                    }
                    className="cred-input"
                    style={{
                      width: "110px",
                      padding: "5px 8px",
                      fontSize: "0.78rem",
                      colorScheme: "dark",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    –
                  </span>
                  <input
                    type="time"
                    value={d.close}
                    disabled={!d.enabled}
                    onChange={(e) =>
                      setBusinessHours({
                        ...businessHours,
                        [day]: { ...d, close: e.target.value },
                      })
                    }
                    className="cred-input"
                    style={{
                      width: "110px",
                      padding: "5px 8px",
                      fontSize: "0.78rem",
                      colorScheme: "dark",
                      flexShrink: 0,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Closer Numbers */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Closer Numbers</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "20px",
              lineHeight: 1.6,
            }}
          >
            Priority order. AI tries #1 first — no answer within 15s moves to
            #2, and so on.
          </p>

          <div className="closer-list">
            {closers.map((c, i) => (
              <div key={i} className="closer-item">
                <span className="closer-priority">#{i + 1}</span>
                <input
                  type="text"
                  value={c.name}
                  placeholder="Name"
                  onChange={(e) => updateCloser(i, "name", e.target.value)}
                />
                <input
                  type="text"
                  value={c.phone}
                  placeholder="Phone number"
                  onChange={(e) => updateCloser(i, "phone", e.target.value)}
                />
                <button
                  className="btn btn-danger"
                  onClick={() => removeCloser(i)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="add-row">
            <button className="btn btn-ghost" onClick={addCloser}>
              + Add closer
            </button>
          </div>
        </div>
      </Section>

      {/* ─────────────── SECTION 2: AI SCRIPTS ─────────────── */}
      <Section
        title="AI Scripts"
        subtitle="What Rose says — the main prompt, opener, and scenario-specific scripts"
        defaultOpen={true}
      >
        {/* Opener */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Opener</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "16px",
              lineHeight: 1.6,
            }}
          >
            The first thing Rose says when she picks up.
          </p>
          <input
            type="text"
            className="cred-input"
            value={opener}
            onChange={(e) => setOpener(e.target.value)}
            placeholder="Hi, this is Rose. Who am I speaking with?"
            style={{ width: "100%", fontSize: "0.95rem" }}
          />
          <div className="toggle-row" style={{ marginTop: "20px" }}>
            <div className="toggle-label">
              <strong>AI speaks first</strong>
              <span>
                When on, Rose says the opener immediately. When off, she waits
                for the caller to speak first.
              </span>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={openerSpeaksFirst}
                onChange={(e) => setOpenerSpeaksFirst(e.target.checked)}
              />
              <span className="toggle-track"></span>
            </label>
          </div>
        </div>

        {/* AI System Prompt */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Main Script</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "16px",
              lineHeight: 1.6,
            }}
          >
            The core instructions Rose follows on every call — qualification,
            objections, tone, compliance.
          </p>
          <textarea
            className="prompt-textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div className="textarea-footer">
            <span className="char-count">
              {prompt.length.toLocaleString()} characters
            </span>
            {autoSaveLabel}
          </div>
        </div>

        {/* Scenario A Script */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Scenario A — Advisors Busy</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "16px",
              lineHeight: 1.6,
            }}
          >
            What Rose says when all advisors are busy during business hours.
            She delivers this then sends a callback text.
          </p>
          <textarea
            className="prompt-textarea"
            value={scenarioAScript}
            onChange={(e) => setScenarioAScript(e.target.value)}
            style={{ minHeight: "120px" }}
          />
          <div className="textarea-footer">
            <span className="char-count">
              {scenarioAScript.length.toLocaleString()} characters
            </span>
            {autoSaveLabel}
          </div>
        </div>

        {/* Scenario B Script */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Scenario B — After Hours</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "16px",
              lineHeight: 1.6,
            }}
          >
            What Rose says when a qualified lead calls outside business hours.
            She locks in their info and asks morning or afternoon.
          </p>
          <textarea
            className="prompt-textarea"
            value={scenarioBScript}
            onChange={(e) => setScenarioBScript(e.target.value)}
            style={{ minHeight: "120px" }}
          />
          <div className="textarea-footer">
            <span className="char-count">
              {scenarioBScript.length.toLocaleString()} characters
            </span>
            {autoSaveLabel}
          </div>
        </div>
      </Section>

      {/* ─────────────── SECTION 3: TRANSFER PHRASES ─────────────── */}
      <Section
        title="Transfer Phrases"
        subtitle="Short messages the caller hears during transfers — usually fine as-is"
        defaultOpen={false}
      >
        <div className="card">
          <div className="card-header">
            <div className="card-title">Connecting Message</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "12px",
              lineHeight: 1.6,
            }}
          >
            What the caller hears right before being connected to a closer.
          </p>
          <input
            type="text"
            className="cred-input"
            value={transferConnectingMsg}
            onChange={(e) => setTransferConnectingMsg(e.target.value)}
            style={{ width: "100%", fontSize: "0.9rem" }}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Retry Message</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "12px",
              lineHeight: 1.6,
            }}
          >
            What the caller hears when the first closer doesn't answer and we
            try the next one.
          </p>
          <input
            type="text"
            className="cred-input"
            value={transferRetryMsg}
            onChange={(e) => setTransferRetryMsg(e.target.value)}
            style={{ width: "100%", fontSize: "0.9rem" }}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Scenario A Opener</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "12px",
              lineHeight: 1.6,
            }}
          >
            The first thing Rose says when no closer answered and she switches
            to the callback flow.
          </p>
          <input
            type="text"
            className="cred-input"
            value={scenarioAOpener}
            onChange={(e) => setScenarioAOpener(e.target.value)}
            style={{ width: "100%", fontSize: "0.9rem" }}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Error Fallback</div>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "var(--text-secondary)",
              fontWeight: 300,
              marginBottom: "12px",
              lineHeight: 1.6,
            }}
          >
            Last resort message if the entire transfer system fails. The caller
            hears this before the call ends.
          </p>
          <input
            type="text"
            className="cred-input"
            value={transferErrorMsg}
            onChange={(e) => setTransferErrorMsg(e.target.value)}
            style={{ width: "100%", fontSize: "0.9rem" }}
          />
        </div>
      </Section>

      {/* ─────────────── SECTION 4: CREDENTIALS ─────────────── */}
      <Section
        title="Credentials"
        subtitle="API keys and phone numbers — only change these if you know what you're doing"
        defaultOpen={false}
      >
        <div className="card">
          <div className="card-header">
            <div className="card-title">Twilio</div>
          </div>
          <div className="cred-grid">
            <div className="cred-field">
              <label>Account SID</label>
              <input
                className="cred-input"
                type="text"
                value={twilioSid}
                onChange={(e) => setTwilioSid(e.target.value)}
                onFocus={(e) => {
                  if (e.target.value.startsWith("****")) e.target.value = "";
                  setTwilioSid("");
                }}
                placeholder="AC..."
              />
            </div>
            <div className="cred-field">
              <label>Auth Token</label>
              <input
                className="cred-input"
                type="text"
                value={twilioAuth}
                onChange={(e) => setTwilioAuth(e.target.value)}
                onFocus={(e) => {
                  if (e.target.value.startsWith("****")) e.target.value = "";
                  setTwilioAuth("");
                }}
                placeholder="Auth token"
              />
            </div>
            <div className="cred-field">
              <label>Phone Number</label>
              <input
                className="cred-input"
                type="text"
                value={twilioPhone}
                onChange={(e) => setTwilioPhone(e.target.value)}
                placeholder="+1..."
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Ultravox</div>
          </div>
          <div className="cred-grid">
            <div className="cred-field">
              <label>API Key</label>
              <input
                className="cred-input"
                type="text"
                value={ultravoxKey}
                onChange={(e) => setUltravoxKey(e.target.value)}
                onFocus={(e) => {
                  if (e.target.value.startsWith("****")) e.target.value = "";
                  setUltravoxKey("");
                }}
                placeholder="API key"
              />
            </div>
            <div className="cred-field">
              <label>Agent ID</label>
              <input
                className="cred-input"
                type="text"
                value={ultravoxAgentId}
                onChange={(e) => setUltravoxAgentId(e.target.value)}
                placeholder="Agent ID"
              />
            </div>
            <div className="cred-field">
              <label>Voice ID</label>
              <input
                className="cred-input"
                type="text"
                value={ultravoxVoiceId}
                onChange={(e) => setUltravoxVoiceId(e.target.value)}
                placeholder="Voice ID"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">GoHighLevel</div>
          </div>
          <div className="cred-grid">
            <div className="cred-field">
              <label>Calendar ID</label>
              <input
                className="cred-input"
                type="text"
                value={ghlCalendarId}
                onChange={(e) => setGhlCalendarId(e.target.value)}
                placeholder="Calendar ID"
              />
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
