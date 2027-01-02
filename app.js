const PROVINCES = {
  AB: { fr: "Alberta", jb: "Alberta" },
  BC: { fr: "Colombie-Britannique", jb: "British Columbia" },
  MB: { fr: "Manitoba", jb: "Manitoba" },
  NB: { fr: "Nouveau-Brunswick", jb: "New Brunswick" },
  NL: { fr: "Terre-Neuve-et-Labrador", jb: "Newfoundland and Labrador" },
  NS: { fr: "Nouvelle-Écosse", jb: "Nova Scotia" },
  ON: { fr: "Ontario", jb: "Ontario" },
  PE: { fr: "Île-du-Prince-Édouard", jb: "Prince Edward Island" },
  QC: { fr: "Québec", jb: "Quebec" },
  SK: { fr: "Saskatchewan", jb: "Saskatchewan" }
};

const DOMAINES = {
  restauration: ["cuisine", "cuisinier", "chef", "restaurant", "serveur", "food"],
  sante: ["santé", "infirm", "soins", "préposé", "health", "nurse"],
  construction: ["construction", "charpent", "électric", "plomb", "chantier"],
  transport: ["transport", "chauffeur", "camion", "entrepôt", "logist"],
  commerce: ["commerce", "vente", "caiss", "service", "retail"],
  tech: ["informatique", "développeur", "bureau", "admin", "comptab"]
};

const PAR_PAGE = 20;

const els = {
  btnMenu: document.getElementById("btn-menu"),
  navLiens: document.getElementById("nav-liens"),
  recherche: document.getElementById("recherche"),
  domaine: document.getElementById("domaine"),
  province: document.getElementById("province"),
  filtreEimt: document.getElementById("filtre-eimt"),
  btnChercher: document.getElementById("btn-chercher"),
  btnReset: document.getElementById("btn-reset"),
  tabAdzuna: document.getElementById("tab-adzuna"),
  tabGuichet: document.getElementById("tab-guichet"),
  panelAdzuna: document.getElementById("panel-adzuna"),
  panelGuichet: document.getElementById("panel-guichet"),
  filtresAdzuna: document.getElementById("filtres-adzuna"),
  guichetLien: document.getElementById("guichet-lien"),
  compteur: document.getElementById("compteur"),
  liste: document.getElementById("liste"),
  plus: document.getElementById("plus"),
  maj: document.getElementById("maj"),
  footerMaj: document.getElementById("footer-maj")
};

const onglets = [els.tabAdzuna, els.tabGuichet];

let offres = [];
let filtrees = [];
let affichees = 0;

