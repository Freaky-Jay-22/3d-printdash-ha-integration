/* 3D-PrintDash cards for Home Assistant dashboards.
 * Delivered by the 3D-PrintDash integration and loaded automatically – no extra resource needed.
 * Cards: printdash-printer-card (one printer with camera, progress, temperatures, filament and buttons),
 *        printdash-filament-card (the printer's filament boxes with spools, colours, fill level, humidity, dryer),
 *        printdash-rows-card (all printers, one row each), printdash-farm-card (all printers as camera tiles).
 */
const CARD_VERSION = "0.1.0";

const TEXT = {
  en: {
    printer: "Printer", camera: "Camera", cam_main: "Main camera", cam_extra: "Extra camera", cam_both: "Both cameras", cam_none: "No camera",
    filament: "Filament", slot: "Slot", web: "Open web interface", dryer: "Dryer",
    dry_idle: "Off", dry_drying: "Drying", dry_paused: "Paused", dry_offline: "Not connected",
    printers: "Printers (empty = all)", show_file: "File and layer", show_temps: "Temperatures", show_spool: "Active spool", size: "Tile size", size_s: "Small", size_m: "Medium", size_l: "Large", live: "Live video (more data)",
    rcardname: "3D-PrintDash printer list", rcarddesc: "All printers, one slim row each: status, progress and finish time.",
    farmname: "3D-PrintDash farm", farmdesc: "All printers as tiles with camera, progress and finish time.", fcardname: "3D-PrintDash filament", fcarddesc: "Filament boxes of one printer with spools, colours, fill level and humidity.", external: "External", empty: "Empty", layout: "Layout", standard: "Standard", sidebar: "Values on the side", camera_layout: "Two cameras", side: "Side by side", stack: "One below the other", nozzle: "Nozzle", bed: "Bed", chamber: "Chamber", controls: "Show buttons",
    choose: "Choose a printer of 3D-PrintDash in the card settings.",
    notfound: "This printer was not found. Is the 3D-PrintDash integration set up?",
    left: "left", done: "done", layer: "Layer", pause: "Pause", resume: "Resume", stop: "Stop",
    light: "Light", power: "Power", stopask: "Stop the print on {0}?", offask: "Switch off {0}?", nocam: "No camera image",
    cardname: "3D-PrintDash printer", carddesc: "One printer with camera, progress, temperatures, filament and buttons.",
  },
  de: {
    printer: "Drucker", camera: "Kamera", cam_main: "Hauptkamera", cam_extra: "Zusatzkamera", cam_both: "Beide Kameras", cam_none: "Keine Kamera",
    filament: "Filament", slot: "Fach", web: "Weboberfläche öffnen", dryer: "Trockner",
    dry_idle: "Aus", dry_drying: "Trocknet", dry_paused: "Pausiert", dry_offline: "Nicht verbunden",
    printers: "Drucker (leer = alle)", show_file: "Datei und Schicht", show_temps: "Temperaturen", show_spool: "Aktive Spule", size: "Kachelgrösse", size_s: "Klein", size_m: "Mittel", size_l: "Gross", live: "Live-Video (mehr Daten)",
    rcardname: "3D-PrintDash Druckerliste", rcarddesc: "Alle Drucker, je eine schmale Zeile: Status, Fortschritt und Fertig-Zeit.",
    farmname: "3D-PrintDash Farm", farmdesc: "Alle Drucker als Kacheln mit Kamera, Fortschritt und Fertig-Zeit.", fcardname: "3D-PrintDash Filament", fcarddesc: "Filament-Boxen eines Druckers mit Spulen, Farben, Füllstand und Feuchte.", external: "Extern", empty: "Leer", layout: "Darstellung", standard: "Standard", sidebar: "Werte seitlich", camera_layout: "Zwei Kameras", side: "Nebeneinander", stack: "Untereinander", nozzle: "Düse", bed: "Bett", chamber: "Kammer", controls: "Knöpfe anzeigen",
    choose: "Wähle in den Karten-Einstellungen einen Drucker von 3D-PrintDash.",
    notfound: "Dieser Drucker wurde nicht gefunden. Ist die 3D-PrintDash-Integration eingerichtet?",
    left: "übrig", done: "fertig", layer: "Schicht", pause: "Pause", resume: "Weiter", stop: "Stopp",
    light: "Licht", power: "Strom", stopask: "Druck auf {0} wirklich stoppen?", offask: "{0} wirklich ausschalten?", nocam: "Kein Kamerabild",
    cardname: "3D-PrintDash Drucker", carddesc: "Ein Drucker mit Kamera, Fortschritt, Temperaturen, Filament und Knöpfen.",
  },
};
const lang = (hass) => ((hass?.locale?.language || hass?.language || navigator.language || "en").startsWith("de") ? "de" : "en");
const tr = (hass, key, ...args) => (TEXT[lang(hass)][key] || TEXT.en[key] || key).replace(/\{(\d)\}/g, (_, i) => args[i] ?? "");

const root = (el) => el.shadowRoot || el;
const camMode = (v) => (v === false ? "none" : v === true || v == null ? "main" : v);

// Spool as in the 3D-PrintDash filament stock: dark flange, wound filament in its colour, metal hub.
// fill 0..1 = filament left (width of the winding).
let spoolSeq = 0;
function spoolSvg(color, { size = 22, fill = 1, empty = false } = {}) {
  const safe = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color || "");
  const hex = safe ? (color.length === 4 ? "#" + [...color.slice(1)].map((ch) => ch + ch).join("") : color.slice(0, 7)) : "#8c929c";
  const mix = (k) => {
    const v = parseInt(hex.slice(1), 16), m = k < 0 ? 0 : 255, a = Math.abs(k);
    return `rgb(${[v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.round(x + (m - x) * a)).join(",")})`;
  };
  const id = `pdsp${++spoolSeq}`;
  const f = Math.max(0.08, Math.min(1, Number.isFinite(fill) ? fill : 1));
  const r = 10 + 11 * f;
  const showFil = !empty && safe;
  const windings = Array.from({ length: Math.ceil((r - 10) / 0.55) }, (_, i) =>
    `<circle cx="24" cy="24" r="${(10 + i * 0.55).toFixed(2)}" fill="none" stroke="rgba(0,0,0,.10)" stroke-width=".18"/>`).join("");
  const holes = [0, 72, 144, 216, 288].map((deg) => {
    const t = ((deg - 90) * Math.PI) / 180;
    return `<circle cx="${(24 + 5 * Math.cos(t)).toFixed(2)}" cy="${(24 + 5 * Math.sin(t)).toFixed(2)}" r="1" fill="#6b737e"/>`;
  }).join("");
  return `<svg class="spoolsvg" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
    <defs>
      <radialGradient id="${id}f" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#535a66"/><stop offset="1" stop-color="#262a31"/></radialGradient>
      <radialGradient id="${id}w" cx="24" cy="24" r="${r.toFixed(2)}" gradientUnits="userSpaceOnUse">
        <stop offset="${(10 / r).toFixed(2)}" stop-color="${mix(-0.35)}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${mix(-0.2)}"/></radialGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.45)"/><stop offset=".45" stop-color="rgba(255,255,255,0)"/></linearGradient>
      <radialGradient id="${id}h" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f1f3f6"/><stop offset="1" stop-color="#9aa3ae"/></radialGradient>
    </defs>
    <circle cx="24" cy="24" r="23" fill="url(#${id}f)" stroke="#6a717c" stroke-width=".8"/>
    <circle cx="24" cy="24" r="21.6" fill="none" stroke="rgba(255,255,255,.1)" stroke-width=".6"/>
    ${showFil ? `<circle cx="24" cy="24" r="${r.toFixed(2)}" fill="url(#${id}w)"/>${windings}
      <circle cx="24" cy="24" r="${r.toFixed(2)}" fill="url(#${id}g)" opacity=".7"/>
      <circle cx="24" cy="24" r="${r.toFixed(2)}" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".9"/>`
      : `<circle cx="24" cy="24" r="19" fill="none" stroke="#6a717c" stroke-width=".8" stroke-dasharray="2 2.5"/>`}
    <circle cx="24" cy="24" r="9.5" fill="url(#${id}h)" stroke="rgba(0,0,0,.35)" stroke-width=".5"/>
    <circle cx="24" cy="24" r="7.2" fill="none" stroke="rgba(0,0,0,.18)" stroke-width=".5"/>
    ${holes}
    <circle cx="24" cy="24" r="2.6" fill="#1b1e23"/>
  </svg>`;
}
const slotInfo = (st) => {
  const a = st.attributes;
  const remain = a.remain != null && !Number.isNaN(Number(a.remain)) ? Math.max(0, Math.min(100, Number(a.remain))) : null;
  const empty = !a.color && ["unknown", ""].includes(st.state);
  return { a, remain, empty, mat: st.state === "unknown" ? "–" : st.state };
};

