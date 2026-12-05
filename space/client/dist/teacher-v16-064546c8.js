/* Leo's Lucha Learning Arena — v16 multi-teacher door (2026-11-29).
   Additive overlay: it does not modify the v15 app bundle. It adds one
   bilingual "new teacher" door to the welcome screen:
     - A first-time teacher confirms their Google email, creates their OWN
       PIN, and receives their OWN class code (claimTeacherAccountV16).
     - A returning v16 teacher signs in with email + PIN
       (verifyTeacherPinV16) — the no-Google fallback: no Google service is
       contacted anywhere in this flow, exactly like the Arena's existing
       email-match model.
   On success it stores the teacher session in the same sessionStorage key
   the app itself uses ("arena.teacherToken") and the class code in the
   same localStorage key ("arena.classCode"), then reloads: the app's own
   session check (patched server-side in v16) opens that teacher's
   dashboard, scoped to their class only.
   Cold visitors see only this door button — no names, rosters or data. */
(function () {
  "use strict";
  var API = "/actions";
  function call(action, args) {
    return fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: action, args: args || {} })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.error) throw new Error(j.error);
      return j ? j.data : null;
    });
  }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "style") n.style.cssText = attrs[k];
      else if (k === "onclick") n.addEventListener("click", attrs[k]);
      else if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) {
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  var FONT = "font-family:inherit;";
  var BTN = "min-height:52px;width:100%;border:none;border-radius:999px;padding:12px 20px;font-size:17px;font-weight:800;cursor:pointer;color:#fff;";
  var INPUT = "min-height:52px;width:100%;border:3px solid #ECD9B8;border-radius:16px;padding:8px 16px;font-size:18px;font-weight:700;background:#FFFDF7;color:#2B1A12;box-sizing:border-box;";
  var LABEL = "display:block;font-size:16px;font-weight:800;margin-top:12px;";
  var HINT = "font-size:13px;font-weight:600;color:#7A5C48;margin-top:6px;";

  var state = { mode: "claim", step: 1, email: "", busy: false };

  var modal = el("div", {
    id: "v16-teacher-modal", role: "dialog",
    "aria-label": "New teacher setup — Configura tu cuenta de maestro",
    style: "display:none;position:fixed;inset:0;z-index:9999;background:rgba(43,26,18,.55);overflow:auto;padding:16px;box-sizing:border-box;"
  });
  var card = el("div", {
    style: "max-width:480px;margin:24px auto;background:#FFF8EC;border-radius:24px;border:3px solid #ECD9B8;padding:20px;color:#2B1A12;box-shadow:0 12px 40px rgba(0,0,0,.35);" + FONT
  });
  modal.appendChild(card);

  var launchBtn = el("button", {
    id: "v16-teacher-launch", type: "button",
    "aria-label": "New teacher? Create your account — ¿Maestra nueva? Crea tu cuenta",
    style: "border:none;border-radius:999px;padding:14px 20px;font-size:16px;font-weight:800;cursor:pointer;color:#fff;background:linear-gradient(180deg,#2E7D32,#1B5E20);box-shadow:0 6px 20px rgba(0,0,0,.3);" + FONT,
    text: "🍎 ¿Maestra nueva? · New teacher?"
  });
  launchBtn.addEventListener("click", function () { openModal("claim"); });
  /* Phase 2 item 49: the pill sits in a small cluster with a hide button,
     so it can be collapsed to a round apple tab instead of covering page
     content; the tab still opens the new-teacher door. */
  var launchWrap = el("div", {
    id: "v16-teacher-cluster",
    style: "position:fixed;right:14px;bottom:14px;z-index:9998;display:flex;align-items:center;gap:8px;"
  });
  var hideBtn = el("button", {
    id: "v16-teacher-hide", type: "button",
    "aria-label": "Hide this button \u2014 Ocultar este bot\u00F3n",
    style: "width:38px;height:38px;flex:none;border:none;border-radius:999px;font-size:16px;font-weight:900;cursor:pointer;color:#fff;background:rgba(43,26,18,.72);box-shadow:0 4px 14px rgba(0,0,0,.3);" + FONT,
    text: "\u2715"
  });
  var miniBtn = el("button", {
    id: "v16-teacher-mini", type: "button",
    "aria-label": "New teacher? Create your account \u2014 \u00BFMaestra nueva? Crea tu cuenta",
    style: "display:none;width:52px;height:52px;flex:none;border:none;border-radius:999px;font-size:24px;cursor:pointer;color:#fff;background:linear-gradient(180deg,#2E7D32,#1B5E20);box-shadow:0 6px 20px rgba(0,0,0,.3);" + FONT,
    text: "\uD83C\uDF4E"
  });
  hideBtn.addEventListener("click", function () {
    launchBtn.style.display = "none";
    hideBtn.style.display = "none";
    miniBtn.style.display = "block";
  });
  miniBtn.addEventListener("click", function () { openModal("claim"); });
  launchWrap.appendChild(launchBtn);
  launchWrap.appendChild(hideBtn);
  launchWrap.appendChild(miniBtn);

  function msg(node, text, color) {
    node.textContent = text || "";
    node.style.color = color || "#B3261E";
  }
  function openModal(mode) {
    state = { mode: mode, step: 1, email: "", busy: false };
    modal.style.display = "block";
    render();
  }
  function closeModal() { modal.style.display = "none"; }
  function header(title, sub) {
    return el("div", {}, [
      el("p", { style: "font-size:20px;font-weight:900;margin:0;" }, [title]),
      el("p", { style: "font-size:14px;font-weight:800;color:#1565C0;margin:2px 0 0;" }, [sub])
    ]);
  }
  function errBox() { return el("p", { style: "font-size:14px;font-weight:700;min-height:20px;margin-top:8px;" }); }

  function render() {
    card.innerHTML = "";
    if (state.mode === "claim") renderClaim();
    else if (state.mode === "signin") renderSignin();
    else if (state.mode === "done") renderDone();
  }

  function renderClaim() {
    card.appendChild(header("🍎 Crea tu cuenta de maestro · Create your teacher account",
      state.step === 1 ? "Paso 1 de 3 · Step 1 of 3" : state.step === 2 ? "Paso 2 de 3 · Step 2 of 3" : "Paso 3 de 3 · Step 3 of 3"));
    var err = errBox();
    if (state.step === 1) {
      card.appendChild(el("p", { style: HINT }, ["Primero tu cuenta de Google de maestro; después tu PIN. Tu cuenta es SOLO tuya: tu clase, tu lista y tu código — ningún otro maestro puede verlos. / First your teacher Google account, then your PIN. Your account is yours alone: your class, your roster, your code — no other teacher can see them."]));
      card.appendChild(el("label", { "for": "v16-email", style: LABEL }, ["Tu correo de Google de maestro · Your teacher Google email"]));
      var email = el("input", { id: "v16-email", type: "email", autocomplete: "username", placeholder: "maestro@escuela.edu", style: INPUT });
      email.value = state.email;
      card.appendChild(email);
      var go = el("button", { type: "button", style: BTN + "background:linear-gradient(180deg,#4285F4,#2b6cb0);margin-top:14px;", text: "Continuar · Continue" });
      go.addEventListener("click", function () {
        var v = email.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg(err, "Escribe tu correo de Google completo. / Type your full Google email."); return; }
        state.email = v;
        call("checkTeacherEmailV16", { email: v }).then(function (r) {
          if (r && r.known) { state.mode = "signin"; state.step = 1; render(); msg(document.querySelector("#v16-signin-err") || err, ""); }
          else { state.step = 2; render(); }
        }).catch(function () { state.step = 2; render(); });
      });
      card.appendChild(go);
      card.appendChild(el("p", { style: HINT + "text-align:center;" }, ["Nunca te pedimos tu contraseña de Google. · We never ask for your Google password."]));
    } else if (state.step === 2) {
      card.appendChild(el("p", { style: "font-size:17px;font-weight:800;margin-top:12px;" }, ["¿Esta es tu cuenta de maestro? · Is this your teacher account?"]));
      card.appendChild(el("p", { style: "font-size:20px;font-weight:900;text-align:center;word-break:break-all;border:3px solid #4285F4;background:#EEF4FE;border-radius:16px;padding:12px;margin-top:8px;" }, [state.email]));
      card.appendChild(el("p", { style: HINT }, ["Al confirmar, se crea TU cuenta nueva con tu propio código de clase. Esto nunca abre la cuenta de otro maestro. / Confirming creates YOUR new account with your own class code. This never opens another teacher's account."]));
      var yes = el("button", { type: "button", style: BTN + "background:linear-gradient(180deg,#2E7D32,#1B5E20);margin-top:14px;", text: "✓ Sí, esta es mi cuenta · Yes, this is my account" });
      yes.addEventListener("click", function () { state.step = 3; render(); });
      var back = el("button", { type: "button", style: "width:100%;background:none;border:none;font-size:15px;font-weight:800;text-decoration:underline;min-height:44px;cursor:pointer;color:#2B1A12;", text: "← Cambiar el correo · Change the email" });
      back.addEventListener("click", function () { state.step = 1; render(); });
      card.appendChild(yes); card.appendChild(back);
    } else {
      card.appendChild(el("label", { "for": "v16-pin", style: LABEL }, ["Crea tu PIN (4 a 8 números) · Create your PIN (4 to 8 numbers)"]));
      var pin = el("input", { id: "v16-pin", type: "password", inputmode: "numeric", autocomplete: "new-password", style: INPUT });
      card.appendChild(pin);
      card.appendChild(el("label", { "for": "v16-pin2", style: LABEL }, ["Escríbelo otra vez · Type it again"]));
      var pin2 = el("input", { id: "v16-pin2", type: "password", inputmode: "numeric", autocomplete: "new-password", style: INPUT });
      card.appendChild(pin2);
      card.appendChild(el("label", { "for": "v16-classname", style: LABEL }, ["Nombre de tu clase (opcional) · Class name (optional)"]));
      var cname = el("input", { id: "v16-classname", type: "text", maxlength: "60", placeholder: "Los Luchadores", style: INPUT });
      card.appendChild(cname);
      var create = el("button", { type: "button", style: BTN + "background:linear-gradient(180deg,#2E7D32,#1B5E20);margin-top:16px;", text: "Crear mi cuenta · Create my account" });
      create.addEventListener("click", function () {
        var p1 = pin.value.trim(), p2 = pin2.value.trim();
        if (!/^\d{4,8}$/.test(p1)) { msg(err, "El PIN es de 4 a 8 números. / The PIN is 4 to 8 numbers."); return; }
        if (p1 !== p2) { msg(err, "Los PIN no coinciden. / The PINs don't match."); return; }
        create.disabled = true; create.textContent = "Creando… / Creating…";
        call("claimTeacherAccountV16", { email: state.email, pin: p1, className: cname.value.trim() }).then(function (r) {
          if (r && r.ok) {
            state.mode = "done"; state.token = r.token; state.classCode = r.classCode; render();
          } else {
            create.disabled = false; create.textContent = "Crear mi cuenta · Create my account";
            var reason = r && r.reason;
            msg(err, reason === "already-teacher" ? "Ese correo ya tiene cuenta de maestro. Entra con tu PIN. / That email already has a teacher account. Sign in with your PIN."
              : reason === "student-email" ? "Ese correo está enlazado a la insignia de un estudiante — usa tu cuenta de maestro. / That email is linked to a student's badge — use your teacher account."
              : reason === "locked" ? "Demasiados intentos. Espera 5 minutos. / Too many tries — wait 5 minutes."
              : "No se pudo crear. Inténtalo otra vez. / Could not create it — try again.");
            if (reason === "already-teacher") { state.mode = "signin"; state.step = 1; render(); }
          }
        }).catch(function () {
          create.disabled = false; create.textContent = "Crear mi cuenta · Create my account";
          msg(err, "Sin conexión — inténtalo otra vez. / No connection — try again.");
        });
      });
      card.appendChild(create);
    }
    card.appendChild(err);
    footerLinks();
  }

  function renderSignin() {
    card.appendChild(header("🍎 Entra a tu cuenta · Sign in to your account", "Con tu correo y tu PIN · With your email and PIN"));
    var err = errBox(); err.id = "v16-signin-err";
    card.appendChild(el("label", { "for": "v16-s-email", style: LABEL }, ["Tu correo de Google de maestro · Your teacher Google email"]));
    var email = el("input", { id: "v16-s-email", type: "email", autocomplete: "username", placeholder: "maestro@escuela.edu", style: INPUT });
    email.value = state.email;
    card.appendChild(email);
    card.appendChild(el("label", { "for": "v16-s-pin", style: LABEL }, ["Tu PIN · Your PIN"]));
    var pin = el("input", { id: "v16-s-pin", type: "password", inputmode: "numeric", autocomplete: "current-password", style: INPUT });
    card.appendChild(pin);
    card.appendChild(el("p", { style: HINT }, ["¿Google no funciona hoy? Este es tu camino: tu correo solo identifica tu cuenta; tu PIN es lo que abre tu panel. Nunca otro maestro puede entrar a tu clase con su PIN. / Google not working today? This is your way in: your email only identifies your account; your PIN is what opens your dashboard. Another teacher's PIN can never open your class."]));
    var go = el("button", { type: "button", style: BTN + "background:linear-gradient(180deg,#4285F4,#2b6cb0);margin-top:14px;", text: "Entrar · Enter" });
    go.addEventListener("click", function () {
      var v = email.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg(err, "Escribe tu correo de Google completo. / Type your full Google email."); return; }
      if (!/^\d{4,8}$/.test(pin.value.trim())) { msg(err, "El PIN es de 4 a 8 números. / The PIN is 4 to 8 numbers."); return; }
      go.disabled = true; go.textContent = "Entrando… / Signing in…";
      call("verifyTeacherPinV16", { email: v, pin: pin.value.trim() }).then(function (r) {
        if (r && r.ok) {
          state.mode = "done"; state.token = r.token;
          state.classCode = r.classes && r.classes[0] ? r.classes[0].code : "";
          state.email = v; render();
        } else {
          go.disabled = false; go.textContent = "Entrar · Enter";
          var reason = r && r.reason;
          msg(err, reason === "unknown-email" ? "Ese correo todavía no tiene cuenta. Crea tu cuenta primero. / That email has no account yet. Create your account first."
            : reason === "locked" ? "Demasiados intentos. Espera 5 minutos. / Too many tries — wait 5 minutes."
            : "Ese PIN no es de esta cuenta. / That PIN doesn't belong to this account.");
        }
      }).catch(function () {
        go.disabled = false; go.textContent = "Entrar · Enter";
        msg(err, "Sin conexión — inténtalo otra vez. / No connection — try again.");
      });
    });
    card.appendChild(go);
    card.appendChild(err);
    footerLinks();
  }

  function renderDone() {
    card.appendChild(header("🎉 ¡Tu Arena está lista! · Your Arena is ready!", ""));
    card.appendChild(el("p", { style: "font-size:15px;font-weight:700;margin-top:10px;" }, ["Este es el código de TU clase. Compártelo con tus estudiantes: lo escriben en la puerta de Estudiantes y escriben su nombre — su insignia se crea sola. / This is YOUR class code. Share it with your students: they type it at the Student door and type their name — their badge is created for them."]));
    card.appendChild(el("p", { style: "font-size:38px;font-weight:900;letter-spacing:4px;text-align:center;border:3px solid #2E7D32;background:#EDF7ED;border-radius:16px;padding:14px;margin-top:10px;" }, [state.classCode || "—"]));
    var open = el("button", { type: "button", style: BTN + "background:linear-gradient(180deg,#2E7D32,#1B5E20);margin-top:16px;", text: "Abrir mi panel · Open my dashboard" });
    open.addEventListener("click", function () {
      try {
        if (state.token) window.sessionStorage.setItem("arena.teacherToken", state.token);
        if (state.classCode) window.sessionStorage.setItem("arena.classCode", state.classCode);
      } catch (e) {}
      window.location.reload();
    });
    card.appendChild(open);
    card.appendChild(el("p", { style: HINT + "text-align:center;" }, ["Tu lista, tus puntos y tu configuración viven en tu cuenta — separados de cualquier otra clase. / Your roster, points and settings live in your account — separate from every other class."]));
  }

  function footerLinks() {
    var row = el("div", { style: "margin-top:10px;display:flex;gap:8px;justify-content:space-between;" });
    var other = el("button", { type: "button", style: "background:none;border:none;font-size:14px;font-weight:800;text-decoration:underline;min-height:44px;cursor:pointer;color:#1565C0;",
      text: state.mode === "claim" ? "Ya tengo cuenta · I have an account" : "Soy nueva aquí · I'm new here" });
    other.addEventListener("click", function () { state.mode = state.mode === "claim" ? "signin" : "claim"; state.step = 1; render(); });
    var cancel = el("button", { type: "button", style: "background:none;border:none;font-size:14px;font-weight:800;text-decoration:underline;min-height:44px;cursor:pointer;color:#7A5C48;", text: "Cancelar · Cancel" });
    cancel.addEventListener("click", closeModal);
    row.appendChild(other); row.appendChild(cancel);
    card.appendChild(row);
  }

  function mount() {
    document.body.appendChild(modal);
    document.body.appendChild(launchWrap);
    /* If a teacher session is already valid, the dashboard is open — keep
       the welcome screen clean and hide the new-teacher door. */
    var tok = "";
    try { tok = window.sessionStorage.getItem("arena.teacherToken") || ""; } catch (e) {}
    if (tok) {
      call("verifyTeacherSession", { token: tok }).then(function (r) {
        if (r && r.valid) launchWrap.style.display = "none";
      }).catch(function () {});
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
