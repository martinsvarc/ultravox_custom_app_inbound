"use client";

import { useState, useRef, useCallback, useEffect } from "react";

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
        twilio_phone: twilioPhone,
        ultravox_agent_id: ultravoxAgentId,
        ultravox_voice_id: ultravoxVoiceId,
        ghl_calendar_id: ghlCalendarId,
      };

      // Only send credential fields if they've been changed (not still masked)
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
    scenarioAScript, scenarioBScript, twilioPhone, ultravoxAgentId,
    ultravoxVoiceId, ghlCalendarId, twilioSid, twilioAuth, ultravoxKey,
  ]);

  // Auto-save with 1s debounce on any change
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

  return (
    <div>
      <div className="page-header">
        <div className="page-tag">Configuration</div>
        <h2>Settings</h2>
        <p>
          Changes apply to the next inbound call. Nothing here requires a
          developer.
        </p>
      </div>

      {/* Live Transfer Toggle */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Live Transfer</div>
        </div>
        <div className="toggle-row">
          <div className="toggle-label">
            <strong>Enable live transfers to closer</strong>
            <span>
              When on, qualified leads are transferred immediately. When off, AI
              books an appointment instead.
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
            : "○ Booking only — transfers disabled"}
        </div>
      </div>

      {/* Business Hours */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Business Hours</div>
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
          During these hours, Rose will try to transfer qualified leads live. Outside
          these hours, she'll lock in their info for a morning callback (Scenario B).
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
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
            return (
              <div
                key={day}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  opacity: d.enabled ? 1 : 0.4,
                }}
              >
                <label
                  className="toggle-switch"
                  style={{ transform: "scale(0.75)" }}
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
                    width: "90px",
                    fontSize: "0.82rem",
                    textTransform: "capitalize",
                    fontWeight: 500,
                  }}
                >
                  {day}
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
                    padding: "6px 10px",
                    fontSize: "0.8rem",
                    colorScheme: "dark",
                  }}
                />
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                  }}
                >
                  to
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
                    padding: "6px 10px",
                    fontSize: "0.8rem",
                    colorScheme: "dark",
                  }}
                />
              </div>
            );
          })}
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
          What Rose says when all advisors are busy during business hours. She'll
          deliver this naturally then send a callback text.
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
          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            {saving ? "Saving..." : "Auto-saves"}
          </span>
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
          What Rose says when a qualified lead calls after hours. She'll lock in
          their info and ask for a morning/afternoon preference.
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
          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            {saving ? "Saving..." : "Auto-saves"}
          </span>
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
          Priority order. AI tries #1 first — no answer within 15s moves to #2,
          and so on. Edit names and numbers directly.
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
          The first thing the AI says when it picks up. Keep it short and natural.
        </p>
        <input
          type="text"
          className="cred-input"
          value={opener}
          onChange={(e) => setOpener(e.target.value)}
          placeholder="hey there"
          style={{ width: "100%", fontSize: "0.95rem" }}
        />
        <div className="toggle-row" style={{ marginTop: "20px" }}>
          <div className="toggle-label">
            <strong>AI speaks first</strong>
            <span>
              When on, the AI says the opener immediately. When off, it waits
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
        <div
          style={{
            marginTop: "12px",
            fontSize: "0.75rem",
            color: openerSpeaksFirst ? "var(--text-muted)" : "#4caf76",
            fontWeight: 500,
          }}
        >
          {openerSpeaksFirst
            ? "● AI greets immediately"
            : "○ AI waits for caller to speak"}
        </div>
      </div>

      {/* AI Prompt */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">AI System Prompt</div>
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
          The script and instructions the AI follows on every call. Changes
          auto-save and go live on the next call.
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
          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            {saving ? "Saving..." : "Auto-saves"}
          </span>
        </div>
      </div>

      {/* Credentials */}
      <div className="section-sep">
        <span>Credentials</span>
      </div>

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

      <div style={{ marginTop: "16px", textAlign: "right", fontSize: "0.72rem", color: "var(--text-muted)" }}>
        {saving ? "Saving..." : "All changes auto-save"}
      </div>
    </div>
  );
}
