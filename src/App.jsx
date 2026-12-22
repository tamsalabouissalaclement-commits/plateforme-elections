import { useState, useEffect } from 'react';

const API = "http://localhost/api_elections";

export default function App() {
  const [admin, setAdmin] = useState(() => JSON.parse(localStorage.getItem("admin") || "null"));
  const [page, setPage] = useState("dashboard");
  const [electeurs, setElecteurs] = useState([]);
  const [bureaux, setBureaux] = useState([]);
  const [candidats, setCandidats] = useState([]);
  const [elections, setElections] = useState([]);
  const [votes, setVotes] = useState([]);
  const [admins, setAdmins] = useState([]);

  const isSuperAdmin = admin && (admin.role === "super_admin" || admin.email === "admin@tchad.td");
  const isChef = admin && admin.role === "chef_bureau";
  const electeursVisibles = isChef ? electeurs.filter(e => e.bureau_id == admin.bureau_id) : electeurs;
  const bureauxVisibles = isChef ? bureaux.filter(b => b.id == admin.bureau_id) : bureaux;

  const [form, setForm] = useState({ nom: "", prenom: "", dateNaissance: "", lieuNaissance: "", acteNaissance: "", telephone: "", bureau_id: "" });
  const [bureauForm, setBureauForm] = useState({ nom: "", region: "Sila", departement: "", chef_bureau: "", adresse: "" });
  const [candForm, setCandForm] = useState({ nom: "", prenom: "", parti: "", programme: "" });
  const [elecForm, setElecForm] = useState({ titre: "", type: "Législative", date_election: "" });
  const [adminForm, setAdminForm] = useState({ nom: "", email: "", motdepasse: "", bureau_id: "", question: "Quel est le nom de ta ville ?", reponse: "" });

  const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [showForgot, setShowForgot] = useState(false);
  const [question, setQuestion] = useState(""); const [reponse, setReponse] = useState(""); const [newPass, setNewPass] = useState("");
  const [acteVote, setActeVote] = useState(""); const [candidatVote, setCandidatVote] = useState(""); const [msgVote, setMsgVote] = useState("");

  // ===== NOUVEAU : CREER SON COMPTE SOI-MEME =====
  const [showRegister, setShowRegister] = useState(false);
  const [reg, setReg] = useState({ nom: "", email: "", motdepasse: "", bureau_id: "", question: "Quel est le nom de ta ville ?", reponse: "" });

  const registerAdmin = async () => {
    if (!reg.nom || !reg.email || !reg.motdepasse) return alert("Remplis Nom, Email et Mot de passe");
    if (!reg.reponse) return alert("Mets une Réponse secrète !");
    try {
      const r = await fetch(`${API}/auth.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "register", ...reg }) }).then(r => r.json());
      if (r.ok) { alert("Compte créé ! Connecte-toi maintenant"); setShowRegister(false); setReg({ nom: "", email: "", motdepasse: "", bureau_id: "", question: "Quel est le nom de ta ville ?", reponse: "" }); }
      else alert(r.msg || "Erreur");
    } catch { alert("Erreur connexion API - Vérifie que Apache est lancé"); }
  };
  // ===== FIN NOUVEAU =====

  const loadAll = async () => {
    const e = await fetch(`${API}/electeurs.php`).then(r => r.json()).catch(() => []);
    const b = await fetch(`${API}/bureaux.php`).then(r => r.json()).catch(() => []);
    const c = await fetch(`${API}/candidats.php`).then(r => r.json()).catch(() => []);
    const el = await fetch(`${API}/elections.php`).then(r => r.json()).catch(() => []);
    const v = await fetch(`${API}/votes.php`).then(r => r.json()).catch(() => []);
    const a = await fetch(`${API}/admins.php`).then(r => r.json()).catch(() => []);
    setElecteurs(e); setBureaux(b); setCandidats(c); setElections(el); setVotes(v); setAdmins(a);
  };
  useEffect(() => { loadAll(); }, []);

  const login = async () => {
    const r = await fetch(`${API}/auth.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "login", email, motdepasse: pass }) }).then(r => r.json());
    if (r.ok) { localStorage.setItem("admin", JSON.stringify(r.admin)); setAdmin(r.admin); }
    else alert(r.msg);
  };
  const askForgot = async () => {
    const r = await fetch(`${API}/auth.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "forgot", email }) }).then(r => r.json());
    if (r.ok) setQuestion(r.question); else alert(r.msg);
  };
  const doReset = async () => {
    const r = await fetch(`${API}/auth.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset", email, reponse, newpass: newPass }) }).then(r => r.json());
    if (r.ok) { alert("Mot de passe changé !"); setShowForgot(false); setQuestion(""); } else alert(r.msg);
  };

  const addElecteur = async () => {
    if (!form.nom || !form.acteNaissance) return alert("Nom et N° Acte obligatoires");
    const dataToSend = isChef ? { ...form, bureau_id: admin.bureau_id } : form;
    await fetch(`${API}/electeurs.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...dataToSend, empreinte: "EMPREINTE_" + dataToSend.acteNaissance }) });
    setForm({ nom: "", prenom: "", dateNaissance: "", lieuNaissance: "", acteNaissance: "", telephone: "", bureau_id: "" }); loadAll(); alert("Électeur ajouté");
  };

  const supprimerElecteur = async (e) => {
    if (isChef && e.bureau_id != admin.bureau_id) return alert("Tu ne peux supprimer que les électeurs de TON bureau !");
    if (!confirm(`Supprimer ${e.prenom} ${e.nom} ? ${e.a_vote == 1 ? "ATTENTION : Il a déjà voté, son vote sera aussi supprimé !" : ""}`)) return;
    await fetch(`${API}/electeurs.php?id=${e.id}`, { method: "DELETE" });
    loadAll();
  };

  const supprimerCandidat = async (id) => {
    if (!isSuperAdmin) return alert("Seul le Super Admin peut supprimer un candidat !");
    if (!confirm("Supprimer ce candidat ?")) return;
    await fetch(`${API}/candidats.php?id=${id}`, { method: "DELETE" }); loadAll();
  };

  const supprimerBureau = async (id) => {
    if (!isSuperAdmin) return alert("Seul le Super Admin peut supprimer un bureau !");
    if (!confirm("Supprimer ce bureau ?")) return;
    await fetch(`${API}/bureaux.php?id=${id}`, { method: "DELETE" }); loadAll();
  };

  const creerChef = async () => {
    if (!adminForm.nom || !adminForm.email || !adminForm.motdepasse || !adminForm.bureau_id) return alert("Tous les champs sont obligatoires - Vérifie surtout le BUREAU. Si la liste des bureaux est vide, crée d'abord un bureau dans Bureaux !");
    if (!adminForm.reponse) return alert("Mets aussi une Réponse secrète !");
    try {
      const r = await fetch(`${API}/admins.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...adminForm, role: "chef_bureau" }) }).then(r => r.json());
      if (r.ok) { alert("Chef de bureau créé !"); setAdminForm({ nom: "", email: "", motdepasse: "", bureau_id: "", question: "Quel est le nom de ta ville ?", reponse: "" }); loadAll(); }
      else alert("Erreur serveur : " + (r.msg || "Vérifie admins.php"));
    } catch (err) { alert("Erreur connexion API - Vérifie que Apache est lancé et que /api_elections existe"); }
  };

  const supprimerAdmin = async (id, emailAdmin) => {
    if (emailAdmin === "admin@tchad.td") return alert("On ne peut pas supprimer le Super Admin !");
    if (!confirm("Supprimer ce chef de bureau ?")) return;
    await fetch(`${API}/admins.php?id=${id}`, { method: "DELETE" }); loadAll();
  };

  const voter = async () => {
    const r = await fetch(`${API}/votes.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acteNaissance: acteVote, candidat_id: candidatVote }) }).then(r => r.json());
    setMsgVote(r.ok ? "✅ Vote enregistré, merci !" : "❌ " + r.msg); loadAll();
  };

  if (page === "voter-public") return (
    <div style={{ maxWidth: 500, margin: "40px auto", padding: 20, background: "white", borderRadius: 12 }}>
      <h2>🗳️ Voter - Législatives Tchad</h2>
      <p>Entrez votre N° Acte de naissance</p>
      <input placeholder="N° Acte ex: 12345" value={acteVote} onChange={e => setActeVote(e.target.value)} style={inp} />
      <p>Choisissez votre candidat :</p>
      {candidats.map(c => (
        <label key={c.id} style={{ display: "block", padding: 10, border: candidatVote == c.id ? "2px solid green" : "1px solid #ddd", marginBottom: 8, borderRadius: 8, cursor: "pointer" }}>
          <input type="radio" name="cand" checked={candidatVote == c.id} onChange={() => setCandidatVote(c.id)} /> <b>{c.prenom} {c.nom}</b> - {c.parti} <br /><small>{c.programme}</small>
        </label>
      ))}
      <button onClick={voter} style={btn}>CONFIRMER MON VOTE</button>
      <p>{msgVote}</p>
      <button onClick={() => setPage("dashboard")} style={{ marginTop: 10 }}>← Retour Admin</button>
    </div>
  );

  if (!admin) return (
    <div style={{ maxWidth: 400, margin: "80px auto", padding: 30, background: "white", borderRadius: 12, textAlign: "center" }}>
      <h1>🇹🇩 Élections Tchad</h1>
      <p>Plateforme Législative - Sila</p>
      {!showForgot && !showRegister ? <>
        <input placeholder="Email admin" value={email} onChange={e => setEmail(e.target.value)} style={inp} />
        <input placeholder="Mot de passe" type="password" value={pass} onChange={e => setPass(e.target.value)} style={inp} />
        <button onClick={login} style={btn}>SE CONNECTER</button>
        <p onClick={() => setShowForgot(true)} style={{ color: "blue", cursor: "pointer", marginTop: 12 }}>Mot de passe oublié ?</p>
        <p onClick={() => setShowRegister(true)} style={{ color: "green", cursor: "pointer", fontWeight: "bold", marginTop: 6 }}>Pas de compte ? Créer mon compte Admin</p>
        <p style={{ fontSize: 12, color: "#666" }}>Test : admin@tchad.td / admin123</p>
      </> : null}

      {/* ===== NOUVEAU : FORMULAIRE CREER COMPTE ===== */}
      {showRegister && !showForgot ? <>
        <h3>🆕 Créer mon compte Admin</h3>
        <input placeholder="Nom complet" value={reg.nom} onChange={e => setReg({ ...reg, nom: e.target.value })} style={inp} />
        <input placeholder="Email" value={reg.email} onChange={e => setReg({ ...reg, email: e.target.value })} style={inp} />
        <input placeholder="Mot de passe" type="password" value={reg.motdepasse} onChange={e => setReg({ ...reg, motdepasse: e.target.value })} style={inp} />
        <select value={reg.bureau_id} onChange={e => setReg({ ...reg, bureau_id: e.target.value })} style={inp}>
          <option value="">Choisis ton Bureau</option>
          {bureaux.map(b => <option key={b.id} value={b.id}>{b.nom}</option>)}
        </select>
        <input placeholder="Réponse secrète - ex: Goz Beïda" value={reg.reponse} onChange={e => setReg({ ...reg, reponse: e.target.value })} style={inp} />
        <button onClick={registerAdmin} style={{ ...btn, background: "green" }}>CRÉER MON COMPTE</button>
        <p onClick={() => setShowRegister(false)} style={{ color: "blue", cursor: "pointer" }}>← Déjà un compte ? Se connecter</p>
      </> : null}
      {/* ===== FIN NOUVEAU ===== */}

      {showForgot ? <>
        <input placeholder="Ton email" value={email} onChange={e => setEmail(e.target.value)} style={inp} />
        <button onClick={askForgot} style={btn}>VOIR MA QUESTION</button>
        {question && <>
          <p><b>Question :</b> {question}</p>
          <input placeholder="Ta réponse secrète" value={reponse} onChange={e => setReponse(e.target.value)} style={inp} />
          <input placeholder="Nouveau mot de passe" value={newPass} onChange={e => setNewPass(e.target.value)} style={inp} />
          <button onClick={doReset} style={btn}>CHANGER MOT DE PASSE</button>
        </>}
        <p onClick={() => setShowForgot(false)} style={{ color: "blue", cursor: "pointer" }}>← Retour connexion</p>
      </> : null}
      <hr />
      <button onClick={() => setPage("voter-public")} style={{ ...btn, background: "green" }}>🗳️ JE SUIS ÉLECTEUR, JE VEUX VOTER</button>
    </div>
  );

  const menu = isSuperAdmin
    ? ["dashboard", "electeurs", "bureaux", "candidats", "elections", "resultats", "admins"]
    : ["dashboard", "electeurs", "resultats"];

  return (
    <div style={{ display: "flex", minHeight: "100vh", width: "100vw", background: "#f1f5f9", margin: 0 }}>
      <div style={{ width: 250, minWidth: 250, background: "#0f172a", color: "white", padding: 20, minHeight: "100vh" }}>
        <h3>🇹🇩 ÉLECTIONS</h3>
        <p style={{ fontSize: 12 }}>Bonjour {admin.nom}</p>
        <p style={{ fontSize: 11, background: isSuperAdmin ? "gold" : "#2563eb", color: isSuperAdmin ? "black" : "white", padding: "4px 8px", borderRadius: 6, textAlign: "center", fontWeight: "bold" }}>
          {isSuperAdmin ? "👑 SUPER ADMIN" : "🏛️ CHEF DE BUREAU"}
        </p>
        {!isSuperAdmin && <p style={{ fontSize: 11 }}>Bureau : {bureaux.find(b => b.id == admin.bureau_id)?.nom || admin.bureau_id}</p>}
        {menu.map(p => (
          <div key={p} onClick={() => { console.log("Clic menu:", p); setPage(p); }} style={{ padding: 12, cursor: "pointer", background: page === p ? "#2563eb" : "transparent", borderRadius: 8, marginBottom: 5, textTransform: "capitalize", fontWeight: page === p ? "bold" : "normal" }}>{p === "dashboard" ? "🏠 Tableau de bord" : p === "admins" ? "👥 Administrateurs" : p}</div>
        ))}
        <button onClick={() => setPage("voter-public")} style={{ ...btn, background: "green", marginTop: 20 }}>🗳️ Page Voter</button>
        <button onClick={() => { localStorage.removeItem("admin"); setAdmin(null); }} style={{ ...btn, background: "red", marginTop: 10 }}>Déconnexion</button>
      </div>

      <div style={{ flex: 1, padding: 24, width: "100%", maxWidth: "none" }}>
        {page === "dashboard" && <div>
          <h2>Tableau de bord {isChef ? "- " + (bureaux.find(b => b.id == admin.bureau_id)?.nom || "") : ""}</h2>
          <div style={{ display: "flex", gap: 15 }}>
            <Card titre="Électeurs" val={electeursVisibles.length} /> <Card titre="Bureaux" val={bureauxVisibles.length} /> <Card titre="Candidats" val={candidats.length} /> <Card titre="Votes" val={votes.reduce((a, v) => a + parseInt(v.voix), 0)} />
          </div>
          <h3>Derniers électeurs {isChef ? "de mon bureau" : ""}</h3>
          {electeursVisibles.slice(0, 5).map(e => <div key={e.id} style={row}>👤 {e.prenom} {e.nom} - Acte: {e.acteNaissance} - {e.a_vote == 1 ? "✅ A voté" : "⏳ Pas encore"}</div>)}
        </div>}

        {page === "electeurs" && <div>
          <h2>Électeurs {isChef ? "- Mon bureau uniquement" : ""}</h2>
          <div style={box}>
            <input placeholder="Nom" value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} style={inp} />
            <input placeholder="Prénom" value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })} style={inp} />
            <input placeholder="N° Acte Naissance" value={form.acteNaissance} onChange={e => setForm({ ...form, acteNaissance: e.target.value })} style={inp} />
            <input placeholder="Téléphone" value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} style={inp} />
            {!isChef && (
              <select value={form.bureau_id} onChange={e => setForm({ ...form, bureau_id: e.target.value })} style={inp}>
                <option value="">Choisir Bureau</option>{bureaux.map(b => <option key={b.id} value={b.id}>{b.nom} - {b.region}</option>)}
              </select>
            )}
            <button onClick={addElecteur} style={btn}>+ Ajouter Électeur (avec empreinte)</button>
          </div>
          {electeursVisibles.map(e => <div key={e.id} style={{ ...row, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{e.nom} {e.prenom} | Acte: {e.acteNaissance} | Bureau: {bureaux.find(b => b.id == e.bureau_id)?.nom || "-"} | {e.a_vote == 1 ? "✅ Voté" : "Non voté"}</span>
            <button onClick={() => supprimerElecteur(e)} style={{ background: "red", color: "white", border: "none", padding: "6px 10px", borderRadius: 6, cursor: "pointer" }}>🗑️ Supprimer</button>
          </div>)}
        </div>}

        {page === "bureaux" && isSuperAdmin && <div>
          <h2>Bureaux de Vote</h2>
          <div style={box}>
            <input placeholder="Nom Bureau ex: Goz Beïda Centre" value={bureauForm.nom} onChange={e => setBureauForm({ ...bureauForm, nom: e.target.value })} style={inp} />
            <input placeholder="Département" value={bureauForm.departement} onChange={e => setBureauForm({ ...bureauForm, departement: e.target.value })} style={inp} />
            <input placeholder="Chef Bureau" value={bureauForm.chef_bureau} onChange={e => setBureauForm({ ...bureauForm, chef_bureau: e.target.value })} style={inp} />
            <button onClick={async () => { await fetch(`${API}/bureaux.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bureauForm) }); loadAll(); }} style={btn}>+ Ajouter Bureau</button>
          </div>
          {bureaux.map(b => <div key={b.id} style={{ ...row, display: "flex", justifyContent: "space-between" }}><span>🏛️ {b.nom} - {b.departement} - Chef: {b.chef_bureau}</span><button onClick={() => supprimerBureau(b.id)}>🗑️</button></div>)}
        </div>}

        {page === "candidats" && isSuperAdmin && <div>
          <h2>Candidats</h2>
          <div style={box}>
            <input placeholder="Nom" value={candForm.nom} onChange={e => setCandForm({ ...candForm, nom: e.target.value })} style={inp} />
            <input placeholder="Prénom" value={candForm.prenom} onChange={e => setCandForm({ ...candForm, prenom: e.target.value })} style={inp} />
            <input placeholder="Parti ex: MPS" value={candForm.parti} onChange={e => setCandForm({ ...candForm, parti: e.target.value })} style={inp} />
            <input placeholder="Programme" value={candForm.programme} onChange={e => setCandForm({ ...candForm, programme: e.target.value })} style={inp} />
            <button onClick={async () => { await fetch(`${API}/candidats.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(candForm) }); loadAll(); }} style={btn}>+ Ajouter Candidat</button>
          </div>
          {candidats.map(c => <div key={c.id} style={{ ...row, display: "flex", justifyContent: "space-between" }}><span>🧑 {c.prenom} {c.nom} - {c.parti} - {c.programme}</span><button onClick={() => supprimerCandidat(c.id)}>🗑️</button></div>)}
        </div>}

        {page === "admins" && <div>
          {!isSuperAdmin && <p style={{ color: "red", fontWeight: "bold" }}>Seul le Super Admin peut voir cette page</p>}
          {isSuperAdmin && <>
            <h2>👥 Administrateurs - Créer un Chef de Bureau</h2>
            {bureaux.length === 0 && <p style={{ background: "#fef3c7", padding: 10, borderRadius: 8 }}>⚠️ Aucun bureau trouvé ! Va d'abord dans <b>Bureaux</b> et crée un bureau, sinon tu ne pourras pas choisir de bureau ici.</p>}
            <div style={box}>
              <input placeholder="Nom du chef ex: Chef Goz Beïda" value={adminForm.nom} onChange={e => setAdminForm({ ...adminForm, nom: e.target.value })} style={inp} />
              <input placeholder="Email ex: chef.gozbeida@tchad.td" value={adminForm.email} onChange={e => setAdminForm({ ...adminForm, email: e.target.value })} style={inp} />
              <input placeholder="Mot de passe" value={adminForm.motdepasse} onChange={e => setAdminForm({ ...adminForm, motdepasse: e.target.value })} style={inp} />
              <select value={adminForm.bureau_id} onChange={e => setAdminForm({ ...adminForm, bureau_id: e.target.value })} style={inp}>
                <option value="">Choisir son Bureau</option>{bureaux.map(b => <option key={b.id} value={b.id}>{b.nom}</option>)}
              </select>
              <input placeholder="Réponse secrète" value={adminForm.reponse} onChange={e => setAdminForm({ ...adminForm, reponse: e.target.value })} style={inp} />
              <button onClick={creerChef} style={btn}>+ Créer Chef de Bureau</button>
            </div>
            {admins.map(a => <div key={a.id} style={{ ...row, display: "flex", justifyContent: "space-between" }}>
              <span>👤 {a.nom} - {a.email} - <b>{a.role === "super_admin" ? "👑 SUPER ADMIN" : "🏛️ CHEF : " + (bureaux.find(b => b.id == a.bureau_id)?.nom || a.bureau_id)}</b></span>
              <button onClick={() => supprimerAdmin(a.id, a.email)} style={{ background: "red", color: "white", border: "none", padding: "6px 10px", borderRadius: 6 }}>🗑️</button>
            </div>)}
          </>}
        </div>}

        {page === "elections" && isSuperAdmin && <div>
          <h2>Élections</h2>
          <div style={box}>
            <input placeholder="Titre ex: Législatives 2026" value={elecForm.titre} onChange={e => setElecForm({ ...elecForm, titre: e.target.value })} style={inp} />
            <input type="date" value={elecForm.date_election} onChange={e => setElecForm({ ...elecForm, date_election: e.target.value })} style={inp} />
            <button onClick={async () => { await fetch(`${API}/elections.php`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(elecForm) }); loadAll(); }} style={btn}>+ Créer Élection</button>
          </div>
          {elections.map(el => <div key={el.id} style={row}>📅 {el.titre} - {el.date_election} - {el.statut}</div>)}
        </div>}

        {page === "resultats" && <div>
          <h2>📊 Résultats {isChef ? "de mon bureau" : "en direct - Tout le Tchad"}</h2>
          {candidats.map(c => {
            const voix = votes.find(v => v.candidat_id == c.id)?.voix || 0;
            const total = votes.reduce((a, v) => a + parseInt(v.voix), 0) || 1;
            return <div key={c.id} style={row}><b>{c.prenom} {c.nom} ({c.parti})</b> : {voix} voix - {Math.round(voix / total * 100)}%
              <div style={{ background: "#ddd", height: 12, borderRadius: 6, marginTop: 5 }}><div style={{ width: `${voix / total * 100}%`, background: "green", height: 12, borderRadius: 6 }} /></div>
            </div>
          })}
          <p>Total votes : {votes.reduce((a, v) => a + parseInt(v.voix), 0)}</p>
        </div>}
      </div>
    </div>
  );
}

function Card({ titre, val }) { return <div style={{ background: "white", padding: 20, borderRadius: 12, flex: 1, textAlign: "center" }}><h3>{val}</h3><p>{titre}</p></div> }
const inp = { width: "100%", padding: 10, marginBottom: 8, borderRadius: 8, border: "1px solid #ddd", boxSizing: "border-box" };
const btn = { width: "100%", padding: 12, background: "#2563eb", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: "bold" };
const box = { background: "white", padding: 15, borderRadius: 12, marginBottom: 15 };
const row = { background: "white", padding: 12, borderRadius: 8, marginBottom: 8 };