const BAD = ["unknown", "unavailable"];
const good = (st) => st && !BAD.includes(st.state);
// all printer devices of 3D-PrintDash (a printer has a status sensor), sorted by name, or the chosen ones
function printerDevices(hass, chosen) {
  const ids = [...new Set(Object.values(hass.entities || {})
    .filter((e) => e.platform === "printdash" && e.translation_key === "status" && e.entity_id.startsWith("sensor."))
    .map((e) => e.device_id))];
  const name = (id) => hass.devices?.[id]?.name_by_user || hass.devices?.[id]?.name || "";
  if (chosen?.length) return chosen.filter((id) => ids.includes(id));
  return ids.sort((a, b) => name(a).localeCompare(name(b)));
}
// the essentials of one printer, as text
function printerInfo(hass, dev) {
  const e = printerEntities(hass, dev);
  const st = hass.states[e.status];
  const state = st?.state;
  const active = ACTIVE.includes(state);
  const pctS = hass.states[e.progress];
  const pct = active && good(pctS) ? Number(pctS.state) : null;
  const rem = hass.states[e.remaining];
  const remSec = active && good(rem) ? Number(rem.state) * ({ h: 3600, min: 60, s: 1, d: 86400 }[rem.attributes.unit_of_measurement] || 1) : null;
  const fin = hass.states[e.finish];
  const finDate = active && good(fin) ? new Date(fin.state) : null;
  const finText = finDate && !Number.isNaN(finDate.getTime())
    ? finDate.toLocaleTimeString(hass.locale?.language || undefined, { hour: "2-digit", minute: "2-digit" }) : "";
  const d = hass.devices?.[dev];
  return { e, st, state, active, pct, remSec, finText, name: d?.name_by_user || d?.name || "", url: d?.configuration_url || "",
    stateText: st ? hass.formatEntityState(st) : "", color: STATE_COLOR[state] || "var(--disabled-text-color, #888)",
    file: active && good(hass.states[e.file]) ? hass.states[e.file].state : "" };
}
const ACTIVE = ["printing", "paused", "preparing"];
const STATE_COLOR = {
  printing: "var(--info-color, #039be5)", preparing: "var(--info-color, #039be5)", paused: "var(--warning-color, #ffa600)",
  finished: "var(--success-color, #43a047)", failed: "var(--error-color, #db4437)", error: "var(--error-color, #db4437)",
};

// all entities of one printer device, found by their translation key (independent of the language and entity ids)
function printerEntities(hass, deviceId) {
  const ents = Object.values(hass.entities || {}).filter((e) => e.device_id === deviceId && e.platform === "printdash");
  const one = (key, domain) => ents.find((e) => e.translation_key === key && (!domain || e.entity_id.startsWith(`${domain}.`)))?.entity_id;
  const many = (test) => ents.filter((e) => test(e.translation_key || "")).map((e) => e.entity_id);
  return {
    status: one("status", "sensor"), progress: one("progress"), remaining: one("remaining"), finish: one("finish"),
    layer: one("layer"), file: one("file"), power_w: one("power", "sensor"), online: one("online"),
    camera: one("camera", "camera"), cameras_extra: many((k) => k === "camera_extra").filter((id) => id.startsWith("camera.")), preview: one("preview", "image"), light: one("light", "switch"), power: one("power", "switch"),
    pause: one("pause"), resume: one("resume"), stop: one("stop"),
    temps: many((k) => k.startsWith("temp_")), slots: many((k) => k === "slot"),
    ams_hum: many((k) => k === "ams_humidity"), ams_temp: many((k) => k === "ams_temperature"),
    dryer: many((k) => k === "dryer_state"), dryer_t: many((k) => k === "dryer_temperature"),
    dryer_h: many((k) => k === "dryer_humidity"), dryer_r: many((k) => k === "dryer_remaining"),
  };
}

