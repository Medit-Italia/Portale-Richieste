import { useState, useEffect, useRef } from "react";

/* ─── COSTANTI ──────────────────────────────────────────────────────────────── */
const PRIORITIES = [
  { value: "bassa",    label: "Bassa",    color: "#4ade80", dot: "🟢" },
  { value: "media",    label: "Media",    color: "#facc15", dot: "🟡" },
  { value: "alta",     label: "Alta",     color: "#fb923c", dot: "🟠" },
  { value: "urgente",  label: "Urgente",  color: "#f87171", dot: "🔴" },
];

const REQUEST_TYPES = [
  { value: "modifica_distinta",       label: "Modifica Distinta Tecnica",            icon: "🔧" },
  { value: "fattibilita",             label: "Fattibilità Prodotto",                 icon: "📐" },
  { value: "inserimento_configuratore", label: "Inserimento Tessuti / Accessori",    icon: "🧵" },
];

const STATUS_CFG = {
  aperta:        { label: "Aperta",         color: "#6366f1" },
  in_lavorazione:{ label: "In Lavorazione", color: "#f59e0b" },
  attesa_ut:     { label: "Attesa UT",       color: "#a78bfa" },
  chiusa:        { label: "Chiusa",          color: "#34d399" },
  rifiutata:     { label: "Rifiutata",       color: "#f87171" },
};

const ROLE_LABELS = {
  customer_care:  "Customer Care",
  ut:             "Ufficio Tecnico",
  ut_responsabile:"Resp. Ufficio Tecnico",
  quality:        "Controllo Qualità",
  admin:          "Amministratore",
};

const DEFAULT_EMAIL_CONFIG = {
  modifica_distinta:        [],
  fattibilita:              [],
  inserimento_configuratore:[],
};

/* ─── UTILITY ───────────────────────────────────────────────────────────────── */
const nowISO  = () => new Date().toISOString();
const genId   = () => Date.now().toString(36) + Math.random().toString(36).slice(2,5);
const fmtDate = iso => iso ? new Date(iso).toLocaleString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}) : "—";
const diffH   = (a,b) => a && b ? Math.round((new Date(b)-new Date(a))/360000)/10 : null;

function useLS(key, init) {
  const [val, set] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
    catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, set];
}

function simulateEmail(to, subject, body) {
  console.log(`\n📧 EMAIL AGENT\nA: ${to.join(", ")}\nOggetto: ${subject}\n\n${body}\n${"─".repeat(60)}`);
}

/* ─── DESIGN TOKENS ─────────────────────────────────────────────────────────── */
// Palette: warm off-white light, terracotta/rust accent, deep navy/charcoal
const C = {
  bg:        "#F7F4F0",   // warm linen
  surface:   "#FFFFFF",
  surfaceAlt:"#F0EDE8",
  border:    "#DDD8D0",
  borderDark:"#C8C0B4",
  text:      "#1C1917",
  textMid:   "#57534E",
  textLight: "#A8A29E",
  accent:    "#C2410C",   // terracotta
  accentSoft:"#FEE2D5",
  accentMid: "#EA580C",
  navy:      "#1E293B",
  navyMid:   "#334155",
  navyLight: "#CBD5E1",
  success:   "#059669",
  successBg: "#D1FAE5",
  warn:      "#D97706",
  warnBg:    "#FEF3C7",
  danger:    "#DC2626",
  dangerBg:  "#FEE2E2",
  purple:    "#7C3AED",
  purpleBg:  "#EDE9FE",
};

const css = {
  card: {
    background: C.surface,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    boxShadow: "0 1px 4px rgba(28,25,23,0.06)",
  },
};

/* ─── ATOMS ─────────────────────────────────────────────────────────────────── */
function Badge({ status }) {
  const cfg = STATUS_CFG[status] || { label: status, color: C.textLight };
  return (
    <span style={{
      background: cfg.color+"18", color: cfg.color,
      border: `1px solid ${cfg.color}44`,
      borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700,
      letterSpacing: 0.3, whiteSpace: "nowrap"
    }}>{cfg.label}</span>
  );
}

function PBadge({ value }) {
  const p = PRIORITIES.find(x => x.value === value) || PRIORITIES[1];
  return (
    <span style={{
      background: p.color+"22", color: p.color === "#facc15" ? "#92400e" : p.color,
      border: `1px solid ${p.color}55`,
      borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700,
      whiteSpace: "nowrap"
    }}>{p.dot} {p.label}</span>
  );
}

function Btn({ children, variant="primary", size="md", ...props }) {
  const base = {
    borderRadius: 8, fontFamily: "'DM Sans', sans-serif", cursor: "pointer",
    fontWeight: 600, border: "none", transition: "all 0.15s", letterSpacing: 0.2,
    padding: size === "sm" ? "6px 14px" : "10px 20px",
    fontSize: size === "sm" ? 12 : 13,
  };
  const variants = {
    primary: { background: C.accent, color: "#fff", boxShadow: "0 2px 8px rgba(194,65,12,0.25)" },
    secondary: { background: C.surfaceAlt, color: C.textMid, border: `1px solid ${C.border}` },
    navy: { background: C.navy, color: "#fff" },
    danger: { background: C.dangerBg, color: C.danger, border: `1px solid ${C.danger}44` },
    success: { background: C.successBg, color: C.success, border: `1px solid ${C.success}44` },
    ghost: { background: "transparent", color: C.accent, border: `1px solid ${C.accent}` },
  };
  return <button {...props} style={{ ...base, ...variants[variant], ...props.style }}>{children}</button>;
}

function Field({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 18 }}>
      {label && <label style={{ display:"block", marginBottom:6, fontSize:12, color:C.textMid, fontWeight:600, textTransform:"uppercase", letterSpacing:0.6 }}>{label}</label>}
      {children}
      {hint && <div style={{ fontSize:11, color:C.textLight, marginTop:4 }}>{hint}</div>}
    </div>
  );
}