const esc = v => String(v ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const estUrl = u => typeof u === "string" && /^https?:\/\//i.test(u.trim());

function normProv(val) {
  const s = String(val ?? "").trim();
  if (!s) return "";
  const up = s.toUpperCase();
  if (PROVINCES[up]) return up;
  const lower = s.toLowerCase();
  for (const [code, info] of Object.entries(PROVINCES)) {
    if (info.fr.toLowerCase() === lower || info.jb.toLowerCase() === lower) {
      return code;
    }
  }
  return s;
}

function libelleProvFr(val) {
  const code = normProv(val);
  return PROVINCES[code]?.fr || code || "Canada";
}

function libelleProvJb(code) {
  return PROVINCES[code]?.jb || code || "";
}

function statutEimt(job) {
  const s = String(job?.eimt_status ?? "").trim().toLowerCase();
  if (["approuvee", "approuvé", "approved", "positive"].includes(s) || job?.eimt_employer) {
    return "EIMT approuvée";
  }
  if (["en_cours", "en cours", "pending", "in_progress"].includes(s)) {
    return "EIMT en cours";
  }
  if (job?.open_to_foreign) {
    return "Engage des étrangers";
  }
  return "";
}

function majGuichet() {
  const q = els.recherche.value.trim();
  const domText = els.domaine.selectedIndex > 0 ? els.domaine.options[els.domaine.selectedIndex].text : "";
  const provCode = els.province.value;
  const provFr = provCode ? libelleProvFr(provCode) : "";
  const provJb = provCode ? libelleProvJb(provCode) : "";

  const searchstring = [domText, q].filter(Boolean).join(" ").trim();
  const params = new URLSearchParams();
  if (searchstring) params.set("searchstring", searchstring);
  if (provJb) params.set("locationstring", provJb);

  els.guichetLien.href = params.toString()
    ? `https://www.jobbank.gc.ca/jobsearch/jobsearch?${params}`
    : "https://www.guichetemplois.gc.ca/";

  const resume = [domText, provFr].filter(Boolean).join(" · ");
  els.guichetLien.textContent = resume
    ? `Ouvrir Guichet-Emplois : ${resume} ↗`
    : "Ouvrir Guichet-Emplois ↗";
}

function appliquer() {
  const q = els.recherche.value.trim().toLowerCase();
  const dom = els.domaine.value;
  const prov = els.province.value;
  const mode = els.filtreEimt.value;
  const mots = DOMAINES[dom] || null;

  filtrees = offres.filter(job => {
    const st = statutEimt(job);
    if (mode === "admissibles" && !st) return false;
    if (mode === "sans_eimt" && st) return false;
    if (prov && normProv(job.province) !== prov) return false;
    if (mots && !mots.some(m => [job.domain, job.keyword, job.title].filter(Boolean).join(" ").toLowerCase().includes(m))) {
      return false;
    }
    if (!q) return true;
    return [job.title, job.employer, job.city, job.province, job.domain, job.keyword]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  els.btnReset.hidden = !(q || dom || prov || mode !== "toutes");
  els.compteur.textContent = `${filtrees.length} offre(s) Adzuna`;
  majGuichet();
  rendre(true);
}

function rendre(reset = false) {
  if (reset) {
    els.liste.innerHTML = "";
    affichees = 0;
  }
  if (reset && !filtrees.length) {
    els.liste.innerHTML = '<li class="vide"><h3>Aucune offre Adzuna</h3><p class="meta">Essayez Guichet-Emplois ou réinitialisez vos filtres.</p></li>';
    els.plus.style.display = "none";
    return;
  }

  for (const job of filtrees.slice(affichees, affichees + PAR_PAGE)) {
    const st = statutEimt(job);
    const emp = job.employer && job.employer !== "NA" ? esc(job.employer) : "";
    const provAff = libelleProvFr(job.province);
    const lieu = esc(job.city ? `${job.city}, ${provAff}` : provAff);

    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        ${st ? `<span class="statut-rouge">${esc(st)}</span>` : `<span class="badge">EIMT non précisée</span>`}
        <h3 style="margin:8px 0 0">${esc(job.title || "Poste sans titre")}</h3>
        <p class="meta">${[emp, lieu].filter(Boolean).join(" • ")}</p>
        <div class="badges">
          ${job.salary ? `<span class="badge salaire">${esc(job.salary)}</span>` : ""}
          <span class="badge">Adzuna</span>
        </div>
      </div>
      <div class="carte-actions">
        ${estUrl(job.url)
          ? `<a href="${esc(job.url)}" target="_blank" rel="noopener noreferrer">Voir l’offre →</a>`
          : `<span class="meta">Lien indisponible</span>`}
      </div>
    `;
    els.liste.appendChild(li);
  }

  affichees += Math.min(PAR_PAGE, filtrees.length - affichees);
  els.plus.style.display = affichees < filtrees.length ? "block" : "none";
}

function setTab(estGuichet, focus = false) {
  els.tabAdzuna.classList.toggle("actif", !estGuichet);
  els.tabGuichet.classList.toggle("actif", estGuichet);
  els.tabAdzuna.setAttribute("aria-selected", String(!estGuichet));
  els.tabGuichet.setAttribute("aria-selected", String(estGuichet));
  els.tabAdzuna.tabIndex = estGuichet ? -1 : 0;
  els.tabGuichet.tabIndex = estGuichet ? 0 : -1;
  els.panelAdzuna.hidden = estGuichet;
  els.panelGuichet.hidden = !estGuichet;
  els.filtresAdzuna.hidden = estGuichet;
  if (focus) (estGuichet ? els.tabGuichet : els.tabAdzuna).focus();
  majGuichet();
}

function initEvents() {
  els.btnMenu?.addEventListener("click", () => {
    const ouvert = els.navLiens.classList.toggle("ouvert");
    els.btnMenu.setAttribute("aria-expanded", ouvert ? "true" : "false");
  });

  els.navLiens?.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    els.navLiens.classList.remove("ouvert");
    els.btnMenu?.setAttribute("aria-expanded", "false");
  }));

  els.tabAdzuna.addEventListener("click", () => setTab(false));
  els.tabGuichet.addEventListener("click", () => setTab(true));

  onglets.forEach((tab, i) => {
    tab.addEventListener("keydown", e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + onglets.length) % onglets.length;
      setTab(next === 1, true);
    });
  });

  [els.recherche, els.domaine, els.province, els.filtreEimt].forEach(el => {
    el.addEventListener(el.tagName === "INPUT" ? "input" : "change", appliquer);
  });

  els.btnChercher.addEventListener("click", () => {
    appliquer();
    document.getElementById("offres")?.scrollIntoView({ behavior: "smooth" });
  });

  els.btnReset.addEventListener("click", () => {
    els.recherche.value = "";
    els.domaine.value = "";
    els.province.value = "";
    els.filtreEimt.value = "toutes";
    appliquer();
  });

  els.plus.addEventListener("click", () => rendre(false));
}

async function charger() {
  initEvents();
  try {
    const res = await fetch("./jobs.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data?.updated) {
      const d = new Date(data.updated).toLocaleDateString("fr-CA", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/Toronto"
      });
      els.maj.textContent = `Mis à jour le ${d}`;
      els.footerMaj.textContent = `Mis à jour le ${d}.`;
    } else {
      els.maj.textContent = "Catalogue local";
    }

    const toutes = Array.isArray(data) ? data : (data?.jobs || []);
    offres = toutes.filter(j => !/guichet|jobbank|job bank/i.test(String(j?.source || "")));

    const extra = [...new Set(offres.map(j => normProv(j.province)).filter(p => p && !PROVINCES[p]))];
    const codes = [...new Set([...Object.keys(PROVINCES), ...extra])].sort((a, b) =>
      libelleProvFr(a).localeCompare(libelleProvFr(b), "fr")
    );

    els.province.innerHTML =
      '<option value="">Toutes les provinces</option>' +
      codes.map(c => `<option value="${esc(c)}">${esc(libelleProvFr(c))}</option>`).join("");

    appliquer();
  } catch (err) {
    els.maj.textContent = "Catalogue indisponible";
    els.liste.innerHTML = `<li class="vide">Erreur : ${esc(err.message)}</li>`;
  }
}

charger();