function fmtDuration(sec) {
  sec = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

class PrintDashPrinterCard extends HTMLElement {
  static getConfigElement() { return document.createElement("printdash-printer-card-editor"); }

  static getStubConfig(hass) {
    const dev = Object.values(hass.entities || {}).find((e) => e.platform === "printdash" && e.translation_key === "status");
    return { device: dev?.device_id || "", camera: "main", controls: true };
  }

  setConfig(config) {
    this._config = { controls: true, ...config, camera: camMode(config.camera) };
    this._built = false;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() { return this._config?.camera === "none" ? 3 : 6; }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: "auto" }; }

  _st(id) { return id ? this._hass.states[id] : undefined; }

  _build() {
    // setConfig can run again on the same card (editor): attach only once, then rebuild the content
    if (!this.shadowRoot) this.attachShadow?.({ mode: "open" });
    const root = this.shadowRoot || this;
    root.innerHTML = `
      <style>${CSS}</style>
      <ha-card>
        <div class="wrap"><div class="lcol">
        <div class="cam">
          <div class="imgs"><img class="img" alt=""><img class="img" alt=""></div>
          <div class="nocam"></div>
          <div class="top"><span class="name"></span><a class="web" target="_blank" rel="noreferrer" hidden><ha-icon icon="mdi:open-in-new"></ha-icon></a><span class="chip"></span></div>
          <div class="bottom"><span class="pct"></span><span class="left"></span><span class="eta"></span></div>
        </div>
        <div class="bar"><div class="fill"></div></div>
        </div><div class="stats"></div></div>
        <div class="body">
          <div class="file"></div>
          <div class="row temps"></div>
          <div class="row slots"></div>
          <div class="row actions"></div>
        </div>
        <div class="msg"></div>
      </ha-card>`;
    this._el = (s) => root.querySelector(s);
    this._el(".cam").addEventListener("click", () => this._moreInfo(this._ents?.status));
    this._built = true;
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  _render() {
    if (!this._config || !this._hass) return;
    if (!this._built) this._build();
    const hass = this._hass, cfg = this._config, $ = this._el;
    const msg = $(".msg");
    if (!cfg.device) { msg.textContent = tr(hass, "choose"); this._show(false); return; }
    const e = (this._ents = printerEntities(hass, cfg.device));
    if (!e.status) { msg.textContent = tr(hass, "notfound"); this._show(false); return; }
    msg.textContent = "";
    this._show(true);

    const status = this._st(e.status);
    const state = status?.state;
    const active = ACTIVE.includes(state);
    const dev = hass.devices?.[cfg.device];

    // header over the camera
    $(".name").textContent = dev?.name_by_user || dev?.name || "";
    const web = $(".web");
    web.hidden = !dev?.configuration_url;
    if (dev?.configuration_url && web.getAttribute("href") !== dev.configuration_url) web.href = dev.configuration_url;
    web.title = tr(hass, "web");
    if (!web.dataset.init) { web.dataset.init = 1; web.addEventListener("click", (ev) => ev.stopPropagation()); }
    const side = cfg.layout === "side";
    $("ha-card").classList.toggle("side", side);
    const chip = $(".chip");
    chip.textContent = status ? hass.formatEntityState(status) : "";
    chip.style.background = STATE_COLOR[state] || "rgba(0,0,0,.45)";

    // camera (live MJPEG through Home Assistant), else the print preview, else a slim bar
    const mode = cfg.camera;
    const live = (id) => {
      const c = this._st(id);
      return c && c.state !== "unavailable" && c.attributes.access_token
        ? `/api/camera_proxy_stream/${c.entity_id}?token=${c.attributes.access_token}` : "";
    };
    const extraId = cfg.camera_entity && e.cameras_extra.includes(cfg.camera_entity) ? cfg.camera_entity : e.cameras_extra[0];
    let srcs = [];
    if (mode === "main") srcs = [live(e.camera)];
    else if (mode === "extra") srcs = [live(extraId)];
    else if (mode === "both") srcs = [live(e.camera), live(extraId)];
    srcs = srcs.filter(Boolean);
    if (!srcs.length && mode !== "none" && active && this._st(e.preview)?.attributes?.entity_picture) {
      srcs = [this._st(e.preview).attributes.entity_picture];
    }
    const showCam = mode !== "none";
    const src = srcs[0] || "";
    this._el(".imgs").classList.toggle("two", srcs.length > 1);
    this._el(".imgs").classList.toggle("stack", cfg.camera_layout === "stack");
    root(this).querySelectorAll(".img").forEach((img, i) => {
      const u = srcs[i] || "";
      if (img.dataset.src !== u) { img.dataset.src = u; img.src = u; }
      img.hidden = !u;
    });
    $(".cam").classList.toggle("slim", !src);
    $(".nocam").textContent = showCam && !src ? (active ? "" : tr(hass, "nocam")) : "";

    // progress, time left, finish time
    const pct = Number(this._st(e.progress)?.state);
    const hasPct = active && !Number.isNaN(pct);
    $(".pct").textContent = hasPct ? `${Math.round(pct)} %` : "";
    $(".fill").style.width = hasPct ? `${Math.max(0, Math.min(100, pct))}%` : "0";
    $(".bar").hidden = !hasPct;
    const rem = this._st(e.remaining);
    const remSec = rem && !["unknown", "unavailable"].includes(rem.state)
      ? Number(rem.state) * ({ h: 3600, min: 60, s: 1, d: 86400 }[rem.attributes.unit_of_measurement] || 1) : null;
    $(".left").textContent = active && remSec != null ? `${fmtDuration(remSec)} ${tr(hass, "left")}` : "";
    const fin = this._st(e.finish);
    const finDate = fin && !["unknown", "unavailable"].includes(fin.state) ? new Date(fin.state) : null;
    $(".eta").textContent = active && finDate && !Number.isNaN(finDate.getTime())
      ? `${tr(hass, "done")} ${finDate.toLocaleTimeString(hass.locale?.language || undefined, { hour: "2-digit", minute: "2-digit" })}` : "";

    // file and layer
    const file = this._st(e.file);
    const layer = this._st(e.layer);
    const parts = [];
    if (active && file && !["unknown", "unavailable"].includes(file.state)) parts.push(file.state.replace(/\.(gcode\.3mf|gcode|gco|bgcode|3mf)$/i, ""));
    if (active && layer && !["unknown", "unavailable"].includes(layer.state)) {
      parts.push(`${tr(hass, "layer")} ${layer.state}${layer.attributes.total_layers ? ` / ${layer.attributes.total_layers}` : ""}`);
    }
    $(".file").textContent = parts.join(" · ");
    $(".file").hidden = !parts.length;

    // temperatures and power: the same values as chips (standard) or as a column (side)
    const vals = e.temps.map((id) => this._st(id)).filter((s) => s && !["unknown", "unavailable"].includes(s.state)).map((s) => {
      const target = s.attributes.target;
      const key = hass.entities[s.entity_id]?.translation_key || "";
      const fname = (s.attributes.friendly_name || "").replace(dev?.name_by_user || dev?.name || "", "").trim();
      const kind = key.replace("temp_", "");
      // tools carry their own name (T0, T1 …), the others a short word
      return { icon: { bed: "mdi:radiator", chamber: "mdi:home-thermometer-outline" }[kind] || "mdi:printer-3d-nozzle",
        label: kind === "tool" ? fname.split(" ").pop() : tr(hass, kind), title: fname, id: s.entity_id,
        value: `${Math.round(Number(s.state))}°${target ? ` / ${Math.round(target)}°` : ""}` };
    });
    const pw = this._st(e.power_w);
    if (pw && !["unknown", "unavailable"].includes(pw.state) && Number(pw.state) > 0) {
      vals.push({ icon: "mdi:flash", label: "", value: `${Math.round(Number(pw.state))} W`, id: pw.entity_id });
    }
    const temps = $(".temps");
    const stats = $(".stats");
    if (side) {
      if (hasPct) vals.unshift({ icon: "mdi:progress-clock", label: $(".left").textContent, value: `${Math.round(pct)} %`, id: e.progress });
      stats.replaceChildren(...vals.map((v) => {
        const it = document.createElement("div");
        it.className = "stat";
        it.innerHTML = '<div class="sl"><ha-icon></ha-icon><span></span></div><div class="sv"></div>';
        it.querySelector("ha-icon").icon = v.icon;
        it.querySelector("span").textContent = v.label;
        it.querySelector(".sv").textContent = v.value;
        it.title = v.title || "";
        it.onclick = () => this._moreInfo(v.id);
        return it;
      }));
      const fil = e.slots.map((id) => this._st(id)).filter((x) => x && x.state !== "unavailable");
      if (fil.length) {
        const it = document.createElement("div");
        it.className = "stat fils";
        it.innerHTML = '<div class="sl"><ha-icon></ha-icon><span></span></div><div class="fl"></div>';
        it.querySelector("ha-icon").icon = "mdi:printer-3d-nozzle-outline";
        it.querySelector("span").textContent = tr(hass, "filament");
        it.querySelector(".fl").replaceChildren(...fil.map((x) => {
          const { remain, empty, mat } = slotInfo(x);
          const f = document.createElement("div");
          f.className = `fi${x.attributes.active ? " active" : ""}`;
          f.title = [x.attributes.vendor, remain != null ? `${remain} %` : ""].filter(Boolean).join(" · ");
          f.innerHTML = spoolSvg(x.attributes.color, { size: 22, empty, fill: remain != null ? remain / 100 : 1 });
          f.append(document.createTextNode(empty ? tr(hass, "empty") : mat));
          f.onclick = (ev) => { ev.stopPropagation(); this._moreInfo(x.entity_id); };
          return f;
        }));
        stats.append(it);
      }
      temps.replaceChildren();
    } else {
      temps.replaceChildren(...vals.map((v) => {
        const c = this._chip(v.icon, `${v.label ? `${v.label} ` : ""}${v.value}`, v.title);
        c.onclick = () => this._moreInfo(v.id);
        return c;
      }));
      stats.replaceChildren();
    }
    temps.hidden = !temps.childElementCount;
    stats.hidden = !side || !stats.childElementCount;

    // filament slots
    const slots = $(".slots");
    slots.replaceChildren(...e.slots.map((id) => this._st(id)).filter((s) => s && s.state !== "unavailable").map((s) => {
      const el = document.createElement("span");
      const { remain, empty, mat } = slotInfo(s);
      el.className = `slot${s.attributes.active ? " active" : ""}`;
      el.innerHTML = spoolSvg(s.attributes.color, { size: 20, empty, fill: remain != null ? remain / 100 : 1 });
      el.append(document.createTextNode(empty ? "–" : mat));
      el.title = [s.attributes.vendor, s.attributes.remain != null ? `${s.attributes.remain} %` : ""].filter(Boolean).join(" · ");
      el.addEventListener("click", () => this._moreInfo(s.entity_id));
      return el;
    }));
    if (side) slots.replaceChildren();
    slots.hidden = !slots.childElementCount;

    // buttons: only those the printer allows right now (the integration makes the others unavailable)
    const actions = $(".actions");
    const btns = [];
    if (cfg.controls !== false) {
      for (const [key, icon] of [["pause", "mdi:pause"], ["resume", "mdi:play"], ["stop", "mdi:stop"]]) {
        const s = this._st(e[key]);
        if (s && s.state !== "unavailable") btns.push(this._button(icon, tr(hass, key), () => {
          if (key === "stop" && !confirm(tr(hass, "stopask", dev?.name_by_user || dev?.name || ""))) return;
          hass.callService("button", "press", { entity_id: s.entity_id });
        }, key === "stop", false, side));
      }
      for (const key of ["light", "power"]) {
        const s = this._st(e[key]);
        if (s && s.state !== "unavailable") {
          btns.push(this._button(key === "light" ? (s.state === "on" ? "mdi:lightbulb-on" : "mdi:lightbulb-outline") : "mdi:power",
            tr(hass, key), () => {
            if (key === "power" && s.state === "on" && !confirm(tr(hass, "offask", dev?.name_by_user || dev?.name || ""))) return;
            hass.callService("switch", "toggle", { entity_id: s.entity_id });
          }, false, s.state === "on", side));
        }
      }
    }
    actions.replaceChildren(...btns);
    actions.hidden = !btns.length;
  }

  _show(on) {
    for (const s of [".cam", ".bar", ".body"]) this._el(s).hidden = !on;
  }

  _chip(icon, text, title) {
    const el = document.createElement("span");
    el.className = "chipx";
    el.title = title || "";
    const i = document.createElement("ha-icon");
    i.icon = icon;
    el.append(i, document.createTextNode(text));
    return el;
  }

  _button(icon, label, onClick, danger = false, on = false, big = false) {
    const b = document.createElement("button");
    b.className = `btn${danger ? " danger" : ""}${on ? " on" : ""}${big ? " big" : ""}`;
    b.title = label;
    const i = document.createElement("ha-icon");
    i.icon = icon;
    b.append(i);
    if (!big) b.append(document.createTextNode(label));
    b.addEventListener("click", (ev) => { ev.stopPropagation(); onClick(); });
    return b;
  }
}

const CSS = `
  ha-card { overflow: hidden; }
  .cam { position: relative; background: #000; cursor: pointer; }
  .cam.slim { min-height: 56px; background: var(--secondary-background-color, #222); }
  /* whole picture, never cropped: the height follows the camera's own format (16:9 until the first frame) */
  .imgs { display: grid; grid-template-columns: 1fr; gap: 2px; align-items: center; }
  .imgs.two { grid-template-columns: 1fr 1fr; }
  .imgs.two.stack { grid-template-columns: 1fr; }
  .img { display: block; width: 100%; height: auto; aspect-ratio: auto 16 / 9; min-width: 0; }
  .imgs .img[hidden] { display: none; }
  .nocam { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: var(--secondary-text-color); font-size: 13px; }
  .cam.slim .nocam { display: none; }
  .top, .bottom { position: absolute; left: 0; right: 0; display: flex; align-items: center; gap: 8px; padding: 10px 12px; color: #fff;
    text-shadow: 0 1px 3px rgba(0,0,0,.8); }
  .top { top: 0; background: linear-gradient(rgba(0,0,0,.55), transparent); }
  .bottom { bottom: 0; background: linear-gradient(transparent, rgba(0,0,0,.6)); font-variant-numeric: tabular-nums; }
  .cam.slim .top { position: static; background: none; color: var(--primary-text-color); text-shadow: none; }
  .cam.slim .bottom { display: none; }
  .name { font-weight: 600; font-size: 16px; flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .web { color: inherit; display: inline-flex; opacity: .85; }
  .web ha-icon { --mdc-icon-size: 18px; }
  .web:hover { opacity: 1; }
  .chip { margin-left: auto; font-size: 12px; font-weight: 600; padding: 2px 9px; border-radius: 10px; color: #fff; text-shadow: none; white-space: nowrap; }
  .pct { font-size: 20px; font-weight: 700; }
  .left { font-size: 13px; }
  .eta { margin-left: auto; font-size: 13px; font-weight: 600; }
  .bar { height: 5px; background: var(--divider-color, rgba(127,127,127,.25)); }
  .fill { height: 100%; background: var(--primary-color); transition: width .5s; }
  .body { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 8px; }
  .body > [hidden], [hidden] { display: none !important; }
  .file { font-size: 13px; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; }
  .chipx, .slot { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; padding: 3px 8px; border-radius: 12px;
    background: var(--secondary-background-color, rgba(127,127,127,.15)); cursor: pointer; font-variant-numeric: tabular-nums; }
  .chipx ha-icon { --mdc-icon-size: 15px; color: var(--secondary-text-color); }
  .slot .spoolsvg { margin-left: -4px; filter: drop-shadow(0 1px 1px rgba(0,0,0,.35)); }
  .stat.fils { cursor: default; }
  .fl { display: flex; flex-direction: column; gap: 4px; margin-top: 5px; }
  .fi { display: flex; align-items: center; gap: 7px; font-size: 14px; cursor: pointer; border-radius: 8px; padding: 2px 4px; margin: 0 -4px; }
  .fi .spoolsvg { flex: none; filter: drop-shadow(0 1px 1px rgba(0,0,0,.35)); }
  .fi.active { background: rgba(127,127,127,.18); outline: 1px solid var(--primary-color); }
  .slot i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(127,127,127,.5); display: inline-block; }
  .slot i.empty { background: repeating-linear-gradient(45deg, transparent 0 2px, rgba(127,127,127,.5) 2px 3px) !important; }
  .slot.active { outline: 2px solid var(--primary-color); }
  .btn { display: inline-flex; align-items: center; gap: 5px; font: inherit; font-size: 13px; padding: 6px 11px; border-radius: 8px; cursor: pointer;
    border: 1px solid var(--divider-color, rgba(127,127,127,.35)); background: none; color: var(--primary-text-color); }
  .btn ha-icon { --mdc-icon-size: 18px; }
  .btn.on { border-color: var(--warning-color, #ffa600); color: var(--warning-color, #ffa600); }
  .btn.danger { color: var(--error-color, #db4437); }
  /* layout «side»: camera left, values in a column on the right, big square buttons */
  .stats { display: none; }
  ha-card.side .wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(110px, 28%); gap: 12px; padding: 12px 12px 0; }
  ha-card.side .cam { border-radius: 10px; overflow: hidden; }
  ha-card.side .bar { border-radius: 3px; margin-top: 8px; overflow: hidden; }
  ha-card.side .stats { display: flex; flex-direction: column; background: var(--secondary-background-color, rgba(127,127,127,.12));
    border-radius: 10px; padding: 4px 12px; }
  ha-card.side .stats[hidden] { display: none; }
  .stat { padding: 9px 0; border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.25)); cursor: pointer; }
  .stat:last-child { border-bottom: 0; }
  .sl { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--secondary-text-color); }
  .sl ha-icon { --mdc-icon-size: 18px; }
  .sv { font-size: 19px; font-weight: 500; margin-top: 2px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  ha-card.side .actions { justify-content: flex-end; }
  ha-card.side .pct, ha-card.side .bottom .left { display: none; }
  .btn.big { width: 52px; height: 52px; padding: 0; justify-content: center; border-radius: 10px; border: 0;
    background: var(--secondary-background-color, rgba(127,127,127,.15)); }
  .btn.big ha-icon { --mdc-icon-size: 26px; }
  .btn.big.on { color: var(--warning-color, #ffa600); }
  .msg { padding: 16px; color: var(--secondary-text-color); }
  .msg:empty { display: none; }
`;

class PrintDashPrinterCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => tr(this._hass, { device: "printer", camera_entity: "cam_extra" }[s.name] || s.name);
      this._form.addEventListener("value-changed", (ev) => {
        this._config = { ...this._config, ...ev.detail.value };
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.append(this._form);
    }
    this._form.hass = this._hass;
    const extras = this._config.device ? printerEntities(this._hass, this._config.device).cameras_extra : [];
    this._form.schema = [
      // only printers (devices with a status sensor), not the 3D-PrintDash hub device
      { name: "device", selector: { device: { integration: "printdash", entity: { domain: "sensor", integration: "printdash", device_class: "enum" } } } },
      { name: "layout", selector: { select: { mode: "dropdown", options: [["standard", "standard"], ["side", "sidebar"]].map(([v, l]) => ({ value: v, label: tr(this._hass, l) })) } } },
      { name: "camera", selector: { select: { mode: "dropdown", options: ["main", "extra", "both", "none"].map((v) => ({ value: v, label: tr(this._hass, `cam_${v}`) })) } } },
      ...(extras.length > 1 && ["extra", "both"].includes(camMode(this._config.camera))
        ? [{ name: "camera_entity", selector: { entity: { include_entities: extras } } }] : []),
      ...(camMode(this._config.camera) === "both"
        ? [{ name: "camera_layout", selector: { select: { mode: "dropdown", options: ["side", "stack"].map((v) => ({ value: v, label: tr(this._hass, v) })) } } }] : []),
      { name: "controls", selector: { boolean: {} } },
    ];
    this._form.data = { controls: true, layout: "standard", ...this._config, camera: camMode(this._config.camera) };
  }
}