const inputStyle = {
  width:"100%", boxSizing:"border-box",
  background:C.surface, border:`1px solid ${C.border}`,
  borderRadius:8, padding:"10px 14px", color:C.text, fontSize:13,
  outline:"none", fontFamily:"'DM Sans', sans-serif",
};

function Input({ label, hint, ...props }) {
  return (
    <Field label={label} hint={hint}>
      <input {...props} style={{ ...inputStyle, ...props.style }} />
    </Field>
  );
}

function Textarea({ label, maxLen, hint, ...props }) {
  const len = (props.value||"").length;
  return (
    <Field label={label} hint={hint}>
      {maxLen && <div style={{ textAlign:"right", fontSize:11, color: len>maxLen ? C.danger : C.textLight, marginBottom:2 }}>{len}/{maxLen}</div>}
      <textarea {...props} style={{ ...inputStyle, resize:"vertical", minHeight:80, fontFamily:"'DM Sans', sans-serif", ...props.style }} />
    </Field>
  );
}

function Select({ label, options, hint, ...props }) {
  return (
    <Field label={label} hint={hint}>
      <select {...props} style={{ ...inputStyle, cursor:"pointer", ...props.style }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

function Modal({ title, subtitle, onClose, children, wide }) {
  return (
    <div style={{
      position:"fixed", inset:0, background:"rgba(28,25,23,0.55)",
      display:"flex", alignItems:"center", justifyContent:"center",
      zIndex:1000, padding:16, backdropFilter:"blur(3px)"
    }}>
      <div style={{
        ...css.card, width:"100%", maxWidth: wide ? 760 : 620,
        maxHeight:"90vh", overflowY:"auto", padding:32,
      }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24 }}>
          <div>
            <h2 style={{ margin:0, fontSize:20, color:C.text, fontFamily:"'DM Serif Display', Georgia, serif" }}>{title}</h2>
            {subtitle && <p style={{ margin:"4px 0 0", fontSize:13, color:C.textMid }}>{subtitle}</p>}
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:20, color:C.textLight, cursor:"pointer", lineHeight:1 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ─── LOGIN ──────────────────────────────────────────────────────────────────── */
function LoginPage({ onLogin, users }) {
  const [email, setEmail] = useState("");
  const [pwd,   setPwd]   = useState("");
  const [err,   setErr]   = useState("");

  function go() {
    const u = users.find(x => x.email.toLowerCase()===email.toLowerCase() && x.password===pwd && x.active);
    if (u) { setErr(""); onLogin(u); }
    else setErr("Credenziali non valide o utente disattivato.");
  }

  return (
    <div style={{
      minHeight:"100vh", background: C.bg,
      display:"flex", alignItems:"center", justifyContent:"center",
      fontFamily:"'DM Sans', sans-serif"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Serif+Display&display=swap" rel="stylesheet" />

      {/* Decorative stripes */}
      <div style={{ position:"fixed", top:0, left:0, right:0, height:5,
        background:`linear-gradient(90deg, ${C.accent}, ${C.accentMid}, #FCD34D, ${C.accent})` }} />

      <div style={{ display:"flex", width:"100%", maxWidth:900, minHeight:520, borderRadius:20, overflow:"hidden", boxShadow:"0 24px 80px rgba(28,25,23,0.14)" }}>
        {/* Left panel */}
        <div style={{
          flex:1, background: C.navy,
          padding:48, display:"flex", flexDirection:"column", justifyContent:"space-between",
        }}>
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:40 }}>
              <div style={{ width:44, height:44, borderRadius:10, background:C.accent, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22 }}>☀️</div>
              <div>
                <div style={{ fontSize:18, fontWeight:700, color:"#fff", fontFamily:"'DM Serif Display', serif", letterSpacing:0.5 }}>MEDIT</div>
                <div style={{ fontSize:10, color:C.navyLight, letterSpacing:2, textTransform:"uppercase" }}>Tende & Schermature Solari</div>
              </div>
            </div>
            <h1 style={{ fontSize:28, color:"#fff", fontFamily:"'DM Serif Display', serif", lineHeight:1.3, margin:"0 0 16px" }}>
              Portale<br/>Gestione Richieste
            </h1>
            <p style={{ fontSize:13, color:C.navyLight, lineHeight:1.8, margin:0 }}>
              Modifiche distinta tecnica · Fattibilità prodotto · Inserimento configuratore
            </p>
          </div>
          <div style={{ borderTop:`1px solid ${C.navyMid}`, paddingTop:24 }}>
            {["Modifica Distinta Tecnica","Fattibilità Prodotto","Inserimento Tessuti / Accessori"].map(t => (
              <div key={t} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
                <div style={{ width:6, height:6, borderRadius:"50%", background:C.accent }} />
                <span style={{ fontSize:12, color:C.navyLight }}>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right panel */}
        <div style={{ width:360, background:C.surface, padding:48, display:"flex", flexDirection:"column", justifyContent:"center" }}>
          <h2 style={{ margin:"0 0 8px", fontSize:22, color:C.text, fontFamily:"'DM Serif Display', serif" }}>Accedi</h2>
          <p style={{ margin:"0 0 32px", fontSize:13, color:C.textMid }}>Inserisci le tue credenziali aziendali</p>
          <Input label="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nome@medit.it" />
          <Input label="Password" type="password" value={pwd} onChange={e=>setPwd(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&go()} />
          {err && <div style={{ fontSize:12, color:C.danger, marginBottom:12 }}>{err}</div>}
          <Btn style={{ width:"100%", padding:"12px" }} onClick={go}>Accedi →</Btn>
          {users.length === 0 && (
            <div style={{ marginTop:16, padding:12, background:C.accentSoft, borderRadius:8, fontSize:12, color:C.accent, border:`1px solid ${C.accent}44` }}>
              ⚠️ Nessun utente presente. Accedi come amministratore per creare gli utenti.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── FORM NUOVA RICHIESTA ──────────────────────────────────────────────────── */
function NewRequestModal({ currentUser, emailConfig, onClose, onSubmit }) {
  const [type, setType] = useState("modifica_distinta");
  const [priority, setPriority] = useState("media");
  const [orderNum, setOrderNum] = useState("");
  const [desc,  setDesc]  = useState("");
  const [model, setModel] = useState("");
  const [meas,  setMeas]  = useState("");
  const [notes, setNotes] = useState("");
  const [accDesc, setAccDesc] = useState("");
  const [fileName, setFileName] = useState("");
  const fileRef = useRef();

  function submit() {
    const body = type==="modifica_distinta" ? desc
                 : type==="fattibilita"     ? `Modello: ${model}\nMisure f.s.: ${meas}\nNote: ${notes}`
                 : accDesc;
    if (!body.trim()) { alert("Inserire una descrizione."); return; }
    const routing = emailConfig[type] || [];
    const req = {
      id: genId(), type, priority,
      userId: currentUser.id, userName: currentUser.name, userEmail: currentUser.email,
      status: "aperta", createdAt: nowISO(),
      orderNum: orderNum||null, description: body, fileName: fileName||null,
      response:null, respondedBy:null, respondedAt:null, closedAt:null,
      routing,
    };
    if (routing.length)
      simulateEmail(routing,
        `[MEDIT] ${REQUEST_TYPES.find(x=>x.value===type)?.label} — ${currentUser.name}`,
        `Priorità: ${priority.toUpperCase()}\n${body}\n\nID Richiesta: ${req.id}`
      );
    onSubmit(req);
    onClose();
  }

  return (
    <Modal title="Nuova Richiesta" subtitle="Compila il modulo e invia la tua richiesta" onClose={onClose} wide>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:8 }}>
        <Field label="Tipo Richiesta">
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {REQUEST_TYPES.map(t => (
              <button key={t.value} onClick={()=>setType(t.value)} style={{
                display:"flex", alignItems:"center", gap:10, padding:"10px 14px",
                borderRadius:8, cursor:"pointer", fontFamily:"'DM Sans', sans-serif",
                textAlign:"left", fontSize:13, fontWeight:500, transition:"all 0.15s",
                background: type===t.value ? C.accentSoft : C.surfaceAlt,
                border: type===t.value ? `1.5px solid ${C.accent}` : `1px solid ${C.border}`,
                color: type===t.value ? C.accent : C.textMid,
              }}>
                <span style={{ fontSize:18 }}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label="Priorità">
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {PRIORITIES.map(p => (
              <button key={p.value} onClick={()=>setPriority(p.value)} style={{
                display:"flex", alignItems:"center", gap:8, padding:"10px 14px",
                borderRadius:8, cursor:"pointer", fontFamily:"'DM Sans', sans-serif",
                textAlign:"left", fontSize:13, fontWeight:500, transition:"all 0.15s",
                background: priority===p.value ? p.color+"22" : C.surfaceAlt,
                border: priority===p.value ? `1.5px solid ${p.color}` : `1px solid ${C.border}`,
                color: priority===p.value ? (p.value==="media"?"#92400e":p.color) : C.textMid,
              }}>
                <span>{p.dot}</span><span>{p.label}</span>
              </button>
            ))}
          </div>
        </Field>
      </div>

      <div style={{ background:C.surfaceAlt, borderRadius:10, padding:20, marginTop:8 }}>
        {type==="modifica_distinta" && <>
          <Input label="Numero Ordine" value={orderNum} onChange={e=>setOrderNum(e.target.value)} placeholder="es. ORD-2025-001" />
          <Textarea label="Descrizione Richiesta" maxLen={300} value={desc} onChange={e=>setDesc(e.target.value.slice(0,300))} rows={4} hint="Descrivere la modifica da apportare alla distinta tecnica" />
          <Field label="Allegato Ordine Cliente">
            <div onClick={()=>fileRef.current?.click()} style={{
              border:`1.5px dashed ${C.borderDark}`, borderRadius:8, padding:"14px",
              textAlign:"center", cursor:"pointer", fontSize:13, color:C.textMid,
              background:C.surface
            }}>
              {fileName ? `📎 ${fileName}` : "📁 Clicca per allegare un file (PDF, immagine)"}
              <input ref={fileRef} type="file" style={{display:"none"}} onChange={e=>setFileName(e.target.files[0]?.name||"")} />
            </div>
          </Field>
        </>}

        {type==="fattibilita" && <>
          <Input label="Modello" value={model} onChange={e=>setModel(e.target.value)} placeholder="es. Tenda a rullo motorizzata XL" />
          <Input label="Misure fuori standard" value={meas} onChange={e=>setMeas(e.target.value)} placeholder="es. L=380cm · H=230cm" />
          <Textarea label="Informazioni aggiuntive per Ufficio Tecnico" value={notes} onChange={e=>setNotes(e.target.value)} rows={5}
            hint="Indicare tutte le caratteristiche utili: tipologia installazione, materiali, vincoli di cantiere, etc." />
        </>}

        {type==="inserimento_configuratore" && <>
          <Textarea label="Descrizione necessità tessuto / accessorio" maxLen={500} value={accDesc}
            onChange={e=>setAccDesc(e.target.value.slice(0,500))} rows={5}
            hint="Spiegare la necessità del nuovo elemento, il fornitore se noto, e l'applicazione prevista" />
          <Field label="Allegato (disegno tecnico / scheda tessuto)">
            <div onClick={()=>fileRef.current?.click()} style={{
              border:`1.5px dashed ${C.borderDark}`, borderRadius:8, padding:"14px",
              textAlign:"center", cursor:"pointer", fontSize:13, color:C.textMid,
              background:C.surface
            }}>
              {fileName ? `📎 ${fileName}` : "📁 Allega disegno, campione o scheda tecnica"}
              <input ref={fileRef} type="file" style={{display:"none"}} onChange={e=>setFileName(e.target.files[0]?.name||"")} />
            </div>
          </Field>
        </>}
      </div>

      <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
        <Btn variant="secondary" onClick={onClose}>Annulla</Btn>
        <Btn onClick={submit}>Invia Richiesta →</Btn>
      </div>
    </Modal>
  );
}

/* ─── DETTAGLIO RICHIESTA ───────────────────────────────────────────────────── */
function RequestDetail({ req, currentUser, onClose, onUpdate }) {
  const [resp, setResp] = useState(req.response||"");
  const [status, setStatus] = useState(req.status);
  const canAct = ["ut","ut_responsabile","admin","quality"].includes(currentUser.role);
  const isOwner = req.userId === currentUser.id;
  const isDone = req.status==="chiusa"||req.status==="rifiutata";

  function save() {
    const u = {
      ...req, status,
      response: resp||req.response,
      respondedBy: resp ? currentUser.name : req.respondedBy,
      respondedAt: resp&&!req.respondedAt ? nowISO() : req.respondedAt,
      closedAt: (status==="chiusa"||status==="rifiutata")&&!req.closedAt ? nowISO() : req.closedAt,
    };
    if (status==="chiusa"||status==="rifiutata")
      simulateEmail([req.userEmail],
        `[MEDIT] Richiesta ${STATUS_CFG[status].label}: ${REQUEST_TYPES.find(x=>x.value===req.type)?.label}`,
        `Buongiorno ${req.userName},\n\nLa tua richiesta è stata ${STATUS_CFG[status].label.toLowerCase()}.\n\nRisposta UT:\n${resp||"—"}\n\nID: ${req.id}`
      );
    onUpdate(u); onClose();
  }

  const type = REQUEST_TYPES.find(x=>x.value===req.type);
  const dh = diffH(req.createdAt, req.closedAt);

  return (
    <Modal title={`${type?.icon} ${type?.label}`}
      subtitle={`Richiesta #${req.id.slice(-6)} · ${req.userName}`}
      onClose={onClose} wide>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }}>
        {[
          ["Apertura", fmtDate(req.createdAt)],
          ["Chiusura", fmtDate(req.closedAt)],
          ["Tempo evasione", dh!==null ? `${dh}h` : "—"],
          ["Richiedente", req.userName],
          ["Evaso da", req.respondedBy||"—"],
          ["N° Ordine", req.orderNum||"—"],
        ].map(([k,v])=>(
          <div key={k} style={{ background:C.surfaceAlt, borderRadius:8, padding:"10px 14px" }}>
            <div style={{ fontSize:10, color:C.textLight, marginBottom:3, textTransform:"uppercase", letterSpacing:0.5 }}>{k}</div>
            <div style={{ fontSize:13, color:C.text, fontWeight:600 }}>{v}</div>
          </div>
        ))}
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
        <Badge status={req.status} />
        <PBadge value={req.priority} />
        {req.fileName && <span style={{ fontSize:11, color:C.success, background:C.successBg, padding:"2px 10px", borderRadius:20, border:`1px solid ${C.success}44` }}>📎 {req.fileName}</span>}
      </div>

      <div style={{ background:C.surfaceAlt, borderRadius:10, padding:16, marginBottom:16 }}>
        <div style={{ fontSize:10, color:C.textLight, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8 }}>Descrizione</div>
        <div style={{ fontSize:13, color:C.text, lineHeight:1.7, whiteSpace:"pre-wrap" }}>{req.description}</div>
      </div>

      {req.response && (
        <div style={{ background:C.successBg, borderRadius:10, padding:16, marginBottom:16, border:`1px solid ${C.success}44` }}>
          <div style={{ fontSize:10, color:C.success, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8, fontWeight:700 }}>Risposta Ufficio Tecnico</div>
          <div style={{ fontSize:13, color:C.text, lineHeight:1.7 }}>{req.response}</div>
        </div>
      )}

      {canAct && !isDone && (
        <div style={{ background:C.surfaceAlt, borderRadius:10, padding:16, marginTop:8 }}>
          <div style={{ fontSize:11, color:C.textMid, fontWeight:700, textTransform:"uppercase", letterSpacing:0.5, marginBottom:12 }}>Gestione Richiesta</div>
          <Select label="Aggiorna Stato" value={status} onChange={e=>setStatus(e.target.value)}
            options={Object.entries(STATUS_CFG).map(([v,c])=>({value:v,label:c.label}))} />
          <Textarea label="Risposta (max 300 caratteri)" maxLen={300} value={resp}
            onChange={e=>setResp(e.target.value.slice(0,300))} rows={3} />
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={onClose}>Chiudi</Btn>
            <Btn onClick={save}>Salva Risposta</Btn>
          </div>
        </div>
      )}

      {(isOwner || !canAct) && isDone && (
        <div style={{ textAlign:"center", padding:16, color:C.textLight, fontSize:13 }}>
          Richiesta {STATUS_CFG[status]?.label.toLowerCase()} — {fmtDate(req.closedAt)}
        </div>
      )}
    </Modal>
  );
}

/* ─── LISTA RICHIESTE ───────────────────────────────────────────────────────── */
function RequestList({ requests, setRequests, currentUser }) {
  const [detail, setDetail] = useState(null);
  const [fType, setFType] = useState("all");
  const [fStatus, setFStatus] = useState("all");
  const [fPrio, setFPrio] = useState("all");
  const [search, setSearch] = useState("");

  const isUT = ["ut","ut_responsabile","admin","quality"].includes(currentUser.role);

  const list = requests.filter(r => {
    if (!isUT && r.userId !== currentUser.id) return false;
    if (fType !== "all" && r.type !== fType) return false;
    if (fStatus !== "all" && r.status !== fStatus) return false;
    if (fPrio !== "all" && r.priority !== fPrio) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!r.description?.toLowerCase().includes(q) &&
          !r.userName?.toLowerCase().includes(q) &&
          !r.orderNum?.toLowerCase().includes(q)) return false;
    }
    return true;
  }).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));

  function upd(u) { setRequests(prev=>prev.map(r=>r.id===u.id?u:r)); }

  return (
    <div>
      {/* Filters */}
      <div style={{ display:"flex", gap:10, marginBottom:20, flexWrap:"wrap" }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Cerca richieste..."
          style={{ ...inputStyle, flex:1, minWidth:200 }} />
        {[
          { val:fType, set:setFType, opts:[{value:"all",label:"Tutti i tipi"},...REQUEST_TYPES.map(t=>({value:t.value,label:t.label}))] },
          { val:fStatus, set:setFStatus, opts:[{value:"all",label:"Tutti gli stati"},...Object.entries(STATUS_CFG).map(([v,c])=>({value:v,label:c.label}))] },
          { val:fPrio, set:setFPrio, opts:[{value:"all",label:"Tutte le priorità"},...PRIORITIES.map(p=>({value:p.value,label:p.dot+" "+p.label}))] },
        ].map((f,i)=>(
          <select key={i} value={f.val} onChange={e=>f.set(e.target.value)}
            style={{ ...inputStyle, width:"auto", cursor:"pointer" }}>
            {f.opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
      </div>

      {list.length === 0 ? (
        <div style={{ textAlign:"center", padding:72, color:C.textLight }}>
          <div style={{ fontSize:48, marginBottom:12 }}>📭</div>
          <div style={{ fontSize:14 }}>Nessuna richiesta trovata</div>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {list.map(r => {
            const t = REQUEST_TYPES.find(x=>x.value===r.type);
            const p = PRIORITIES.find(x=>x.value===r.priority);
            return (
              <div key={r.id} onClick={()=>setDetail(r)} style={{
                ...css.card, padding:"14px 18px", cursor:"pointer",
                borderLeft:`4px solid ${p?.color||C.accent}`,
                transition:"box-shadow 0.15s, transform 0.1s",
              }}
              onMouseOver={e=>{e.currentTarget.style.boxShadow="0 4px 16px rgba(28,25,23,0.10)"; e.currentTarget.style.transform="translateY(-1px)";}}
              onMouseOut={e=>{e.currentTarget.style.boxShadow=css.card.boxShadow; e.currentTarget.style.transform="none";}}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:18 }}>{t?.icon}</span>
                    <div>
                      <span style={{ fontSize:14, fontWeight:600, color:C.text }}>{t?.label}</span>
                      {r.orderNum && <span style={{ marginLeft:8, fontSize:12, color:C.accent, fontWeight:600 }}>#{r.orderNum}</span>}
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    <PBadge value={r.priority} />
                    <Badge status={r.status} />
                  </div>
                </div>
                <div style={{ marginTop:8, fontSize:12, color:C.textMid, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:"85%" }}>
                  {r.description}
                </div>
                <div style={{ marginTop:8, display:"flex", gap:16, fontSize:11, color:C.textLight }}>
                  <span>👤 {r.userName}</span>
                  <span>🕐 {fmtDate(r.createdAt)}</span>
                  {r.closedAt && <span>✅ {fmtDate(r.closedAt)}</span>}
                  {r.respondedBy && <span>⚙️ {r.respondedBy}</span>}
                  {r.fileName && <span>📎 {r.fileName}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {detail && <RequestDetail req={detail} currentUser={currentUser} onClose={()=>setDetail(null)} onUpdate={u=>{upd(u);setDetail(u);}} />}
    </div>
  );
}

/* ─── GESTIONE UTENTI ───────────────────────────────────────────────────────── */
function UserManagement({ users, setUsers }) {
  const [form, setForm] = useState(null); // null | "new"
  const [nu, setNu] = useState({ name:"", email:"", role:"customer_care", password:"" });
  const [err, setErr] = useState("");

  function add() {
    if (!nu.name||!nu.email||!nu.password) { setErr("Compilare tutti i campi."); return; }
    if (users.find(u=>u.email.toLowerCase()===nu.email.toLowerCase())) { setErr("Email già presente."); return; }
    const active = users.filter(u=>u.active&&u.role!=="admin");
    if (active.length>=10) { setErr("Limite 10 utenti attivi raggiunto."); return; }
    setUsers([...users, { ...nu, id:genId(), active:true }]);
    setNu({ name:"", email:"", role:"customer_care", password:"" });
    setErr(""); setForm(null);
  }

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
        <div>
          <h2 style={{ margin:0, fontSize:20, color:C.text, fontFamily:"'DM Serif Display', serif" }}>Gestione Utenti</h2>
          <p style={{ margin:"4px 0 0", fontSize:13, color:C.textMid }}>
            {users.filter(u=>u.active&&u.role!=="admin").length}/10 utenti attivi
          </p>
        </div>
        <Btn onClick={()=>setForm("new")}>+ Nuovo Utente</Btn>
      </div>

      {form==="new" && (
        <div style={{ ...css.card, padding:24, marginBottom:20, background:C.accentSoft, border:`1px solid ${C.accent}44` }}>
          <h3 style={{ margin:"0 0 16px", fontSize:15, color:C.accent }}>Aggiungi Utente</h3>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <Input label="Nome Cognome" value={nu.name} onChange={e=>setNu({...nu,name:e.target.value})} placeholder="es. Mario Rossi" />
            <Input label="Email aziendale" type="email" value={nu.email} onChange={e=>setNu({...nu,email:e.target.value})} placeholder="mario.rossi@medit.it" />
            <Select label="Ruolo" value={nu.role} onChange={e=>setNu({...nu,role:e.target.value})}
              options={Object.entries(ROLE_LABELS).filter(([k])=>k!=="admin").map(([v,l])=>({value:v,label:l}))} />
            <Input label="Password iniziale" type="text" value={nu.password} onChange={e=>setNu({...nu,password:e.target.value})} />
          </div>
          {err && <div style={{ fontSize:12, color:C.danger, marginBottom:10 }}>{err}</div>}
          <div style={{ display:"flex", gap:10 }}>
            <Btn onClick={add}>Aggiungi Utente</Btn>
            <Btn variant="secondary" onClick={()=>{setForm(null);setErr("");}}>Annulla</Btn>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {users.length===0 && (
          <div style={{ textAlign:"center", padding:60, color:C.textLight }}>
            <div style={{ fontSize:40, marginBottom:10 }}>👥</div>
            <div>Nessun utente ancora. Clicca "+ Nuovo Utente" per iniziare.</div>
          </div>
        )}
        {users.map(u=>(
          <div key={u.id} style={{
            ...css.card, padding:"14px 20px",
            display:"flex", alignItems:"center", justifyContent:"space-between",
            opacity: u.active ? 1 : 0.45,
          }}>
            <div style={{ display:"flex", alignItems:"center", gap:14 }}>
              <div style={{
                width:40, height:40, borderRadius:"50%",
                background: u.role==="admin" ? C.navy : u.role==="ut_responsabile" ? C.accent : u.role==="ut" ? "#7C3AED" : C.accentMid,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:16, fontWeight:700, color:"#fff"
              }}>{u.name[0]?.toUpperCase()}</div>
              <div>
                <div style={{ fontSize:14, fontWeight:600, color:C.text }}>{u.name}</div>
                <div style={{ fontSize:12, color:C.textLight }}>{u.email}</div>
              </div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <span style={{
                fontSize:11, padding:"3px 12px", borderRadius:20, fontWeight:600,
                background: u.role==="admin"?C.navy:u.role.includes("ut")?C.purpleBg:C.accentSoft,
                color: u.role==="admin"?"#fff":u.role.includes("ut")?C.purple:C.accent,
              }}>{ROLE_LABELS[u.role]||u.role}</span>
              {u.role!=="admin" && (
                <Btn variant={u.active?"danger":"success"} size="sm"
                  onClick={()=>setUsers(users.map(x=>x.id===u.id?{...x,active:!x.active}:x))}>
                  {u.active ? "Disattiva" : "Riattiva"}
                </Btn>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── CONFIG EMAIL ──────────────────────────────────────────────────────────── */
function EmailConfig({ config, setConfig }) {
  const [local, setLocal] = useState({...config});
  const [saved, setSaved] = useState(false);

  function save() { setConfig(local); setSaved(true); setTimeout(()=>setSaved(false),2500); }

  return (
    <div>
      <h2 style={{ margin:"0 0 6px", fontSize:20, color:C.text, fontFamily:"'DM Serif Display', serif" }}>Configurazione Email Routing</h2>
      <p style={{ margin:"0 0 28px", fontSize:13, color:C.textMid }}>
        Definisci gli indirizzi di destinazione per ogni tipologia di richiesta. Separa più indirizzi con una virgola.
      </p>
      {REQUEST_TYPES.map(t=>(
        <div key={t.value} style={{ ...css.card, padding:20, marginBottom:16 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
            <span style={{ fontSize:22 }}>{t.icon}</span>
            <span style={{ fontSize:15, fontWeight:600, color:C.text }}>{t.label}</span>
          </div>
          <textarea
            value={(local[t.value]||[]).join(", ")}
            onChange={e=>setLocal({...local,[t.value]:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)})}
            rows={2}
            placeholder="email1@medit.it, email2@medit.it"
            style={{ ...inputStyle, resize:"none", fontFamily:"monospace", fontSize:12 }}
          />
          {(local[t.value]||[]).length>0 && (
            <div style={{ fontSize:11, color:C.textMid, marginTop:6 }}>
              {(local[t.value]||[]).length} destinatario/i configurato/i
            </div>
          )}
        </div>
      ))}
      <Btn onClick={save} variant={saved?"success":"primary"}>{saved ? "✓ Configurazione salvata!" : "Salva Configurazione"}</Btn>
    </div>
  );
}

/* ─── REPORT MENSILE ────────────────────────────────────────────────────────── */
function Report({ requests, users, currentUser }) {
  if (currentUser.role!=="admin") return (
    <div style={{ textAlign:"center", padding:60, color:C.danger }}>
      <div style={{ fontSize:48, marginBottom:12 }}>⛔</div>
      <div>Accesso riservato all'Amministratore.</div>
    </div>
  );

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year,  setYear]  = useState(today.getFullYear());
  const months = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];

  const fil = requests.filter(r => {
    const d = new Date(r.createdAt);
    return d.getMonth()===month && d.getFullYear()===year;
  });

  const avgH = (() => {
    const closed = fil.filter(r=>r.closedAt);
    if (!closed.length) return null;
    return (closed.reduce((a,r)=>a+diffH(r.createdAt,r.closedAt),0)/closed.length).toFixed(1);
  })();

  const kpis = [
    { label:"Richieste totali",  value:fil.length,                                  icon:"📋", color:C.navy },
    { label:"Chiuse",            value:fil.filter(r=>r.status==="chiusa").length,    icon:"✅", color:C.success },
    { label:"Aperte / in corso", value:fil.filter(r=>["aperta","in_lavorazione","attesa_ut"].includes(r.status)).length, icon:"🔓", color:C.warn },
    { label:"Tempo medio ev.",   value:avgH ? avgH+"h" : "—",                       icon:"⏱️", color:C.accent },
  ];

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:28, flexWrap:"wrap", gap:12 }}>
        <h2 style={{ margin:0, fontSize:20, color:C.text, fontFamily:"'DM Serif Display', serif" }}>📊 Report Mensile</h2>
        <div style={{ display:"flex", gap:10 }}>
          {[
            { val:month, set:setMonth, opts:months.map((m,i)=>({value:i,label:m})) },
            { val:year,  set:setYear,  opts:[2024,2025,2026].map(y=>({value:y,label:y})) },
          ].map((s,i)=>(
            <select key={i} value={s.val} onChange={e=>s.set(+e.target.value)}
              style={{ ...inputStyle, width:"auto", cursor:"pointer" }}>
              {s.opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:24 }}>
        {kpis.map(k=>(
          <div key={k.label} style={{ ...css.card, padding:20, textAlign:"center" }}>
            <div style={{ fontSize:28, marginBottom:8 }}>{k.icon}</div>
            <div style={{ fontSize:28, fontWeight:700, color:k.color, fontFamily:"'DM Serif Display', serif" }}>{k.value}</div>
            <div style={{ fontSize:11, color:C.textMid, marginTop:6 }}>{k.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        <div style={{ ...css.card, padding:20 }}>
          <h3 style={{ margin:"0 0 16px", fontSize:14, color:C.textMid, textTransform:"uppercase", letterSpacing:0.5 }}>Richieste per Tipo</h3>
          {REQUEST_TYPES.map(t=>{
            const cnt = fil.filter(r=>r.type===t.value).length;
            const pct = fil.length ? Math.round(cnt/fil.length*100) : 0;
            return (
              <div key={t.value} style={{ marginBottom:14 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <span style={{ fontSize:13, color:C.text }}>{t.icon} {t.label}</span>
                  <span style={{ fontSize:13, fontWeight:700, color:C.accent }}>{cnt}</span>
                </div>
                <div style={{ height:5, background:C.surfaceAlt, borderRadius:99 }}>
                  <div style={{ height:5, background:C.accent, borderRadius:99, width:`${pct}%`, transition:"width 0.4s" }} />
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ ...css.card, padding:20 }}>
          <h3 style={{ margin:"0 0 16px", fontSize:14, color:C.textMid, textTransform:"uppercase", letterSpacing:0.5 }}>Per Priorità</h3>
          {PRIORITIES.map(p=>(
            <div key={p.value} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <PBadge value={p.value} />
              <span style={{ fontSize:16, fontWeight:700, color:C.text }}>{fil.filter(r=>r.priority===p.value).length}</span>
            </div>
          ))}
        </div>
        <div style={{ ...css.card, padding:20 }}>
          <h3 style={{ margin:"0 0 16px", fontSize:14, color:C.textMid, textTransform:"uppercase", letterSpacing:0.5 }}>Top Richiedenti</h3>
          {users.filter(u=>u.role==="customer_care")
            .map(u=>({ ...u, cnt: fil.filter(r=>r.userId===u.id).length }))
            .filter(u=>u.cnt>0)
            .sort((a,b)=>b.cnt-a.cnt)
            .slice(0,5)
            .map((u,i)=>(
              <div key={u.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
                <span style={{ fontSize:13, color:C.text }}>{i+1}. {u.name}</span>
                <span style={{ fontSize:14, fontWeight:700, color:C.accent }}>{u.cnt}</span>
              </div>
            ))}
          {users.filter(u=>u.role==="customer_care"&&fil.find(r=>r.userId===u.id)).length===0 && (
            <div style={{ color:C.textLight, fontSize:13 }}>Nessun dato per questo periodo.</div>
          )}
        </div>
        <div style={{ ...css.card, padding:20 }}>
          <h3 style={{ margin:"0 0 16px", fontSize:14, color:C.textMid, textTransform:"uppercase", letterSpacing:0.5 }}>Ultime Richieste</h3>
          {fil.slice(-6).reverse().map(r=>(
            <div key={r.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
              <span style={{ fontSize:12, color:C.textMid, flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", marginRight:8 }}>
                {REQUEST_TYPES.find(x=>x.value===r.type)?.icon} {REQUEST_TYPES.find(x=>x.value===r.type)?.label}
              </span>
              <Badge status={r.status} />
            </div>
          ))}
          {fil.length===0 && <div style={{ color:C.textLight, fontSize:13 }}>Nessuna richiesta nel periodo.</div>}
        </div>
      </div>
    </div>
  );
}

/* ─── APP ────────────────────────────────────────────────────────────────────── */
export default function App() {
  const [users,       setUsers]       = useLS("medit_users",    []);
  const [requests,    setRequests]    = useLS("medit_requests", []);
  const [emailConfig, setEmailConfig] = useLS("medit_email",    DEFAULT_EMAIL_CONFIG);
  const [currentUser, setCurrentUser] = useState(null);
  const [section,     setSection]     = useState("requests");
  const [showNew,     setShowNew]     = useState(false);

  const isAdmin  = currentUser?.role === "admin";
  const isUT     = ["ut","ut_responsabile","admin","quality"].includes(currentUser?.role);
  const isCC     = currentUser?.role === "customer_care";
  const myReqs   = requests.filter(r=>r.userId===currentUser?.id);
  const openReqs = requests.filter(r=>["aperta","in_lavorazione","attesa_ut"].includes(r.status));

  if (!currentUser)
    return <LoginPage onLogin={setCurrentUser} users={users} />;

  const navItems = [
    { id:"requests", label:"Richieste",     icon:"📋", show:true },
    { id:"users",    label:"Utenti",         icon:"👥", show:isAdmin },
    { id:"email",    label:"Email Config",   icon:"📧", show:isAdmin },
    { id:"report",   label:"Report",         icon:"📊", show:isAdmin },
  ].filter(x=>x.show);

  return (
    <div style={{ minHeight:"100vh", background:C.bg, fontFamily:"'DM Sans', sans-serif", color:C.text }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Serif+Display&display=swap" rel="stylesheet" />

      {/* Top accent bar */}
      <div style={{ position:"fixed", top:0, left:0, right:0, height:3, zIndex:999,
        background:`linear-gradient(90deg, ${C.accent}, ${C.accentMid}, #FBBF24)` }} />

      {/* SIDEBAR */}
      <div style={{
        position:"fixed", left:0, top:0, bottom:0, width:250,
        background:C.navy, display:"flex", flexDirection:"column",
        padding:"24px 0", overflowY:"auto"
      }}>
        {/* Logo */}
        <div style={{ padding:"0 24px", marginBottom:36 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
            <div style={{ width:36, height:36, borderRadius:8, background:C.accent,
              display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>☀️</div>
            <div>
              <div style={{ fontSize:16, fontWeight:700, color:"#fff", letterSpacing:1, fontFamily:"'DM Serif Display', serif" }}>MEDIT</div>
              <div style={{ fontSize:9, color:C.navyLight, letterSpacing:2, textTransform:"uppercase" }}>Portale Richieste</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <div style={{ flex:1, padding:"0 12px" }}>
          {navItems.map(item=>(
            <button key={item.id} onClick={()=>setSection(item.id)} style={{
              display:"flex", alignItems:"center", gap:10, width:"100%",
              padding:"10px 14px", borderRadius:8, marginBottom:2,
              background: section===item.id ? C.accent+"22" : "none",
              border: section===item.id ? `1px solid ${C.accent}44` : "1px solid transparent",
              color: section===item.id ? "#FDA574" : C.navyLight,
              fontSize:13, fontWeight:600, cursor:"pointer", textAlign:"left",
              fontFamily:"'DM Sans', sans-serif",
            }}>
              <span>{item.icon}</span><span>{item.label}</span>
            </button>
          ))}

          {(isCC||isAdmin) && (
            <button onClick={()=>setShowNew(true)} style={{
              display:"flex", alignItems:"center", gap:10, width:"100%",
              padding:"10px 14px", borderRadius:8, marginTop:8,
              background: C.accent, border:"none",
              color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer",
              fontFamily:"'DM Sans', sans-serif",
            }}>
              <span>✍️</span><span>Nuova Richiesta</span>
            </button>
          )}
        </div>

        {/* Stats */}
        {!isUT && (
          <div style={{ margin:"0 12px 12px", background:C.navyMid, borderRadius:10, padding:"12px 14px" }}>
            <div style={{ fontSize:10, color:C.navyLight, textTransform:"uppercase", letterSpacing:0.5, marginBottom:10 }}>Le mie richieste</div>
            <div style={{ display:"flex", justifyContent:"space-between" }}>
              {[["Totali",myReqs.length,"#FDA574"],["Aperte",myReqs.filter(r=>r.status==="aperta").length,"#FCD34D"],["Chiuse",myReqs.filter(r=>r.status==="chiusa").length,"#6EE7B7"]].map(([l,v,c])=>(
                <div key={l} style={{ textAlign:"center" }}>
                  <div style={{ fontSize:20, fontWeight:700, color:c, fontFamily:"'DM Serif Display', serif" }}>{v}</div>
                  <div style={{ fontSize:10, color:C.navyLight }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {isUT && isAdmin && (
          <div style={{ margin:"0 12px 12px", background:C.navyMid, borderRadius:10, padding:"12px 14px" }}>
            <div style={{ fontSize:10, color:C.navyLight, textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Sistema</div>
            <div style={{ fontSize:11, color:C.navyLight }}>{requests.length} richieste totali</div>
            <div style={{ fontSize:11, color:"#FCD34D", marginTop:4 }}>{openReqs.length} aperte/in lavorazione</div>
          </div>
        )}

        {/* User info */}
        <div style={{ margin:"0 12px", background:C.navyMid, borderRadius:10, padding:"12px 14px" }}>
          <div style={{ fontSize:13, color:"#fff", fontWeight:600 }}>{currentUser.name}</div>
          <div style={{ fontSize:11, color:C.navyLight, marginTop:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{currentUser.email}</div>
          <div style={{ fontSize:11, color:"#FDA574", marginTop:4 }}>{ROLE_LABELS[currentUser.role]||currentUser.role}</div>
          <button onClick={()=>setCurrentUser(null)} style={{
            marginTop:10, background:"none", border:"none", color:C.textLight,
            fontSize:11, cursor:"pointer", padding:0, fontFamily:"'DM Sans', sans-serif"
          }}>Esci →</button>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ marginLeft:250, padding:"36px 40px", minHeight:"100vh" }}>
        {/* Header */}
        <div style={{ marginBottom:28 }}>
          <h1 style={{ margin:"0 0 6px", fontSize:24, fontFamily:"'DM Serif Display', serif", color:C.text }}>
            {section==="requests" ? (isUT ? "Tutte le Richieste" : "Le mie Richieste")
              : section==="users" ? "Gestione Utenti"
              : section==="email" ? "Configurazione Email"
              : "Report Mensile"}
          </h1>
          <p style={{ margin:0, fontSize:13, color:C.textMid }}>
            {section==="requests" && (isUT
              ? `${requests.length} richieste nel sistema · ${openReqs.length} in lavorazione`
              : `${myReqs.length} richieste inserite · ${myReqs.filter(r=>r.status==="aperta").length} aperte`)}
            {section==="users" && "Aggiungi, gestisci e disattiva gli utenti del portale"}
            {section==="email" && "Configura i destinatari degli alert email per tipologia"}
            {section==="report" && "Statistiche mensili sulle richieste — solo Amministratore"}
          </p>
        </div>

        {section==="requests" && <RequestList requests={requests} setRequests={setRequests} currentUser={currentUser} />}
        {section==="users"    && isAdmin && <UserManagement users={users} setUsers={setUsers} />}
        {section==="email"    && isAdmin && <EmailConfig config={emailConfig} setConfig={setEmailConfig} />}
        {section==="report"   && <Report requests={requests} users={users} currentUser={currentUser} />}
      </div>

      {showNew && (
        <NewRequestModal
          currentUser={currentUser}
          emailConfig={emailConfig}
          onClose={()=>setShowNew(false)}
          onSubmit={req=>setRequests(prev=>[...prev,req])}
        />
      )}
    </div>
  );
}