/* ---------- filament card: the printer's filament boxes, drawn (own drawing, no product photos) ---------- */
const lastWord = (s) => String(s || "").trim().split(/\s+/).pop();

class PrintDashFilamentCard extends HTMLElement {
  static getConfigElement() { return document.createElement("printdash-filament-card-editor"); }
  static getStubConfig(hass) {
    const e = Object.values(hass.entities || {}).find((x) => x.platform === "printdash" && x.translation_key === "slot");
    return { device: e?.device_id || "" };
  }
  setConfig(config) { this._config = { ...config }; if (this._hass) this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: 6, min_columns: 3, rows: "auto" }; }

  _render() {
    if (!this._config || !this._hass) return;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${FCSS}</style><ha-card><div class="boxes"></div><div class="msg"></div></ha-card>`;
    }
    const hass = this._hass, cfg = this._config, r = this.shadowRoot;
    const boxes = r.querySelector(".boxes"), msg = r.querySelector(".msg");
    if (!cfg.device) { msg.textContent = tr(hass, "choose"); boxes.replaceChildren(); return; }
    const e = printerEntities(hass, cfg.device);
    const slots = e.slots.map((id) => hass.states[id]).filter((x) => x && x.state !== "unavailable");
    if (!slots.length && !e.dryer.length) { msg.textContent = tr(hass, "notfound"); boxes.replaceChildren(); return; }
    msg.textContent = "";

    // group the slots into boxes: "2-3" → box 2, numbered slots of several AMS → 4 per box, "Ext" on its own
    const units = Math.max(e.ams_hum.length, e.ams_temp.length);
    const groups = new Map();
    for (const st of slots) {
      const id = lastWord(st.attributes.friendly_name);
      let g;
      if (/^\d+-\d+$/.test(id)) g = Number(id.split("-")[0]) - 1;
      else if (/^\d+$/.test(id)) g = units > 1 ? Math.floor((Number(id) - 1) / 4) : 0;
      else if (/^ext/i.test(id)) g = "ext";
      else g = 0;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push({ st, id });
    }
    const unitVal = (list, i) => {
      const id = list.find((x) => lastWord(hass.states[x]?.attributes.friendly_name?.replace(/\s+\S+$/, "")) === String(i + 1)) || list[i];
      const v = hass.states[id];
      return v && !["unknown", "unavailable"].includes(v.state) ? { v: Number(v.state), id } : null;
    };
    const keys = [...groups.keys()].sort((a, b) => (a === "ext") - (b === "ext") || a - b);
    boxes.replaceChildren(...keys.map((g) => {
      const box = document.createElement("div");
      box.className = `box${g === "ext" ? " ext" : ""}`;
      const head = document.createElement("div");
      head.className = "head";
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = g === "ext" ? tr(hass, "external") : keys.filter((k) => k !== "ext").length > 1 ? `AMS ${g + 1}` : "";
      head.append(title);
      if (g !== "ext") {
        const t = unitVal(e.ams_temp, g), h = unitVal(e.ams_hum, g);
        if (t) head.append(this._val("mdi:thermometer", `${t.v.toFixed(1)}°C`, t.id, "temp"));
        if (h) head.append(this._val("mdi:water-outline", `${Math.round(h.v)} %`, h.id, "hum"));
      }
      const row = document.createElement("div");
      row.className = "spools";
      row.append(...groups.get(g).map(({ st, id }) => this._spool(st, id)));
      box.append(head, row);
      return box;
    }));
    if (e.dryer.length) boxes.append(this._dryer(e));
  }

  // filament dryer at the printer (e.g. Flashforge VDS): one line per chamber
  _dryer(e) {
    const hass = this._hass;
    const box = document.createElement("div");
    box.className = "box dryer";
    box.innerHTML = '<div class="head"><span class="title"></span></div><div class="chambers"></div>';
    box.querySelector(".title").textContent = tr(hass, "dryer");
    // «U1 Dryer A temperature» belongs to «U1 Dryer A»
    const byCh = (list, st) => list.map((id) => hass.states[id]).find((x) => x && String(x.attributes.friendly_name || "").startsWith(`${st.attributes.friendly_name} `));
    box.querySelector(".chambers").replaceChildren(...e.dryer.map((id) => hass.states[id]).filter(Boolean).map((st) => {
      const ch = lastWord(st.attributes.friendly_name);
      const row = document.createElement("div");
      row.className = `chamber ${st.state}`;
      row.innerHTML = '<ha-icon></ha-icon><b></b><span class="cs"></span><span class="cv"></span>';
      row.querySelector("ha-icon").icon = st.state === "drying" ? "mdi:heat-wave" : "mdi:tumble-dryer";
      row.querySelector("b").textContent = ch;
      row.querySelector(".cs").textContent = tr(hass, `dry_${st.state}`) || st.state;
      const t = byCh(e.dryer_t, st), h = byCh(e.dryer_h, st), r = byCh(e.dryer_r, st);
      row.querySelector(".cv").textContent = [good(t) ? `${Math.round(Number(t.state))}°C` : "", good(h) ? `${Math.round(Number(h.state))} %` : "",
        ["drying", "paused"].includes(st.state) && good(r) ? fmtDuration(Number(r.state) * 60) : ""].filter(Boolean).join(" · ");
      row.onclick = () => this._more(st.entity_id);
      return row;
    }));
    return box;
  }

  _val(icon, text, entityId, cls) {
    const el = document.createElement("span");
    el.className = `val ${cls}`;
    const i = document.createElement("ha-icon");
    i.icon = icon;
    el.append(i, document.createTextNode(text));
    el.onclick = () => this._more(entityId);
    return el;
  }

  _more(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  _spool(st, id) {
    const { a, remain, empty, mat } = slotInfo(st);
    const el = document.createElement("div");
    el.className = `spool${a.active ? " active" : ""}${empty ? " empty" : ""}`;
    el.title = [a.vendor, remain != null ? `${remain} %` : ""].filter(Boolean).join(" · ");
    el.innerHTML = `${spoolSvg(a.color, { size: 64, empty, fill: remain != null ? remain / 100 : 1 })}
      <div class="mat"></div><div class="sub"></div>`;
    el.querySelector(".mat").textContent = empty ? tr(this._hass, "empty") : mat;
    el.querySelector(".sub").textContent = /^ext/i.test(id) ? tr(this._hass, "external") : `${tr(this._hass, "slot")} ${id}`;
    if (remain != null) el.querySelector(".sub").insertAdjacentHTML("beforebegin", `<div class="rem">${remain} %</div>`);
    el.onclick = () => this._more(st.entity_id);
    return el;
  }
}

const FCSS = `
  ha-card { padding: 12px; }
  .boxes { display: flex; flex-direction: column; gap: 12px; }
  .box { background: var(--secondary-background-color, rgba(127,127,127,.12)); border-radius: 12px; padding: 10px 12px 12px; }
  .head { display: flex; align-items: center; gap: 14px; min-height: 22px; margin-bottom: 8px; }
  .title { font-weight: 600; margin-right: auto; }
  .val { display: inline-flex; align-items: center; gap: 4px; font-size: 15px; color: var(--secondary-text-color); cursor: pointer; }
  .val ha-icon { --mdc-icon-size: 20px; }
  .val.temp ha-icon { color: var(--error-color, #db4437); }
  .val.hum ha-icon { color: var(--info-color, #039be5); }
  .spools { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 10px; }
  .box.ext .spools { grid-template-columns: repeat(auto-fill, minmax(84px, 130px)); }
  .spool { display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; min-width: 0;
    padding: 12px 6px 10px; border-radius: 12px; border: 1px solid var(--divider-color, rgba(127,127,127,.25));
    background: var(--card-background-color, rgba(0,0,0,.15)); }
  .spool .spoolsvg { width: min(64px, 100%); height: auto; filter: drop-shadow(0 2px 3px rgba(0,0,0,.45)); margin-bottom: 4px; }
  .spool.active { border-color: var(--primary-color); box-shadow: 0 0 0 1px var(--primary-color) inset; }
  .mat { font-weight: 700; font-size: 15px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .spool.empty .mat { color: var(--secondary-text-color); font-weight: 500; }
  .rem { font-size: 13px; font-variant-numeric: tabular-nums; }
  .sub { font-size: 12.5px; color: var(--secondary-text-color); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chambers { display: flex; flex-direction: column; gap: 6px; }
  .chamber { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 10px; cursor: pointer;
    background: var(--card-background-color, rgba(0,0,0,.15)); border: 1px solid var(--divider-color, rgba(127,127,127,.25)); }
  .chamber ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
  .chamber.drying ha-icon { color: var(--warning-color, #ffa600); }
  .chamber .cs { color: var(--secondary-text-color); }
  .chamber .cv { margin-left: auto; font-variant-numeric: tabular-nums; }
  .msg { color: var(--secondary-text-color); }
  .msg:empty { display: none; }
`;

class PrintDashFilamentCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = () => tr(this._hass, "printer");
      this._form.addEventListener("value-changed", (ev) => {
        this._config = { ...this._config, ...ev.detail.value };
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.append(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = [{ name: "device", selector: { device: { integration: "printdash", entity: { domain: "sensor", integration: "printdash", device_class: "enum" } } } }];
    this._form.data = this._config;
  }
}


/* ---------- several printers: list (one row each) and farm (tiles) ---------- */
class PrintDashMultiCard extends HTMLElement {
  static getStubConfig() { return {}; }
  setConfig(config) { this._config = { ...config }; if (this._hass) this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  connectedCallback() { this._startTimer?.(); }
  disconnectedCallback() { clearInterval(this._timer); this._timer = null; }
  _more(entityId) {
    if (entityId) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
  _root(css) {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${css}</style><ha-card><div class="list"></div><div class="msg"></div></ha-card>`;
    }
    return this.shadowRoot;
  }
  // reuse one element per printer, so pictures do not reload on every update
  _items(list, devs, make) {
    this._els = this._els || new Map();
    const out = devs.map((d) => {
      if (!this._els.has(d)) this._els.set(d, make(d));
      return this._els.get(d);
    });
    if (out.length !== list.children.length || out.some((el, i) => list.children[i] !== el)) list.replaceChildren(...out);
    return out;
  }
  _webLink(a, url) {
    a.hidden = !url;
    if (url && a.getAttribute("href") !== url) a.href = url;
  }
}

class PrintDashRowsCard extends PrintDashMultiCard {
  static getConfigElement() { return document.createElement("printdash-multi-card-editor"); }
  getCardSize() { return 1 + printerDevices(this._hass || {}, this._config?.devices).length; }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: "auto" }; }

  _render() {
    if (!this._config || !this._hass) return;
    const hass = this._hass, r = this._root(RCSS);
    const devs = printerDevices(hass, this._config.devices);
    r.querySelector(".msg").textContent = devs.length ? "" : tr(hass, "notfound");
    const rows = this._items(r.querySelector(".list"), devs, () => {
      const el = document.createElement("div");
      el.className = "row";
      el.innerHTML = `<span class="dot"></span><span class="nm"><b></b><a target="_blank" rel="noreferrer"><ha-icon icon="mdi:open-in-new"></ha-icon></a></span>
        <span class="info"></span><span class="fin"></span><div class="bar"><div class="fill"></div></div>`;
      el.querySelector("a").addEventListener("click", (ev) => ev.stopPropagation());
      el.addEventListener("click", () => this._more(el._status));
      return el;
    });
    devs.forEach((d, i) => {
      const p = printerInfo(hass, d), el = rows[i];
      el._status = p.e.status;
      el.classList.toggle("active", p.active);
      el.querySelector(".dot").style.background = p.color;
      el.querySelector("b").textContent = p.name;
      const a = el.querySelector("a");
      this._webLink(a, p.url);
      a.title = tr(hass, "web");
      el.querySelector(".info").textContent = p.active && p.pct != null
        ? [`${Math.round(p.pct)} %`, p.remSec != null ? fmtDuration(p.remSec) : ""].filter(Boolean).join(" · ") : p.stateText;
      el.querySelector(".fin").textContent = p.finText ? `${tr(hass, "done")} ${p.finText}` : "";
      el.querySelector(".fill").style.width = p.pct != null ? `${Math.max(0, Math.min(100, p.pct))}%` : "0";
      el.querySelector(".fill").style.background = p.color;
      el.title = p.file;
    });
  }
}

const RCSS = `
  ha-card { padding: 6px 0; }
  .row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; column-gap: 10px;
    padding: 8px 16px 9px; cursor: pointer; position: relative; }
  .row + .row { border-top: 1px solid var(--divider-color, rgba(127,127,127,.2)); }
  .dot { width: 10px; height: 10px; border-radius: 50%; }
  .nm { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .nm b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .nm a { color: var(--secondary-text-color); display: inline-flex; }
  .nm a[hidden] { display: none; }
  .nm a ha-icon { --mdc-icon-size: 15px; }
  .info { color: var(--secondary-text-color); font-size: 13.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .row.active .info { color: var(--primary-text-color); font-weight: 500; }
  .fin { font-size: 13.5px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .fin:empty { display: none; }
  .bar { grid-column: 2 / -1; height: 3px; border-radius: 2px; margin-top: 6px; background: var(--divider-color, rgba(127,127,127,.2)); overflow: hidden; display: none; }
  .row.active .bar { display: block; }
  .fill { height: 100%; transition: width .5s; }
  .msg { padding: 8px 16px; color: var(--secondary-text-color); }
  .msg:empty { display: none; }
`;

class PrintDashFarmCard extends PrintDashMultiCard {
  static getConfigElement() { return document.createElement("printdash-multi-card-editor"); }
  static getStubConfig() { return { size: "m" }; }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  // still pictures are refreshed every 10 s (less data than live video for many printers)
  _startTimer() {
    if (this._timer || this._config?.live) return;
    this._timer = setInterval(() => { this._tick = Date.now(); this._render(); }, 10000);
  }

  _render() {
    if (!this._config || !this._hass) return;
    this._startTimer();
    const hass = this._hass, cfg = this._config, r = this._root(FCSS2);
    const list = r.querySelector(".list");
    list.style.setProperty("--min", { s: "180px", m: "250px", l: "340px" }[cfg.size] || "250px");
    const devs = printerDevices(hass, cfg.devices);
    r.querySelector(".msg").textContent = devs.length ? "" : tr(hass, "notfound");
    const tiles = this._items(list, devs, () => {
      const el = document.createElement("div");
      el.className = "tile";
      el.innerHTML = `<div class="pic"><div class="imgs"><img alt=""><img alt=""></div><div class="top"><b></b><a target="_blank" rel="noreferrer"><ha-icon icon="mdi:open-in-new"></ha-icon></a><span class="chip"></span></div>
        <div class="bottom"><span class="pct"></span><span class="fin"></span></div></div><div class="bar"><div class="fill"></div></div>
        <div class="info"><div class="file"></div><div class="temps"></div><div class="lower"><span class="spl"></span><span class="btns"></span></div></div>`;
      el.querySelector("a").addEventListener("click", (ev) => ev.stopPropagation());
      el.addEventListener("click", () => this._more(el._status));
      return el;
    });
    const mode = camMode(cfg.camera);
    devs.forEach((d, i) => {
      const p = printerInfo(hass, d), el = tiles[i];
      el._status = p.e.status;
      el.querySelector("b").textContent = p.name;
      const a = el.querySelector("a");
      this._webLink(a, p.url);
      a.title = tr(hass, "web");
      const chip = el.querySelector(".chip");
      chip.textContent = p.stateText;
      chip.style.background = STATE_COLOR[p.state] || "rgba(0,0,0,.45)";
      // cameras as in the printer card: main / extra / both / none; stills every 10 s or live
      const url = (id) => {
        const cam = hass.states[id];
        if (!cam || cam.state === "unavailable" || !cam.attributes.access_token) return "";
        return cfg.live ? `/api/camera_proxy_stream/${cam.entity_id}?token=${cam.attributes.access_token}`
          : `/api/camera_proxy/${cam.entity_id}?token=${cam.attributes.access_token}&t=${Math.floor((this._tick || Date.now()) / 10000)}`;
      };
      const extra = p.e.cameras_extra[0];
      const srcs = (mode === "main" ? [url(p.e.camera)] : mode === "extra" ? [url(extra)]
        : mode === "both" ? [url(p.e.camera), url(extra)] : []).filter(Boolean);
      const imgsBox = el.querySelector(".imgs");
      imgsBox.classList.toggle("two", srcs.length > 1);
      imgsBox.classList.toggle("stack", cfg.camera_layout === "stack");
      el.querySelectorAll(".imgs img").forEach((img, k) => {
        const src = srcs[k] || "";
        img.hidden = !src;
        if (img.dataset.src === src) return;
        img.dataset.src = src;
        if (!src) { img.removeAttribute("src"); return; }
        if (cfg.live) { img.src = src; return; }
        // load the new still in the background, swap when ready: no flicker
        const pre = new Image();
        pre.onload = () => { if (img.dataset.src === src) img.src = src; };
        pre.src = src;
      });
      const src = srcs[0] || "";
      el.classList.toggle("nocam", !src);
      el.classList.toggle("active", p.active);
      el.querySelector(".pct").textContent = p.pct != null ? `${Math.round(p.pct)} %${p.remSec != null ? ` · ${fmtDuration(p.remSec)}` : ""}` : "";
      el.querySelector(".fin").textContent = p.finText ? `${tr(hass, "done")} ${p.finText}` : "";
      el.querySelector(".fill").style.width = p.pct != null ? `${Math.max(0, Math.min(100, p.pct))}%` : "0";
      el.title = p.file;
      this._info(el, p, d);
    });
  }

  _info(el, p, dev) {
    const hass = this._hass, cfg = this._config, e = p.e;
    // file and layer
    const file = el.querySelector(".file");
    const layer = hass.states[e.layer];
    file.textContent = cfg.show_file === false || !p.active ? ""
      : [p.file, good(layer) ? `${tr(hass, "layer")} ${layer.state}${layer.attributes.total_layers ? `/${layer.attributes.total_layers}` : ""}` : ""].filter(Boolean).join(" · ");
    file.hidden = !file.textContent;
    // temperatures, short
    const temps = el.querySelector(".temps");
    temps.replaceChildren(...(cfg.show_temps === false ? [] : e.temps.map((id) => hass.states[id]).filter(good).map((st) => {
      const kind = (hass.entities[st.entity_id]?.translation_key || "").replace("temp_", "");
      const fname = String(st.attributes.friendly_name || "").replace(p.name, "").trim();
      const span = document.createElement("span");
      span.title = fname;
      const i = document.createElement("ha-icon");
      i.icon = { bed: "mdi:radiator", chamber: "mdi:home-thermometer-outline" }[kind] || "mdi:printer-3d-nozzle";
      span.append(i, document.createTextNode(`${kind === "tool" ? `${fname.split(" ").pop()} ` : ""}${Math.round(Number(st.state))}°`));
      return span;
    })));
    temps.hidden = !temps.childElementCount;
    // active spool
    const spl = el.querySelector(".spl");
    const act = cfg.show_spool === false ? null
      : e.slots.map((id) => hass.states[id]).find((x) => x?.attributes.active && !slotInfo(x).empty && x.state !== "unknown");
    if (act) {
      const { remain, empty, mat } = slotInfo(act);
      spl.innerHTML = spoolSvg(act.attributes.color, { size: 18, empty, fill: remain != null ? remain / 100 : 1 });
      spl.append(document.createTextNode(mat));
      spl.title = [act.attributes.vendor, remain != null ? `${remain} %` : ""].filter(Boolean).join(" · ");
    } else spl.replaceChildren();
    spl.hidden = !act;
    // buttons: only those the printer allows right now
    const btns = el.querySelector(".btns");
    const list = [];
    if (cfg.controls !== false) {
      for (const [key, icon] of [["pause", "mdi:pause"], ["resume", "mdi:play"], ["stop", "mdi:stop"], ["light", "mdi:lightbulb-outline"], ["power", "mdi:power"]]) {
        const st = hass.states[e[key]];
        if (!st || st.state === "unavailable") continue;
        const b = document.createElement("button");
        b.className = `${key === "stop" ? "danger" : ""}${["light", "power"].includes(key) && st.state === "on" ? " on" : ""}`;
        b.title = tr(hass, key);
        const i = document.createElement("ha-icon");
        i.icon = key === "light" && st.state === "on" ? "mdi:lightbulb-on" : icon;
        b.append(i);
        b.onclick = (ev) => {
          ev.stopPropagation();
          if (key === "light") return hass.callService("switch", "toggle", { entity_id: st.entity_id });
          if (key === "power") {
            if (st.state === "on" && !confirm(tr(hass, "offask", p.name))) return;
            return hass.callService("switch", "toggle", { entity_id: st.entity_id });
          }
          if (key === "stop" && !confirm(tr(hass, "stopask", p.name))) return;
          hass.callService("button", "press", { entity_id: st.entity_id });
        };
        list.push(b);
      }
    }
    btns.replaceChildren(...list);
    el.querySelector(".lower").hidden = !act && !list.length;
    el.querySelector(".info").hidden = file.hidden && temps.hidden && !act && !list.length;
  }
}

const FCSS2 = `
  ha-card { padding: 10px; }
  .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(var(--min), 100%), 1fr)); gap: 10px; }
  .tile { border-radius: 10px; overflow: hidden; background: var(--secondary-background-color, rgba(127,127,127,.12)); cursor: pointer; }
  .pic { position: relative; background: #000; }
  .pic { aspect-ratio: auto; min-height: 44px; }
  .imgs { display: grid; grid-template-columns: 1fr; gap: 2px; align-items: center; }
  .imgs.two { grid-template-columns: 1fr 1fr; }
  .imgs.two.stack { grid-template-columns: 1fr; }
  .imgs img { width: 100%; height: auto; aspect-ratio: auto 16 / 9; display: block; min-width: 0; }
  .imgs img[hidden] { display: none; }
  .tile.nocam .pic { background: none; }
  .tile.nocam .imgs { display: none; }
  .info { padding: 6px 9px 8px; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; }
  .info[hidden], .info [hidden] { display: none !important; }
  .file { color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .temps { display: flex; flex-wrap: wrap; gap: 3px 10px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .temps span { display: inline-flex; align-items: center; gap: 2px; }
  .temps ha-icon { --mdc-icon-size: 14px; }
  .lower { display: flex; align-items: center; gap: 6px; }
  .spl { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; min-width: 0; }
  .spl .spoolsvg { flex: none; filter: drop-shadow(0 1px 1px rgba(0,0,0,.35)); }
  .btns { margin-left: auto; display: flex; gap: 4px; }
  .btns button { width: 30px; height: 30px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px;
    border: 0; cursor: pointer; background: var(--card-background-color, rgba(0,0,0,.2)); color: var(--primary-text-color); }
  .btns button ha-icon { --mdc-icon-size: 18px; }
  .btns button.danger { color: var(--error-color, #db4437); }
  .btns button.on { color: var(--warning-color, #ffa600); }
  .top, .bottom { position: absolute; left: 0; right: 0; display: flex; align-items: center; gap: 6px; padding: 7px 9px; color: #fff;
    text-shadow: 0 1px 3px rgba(0,0,0,.8); }
  .top { top: 0; background: linear-gradient(rgba(0,0,0,.55), transparent); }
  .bottom { bottom: 0; background: linear-gradient(transparent, rgba(0,0,0,.6)); font-variant-numeric: tabular-nums; font-size: 13px; }
  .tile.nocam .top { position: static; background: none; color: var(--primary-text-color); text-shadow: none; }
  .tile.nocam .bottom { position: static; background: none; color: var(--primary-text-color); text-shadow: none; padding-top: 0; }
  .tile:not(.active) .bottom { display: none; }
  b { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  a { color: inherit; display: inline-flex; opacity: .85; }
  a[hidden] { display: none; }
  a ha-icon { --mdc-icon-size: 15px; }
  .chip { margin-left: auto; font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 10px; color: #fff; text-shadow: none; white-space: nowrap; }
  .pct { font-weight: 600; }
  .fin { margin-left: auto; font-weight: 600; }
  .bar { height: 4px; background: var(--divider-color, rgba(127,127,127,.25)); }
  .tile:not(.active) .bar { display: none; }
  .fill { height: 100%; background: var(--primary-color); transition: width .5s; }
  .msg { padding: 6px; color: var(--secondary-text-color); }
  .msg:empty { display: none; }
`;

class PrintDashMultiCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  _render() {
    if (!this._hass || !this._config) return;
    const farm = String(this._config.type || "").includes("farm");
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (sc) => tr(this._hass, sc.name === "devices" ? "printers" : sc.name);
      this._form.addEventListener("value-changed", (ev) => {
        this._config = { ...this._config, ...ev.detail.value };
        if (!this._config.devices?.length) delete this._config.devices;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.append(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = [
      { name: "devices", selector: { device: { multiple: true, integration: "printdash", entity: { domain: "sensor", integration: "printdash", device_class: "enum" } } } },
      ...(farm ? [
        { name: "camera", selector: { select: { mode: "dropdown", options: ["main", "extra", "both", "none"].map((v) => ({ value: v, label: tr(this._hass, `cam_${v}`) })) } } },
        ...(camMode(this._config.camera) === "both"
          ? [{ name: "camera_layout", selector: { select: { mode: "dropdown", options: ["side", "stack"].map((v) => ({ value: v, label: tr(this._hass, v) })) } } }] : []),
        { name: "size", selector: { select: { mode: "dropdown", options: ["s", "m", "l"].map((v) => ({ value: v, label: tr(this._hass, `size_${v}`) })) } } },
        { name: "live", selector: { boolean: {} } },
        { name: "show_file", selector: { boolean: {} } },
        { name: "show_temps", selector: { boolean: {} } },
        { name: "show_spool", selector: { boolean: {} } },
        { name: "controls", selector: { boolean: {} } },
      ] : []),
    ];
    this._form.data = { ...(farm ? { size: "m", live: false, camera: "main", camera_layout: "side", show_file: true, show_temps: true,
      show_spool: true, controls: true } : {}), ...this._config, ...(farm ? { camera: camMode(this._config.camera) } : {}) };
  }
}

if (!customElements.get("printdash-printer-card")) customElements.define("printdash-printer-card", PrintDashPrinterCard);
if (!customElements.get("printdash-printer-card-editor")) customElements.define("printdash-printer-card-editor", PrintDashPrinterCardEditor);
if (!customElements.get("printdash-filament-card")) customElements.define("printdash-filament-card", PrintDashFilamentCard);
if (!customElements.get("printdash-filament-card-editor")) customElements.define("printdash-filament-card-editor", PrintDashFilamentCardEditor);
if (!customElements.get("printdash-rows-card")) customElements.define("printdash-rows-card", PrintDashRowsCard);
if (!customElements.get("printdash-farm-card")) customElements.define("printdash-farm-card", PrintDashFarmCard);
if (!customElements.get("printdash-multi-card-editor")) customElements.define("printdash-multi-card-editor", PrintDashMultiCardEditor);

window.customCards = window.customCards || [];
{
  const l = (navigator.language || "en").startsWith("de") ? "de" : "en";
  for (const [type, n, d] of [["printdash-printer-card", "cardname", "carddesc"], ["printdash-filament-card", "fcardname", "fcarddesc"],
    ["printdash-rows-card", "rcardname", "rcarddesc"], ["printdash-farm-card", "farmname", "farmdesc"]]) {
    if (!window.customCards.some((c) => c.type === type)) {
      window.customCards.push({ type, name: TEXT[l][n], description: TEXT[l][d], preview: true,
        documentationURL: "https://github.com/Freaky-Jay-22/3d-printdash-ha-integration" });
    }
  }
}
console.info(`%c3D-PrintDash cards ${CARD_VERSION}`, "color:#2d7ff9;font-weight:bold");
