/* Indien 2027 – rendert Startseite, Berichte, Karte und Galerie aus content/posts.json */
(function () {
  "use strict";

  // ---------- Sprache ----------
  function getLang() {
    var p = new URLSearchParams(location.search).get("lang");
    if (p === "de" || p === "en") return p;
    try { return localStorage.getItem("lang") || "de"; } catch (e) { return "de"; }
  }
  function setLang(l) {
    document.documentElement.dataset.lang = l;
    document.documentElement.lang = l;
    try { localStorage.setItem("lang", l); } catch (e) {}
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.l === l));
    });
  }
  setLang(getLang());

  // Hilfsfunktionen
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function zwei(o) { return '<span data-only="de">' + esc(o.de) + '</span><span data-only="en">' + esc(o.en) + "</span>"; }
  function zweiHtml(de, en) { return '<span data-only="de">' + de + '</span><span data-only="en">' + en + "</span>"; }
  function datum(iso) {
    var d = new Date(iso + "T12:00:00");
    return zweiHtml(
      d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }),
      d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    );
  }
  function tag(daten, key) {
    var k = daten.kategorien[key] || { de: key, en: key, farbe: "#1A1A17" };
    return '<span class="tag" style="--c:' + k.farbe + '">' + zwei(k) + "</span>";
  }
  function nachweis(b) {
    if (!b || !b.credit) return "";
    return '<span class="credit">' + (b.credit.url ? '<a href="' + esc(b.credit.url) + '" target="_blank" rel="noopener">' + esc(b.credit.text) + "</a>" : esc(b.credit.text)) + "</span>";
  }
  var seite = document.body.dataset.page;

  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.l); });
  });

  // ---------- Karte (Raster-Kachel) ----------
  function kachel(daten, p) {
    return '<a class="karte" href="bericht.html?id=' + encodeURIComponent(p.id) + '" data-kat="' + esc(p.kategorie) + '">' +
      '<div class="meta">' + tag(daten, p.kategorie) + "<span>" + datum(p.datum) + "</span></div>" +
      '<div class="bild"><img loading="lazy" src="' + esc(p.cover) + '" alt=""></div>' +
      "<h3>" + zwei(p.titel) + "</h3>" +
      "<p>" + zwei(p.teaser) + "</p>" +
      '<div class="meta"><span>' + esc(p.ort && p.ort.name) + "</span></div></a>";
  }

  // ---------- Startseite ----------
  function startseite(daten) {
    var posts = daten.posts.slice().sort(function (a, b) { return b.datum.localeCompare(a.datum); });

    // Bild der Woche: Klick öffnet es groß
    var bdw = daten.bildDerWoche || (posts[0] && posts[0].bilder && posts[0].bilder[0]);
    if (bdw) {
      var img = document.getElementById("hero-bild");
      img.src = bdw.src; img.alt = bdw.de || "";
      document.getElementById("hero-bdw").innerHTML = '<span class="label">' + zweiHtml("Bild der Woche", "Picture of the week") + "</span><h2>" + zwei(bdw) + "</h2>" + nachweis(bdw);
      function oeffnen() { lightbox(); lbListe = [bdw]; zeige(0); lb.classList.add("offen"); }
      img.addEventListener("click", oeffnen);
      img.addEventListener("keydown", function (e) { if (e.key === "Enter") oeffnen(); });
    }

    // Raster: alle Artikel nach Datum, Kategorien ohne Artikel als Platzhalter
    var out = posts.map(function (p) { return kachel(daten, p); }).join("");
    var belegt = {}; posts.forEach(function (p) { belegt[p.kategorie] = true; });
    Object.keys(daten.kategorien).forEach(function (k) {
      if (belegt[k]) return;
      out += '<div class="karte bald"><div class="meta">' + tag(daten, k) + "</div><h3>" + zweiHtml("Bald hier", "Coming soon") + "</h3></div>";
    });
    document.getElementById("raster").innerHTML = out || '<div class="leer">' + zweiHtml("Noch keine Berichte.", "No reports yet.") + "</div>";

    karte(daten, posts);
    galerie(document.getElementById("galerie-vorschau"), alleBilder(posts).slice(0, 8));
  }

  // ---------- Karte der Orte ----------
  function karte(daten, posts) {
    var el = document.getElementById("map");
    if (!el || !window.L) return;
    var map = L.map(el, { scrollWheelZoom: true, wheelPxPerZoomLevel: 90, zoomSnap: 0.5, zoomControl: true }).setView([10.2, 76.6], 7);
    // Satellitenbild (Esri) mit Ortsnamen darüber; umschaltbar auf Straßenkarte (OSM)
    var esriAttr = 'Bilder &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics';
    var satellit = L.layerGroup([
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { attribution: esriAttr, maxZoom: 19 }),
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 })
    ]).addTo(map);
    var strasse = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19
    });
    L.control.layers({ "Satellit / Satellite": satellit, "Karte / Map": strasse }, null, { position: "topright", collapsed: false }).addTo(map);
    var punkte = [];
    (daten.stationen || []).forEach(function (s) {
      var m = L.marker([s.lat, s.lng], { icon: L.divIcon({ className: "", html: '<div class="pin station"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(map);
      m.bindPopup("<b>" + esc(s.name) + "</b><br>" + zwei(s));
      punkte.push([s.lat, s.lng]);
    });
    var proOrt = {};
    posts.forEach(function (p) {
      if (!p.ort || p.ort.lat == null) return;
      var key = p.ort.lat + "," + p.ort.lng;
      (proOrt[key] = proOrt[key] || { ort: p.ort, posts: [] }).posts.push(p);
    });
    Object.keys(proOrt).forEach(function (key) {
      var o = proOrt[key];
      var m = L.marker([o.ort.lat, o.ort.lng], { icon: L.divIcon({ className: "", html: '<div class="pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(map);
      m.bindPopup("<b>" + esc(o.ort.name) + "</b><br>" + o.posts.map(function (p) {
        return '<a href="bericht.html?id=' + encodeURIComponent(p.id) + '">' + zwei(p.titel) + "</a>";
      }).join("<br>"));
      punkte.push([o.ort.lat, o.ort.lng]);
    });
    if (punkte.length > 1) map.fitBounds(punkte, { padding: [60, 60], maxZoom: 9 });
  }

  // ---------- Galerie ----------
  function alleBilder(posts) {
    var liste = [], gesehen = {};
    posts.forEach(function (p) {
      (p.bilder || []).forEach(function (b) {
        if (gesehen[b.src]) return; gesehen[b.src] = true;
        liste.push({ src: b.src, de: b.de, en: b.en, credit: b.credit, post: p });
      });
    });
    return liste;
  }
  var lb, lbListe = [], lbIndex = 0;
  function lightbox() {
    if (lb) return lb;
    lb = document.createElement("div");
    lb.className = "lightbox";
    lb.innerHTML = '<button class="zu" aria-label="Schließen">×</button><button class="zurueck" aria-label="Zurück">←</button><img alt=""><p></p><button class="weiter" aria-label="Weiter">→</button>';
    document.body.appendChild(lb);
    lb.querySelector(".zu").onclick = schliessen;
    lb.querySelector(".zurueck").onclick = function () { zeige(lbIndex - 1); };
    lb.querySelector(".weiter").onclick = function () { zeige(lbIndex + 1); };
    lb.addEventListener("click", function (e) { if (e.target === lb) schliessen(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("offen")) return;
      if (e.key === "Escape") schliessen();
      if (e.key === "ArrowLeft") zeige(lbIndex - 1);
      if (e.key === "ArrowRight") zeige(lbIndex + 1);
    });
    return lb;
  }
  function zeige(i) {
    lbIndex = (i + lbListe.length) % lbListe.length;
    var b = lbListe[lbIndex];
    lb.querySelector(".zurueck").style.display = lb.querySelector(".weiter").style.display = lbListe.length > 1 ? "" : "none";
    lb.querySelector("img").src = b.src;
    lb.querySelector("p").innerHTML = zwei(b) + (b.credit ? " · " + nachweis(b) : "") + (b.post && seite !== "bericht" ? ' · <a href="bericht.html?id=' + encodeURIComponent(b.post.id) + '">' + zwei(b.post.titel) + "</a>" : "");
  }
  function schliessen() { lb.classList.remove("offen"); }
  function galerie(el, liste) {
    if (!el) return;
    el.innerHTML = liste.map(function (b, i) {
      return '<figure data-i="' + i + '"><img loading="lazy" src="' + esc(b.src) + '" alt="' + esc(b.de) + '"><figcaption>' + zwei(b) + nachweis(b) + "</figcaption></figure>";
    }).join("") || '<div class="leer">' + zweiHtml("Noch keine Bilder.", "No pictures yet.") + "</div>";
    el.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      var f = e.target.closest("figure"); if (!f) return;
      lightbox(); lbListe = liste; zeige(+f.dataset.i); lb.classList.add("offen");
    });
  }

  // ---------- Bericht ----------
  function bericht(daten) {
    var id = new URLSearchParams(location.search).get("id");
    var posts = daten.posts.slice().sort(function (a, b) { return a.datum.localeCompare(b.datum); });
    var i = posts.findIndex(function (p) { return p.id === id; });
    if (i < 0) { document.getElementById("text").innerHTML = '<div class="leer">' + zweiHtml("Bericht nicht gefunden.", "Report not found.") + "</div>"; return; }
    var p = posts[i];
    document.title = p.titel.de + " – Indien 2027";
    document.getElementById("b-bild").src = p.cover;
    document.getElementById("b-meta").innerHTML = tag(daten, p.kategorie) + "<span>" + datum(p.datum) + "</span><span>" + esc(p.ort && p.ort.name) + "</span>";
    document.getElementById("b-titel").innerHTML = zwei(p.titel);

    var text = document.getElementById("text");
    var bilder = (p.bilder || []).map(function (b) { return { src: b.src, de: b.de, en: b.en, credit: b.credit, post: p }; });
    function finde(src) { for (var k = 0; k < bilder.length; k++) if (bilder[k].src === src) return bilder[k]; return null; }
    Promise.all(["de", "en"].map(function (l) {
      return fetch("content/posts/" + p.id + "." + l + ".md").then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; });
    })).then(function (t) {
      var de = window.marked ? marked.parse(t[0]) : esc(t[0]);
      var en = t[1] ? (window.marked ? marked.parse(t[1]) : esc(t[1])) : de;
      text.innerHTML = '<div data-only="de">' + de + '</div><div data-only="en">' + en + "</div>";
      // Bilder im Text: als <figure> mit Unterschrift, Klick vergrößert
      text.querySelectorAll("img").forEach(function (img) {
        var src = img.getAttribute("src"), b = finde(src);
        if (!b) { b = { src: src, de: img.alt, en: img.alt, post: p }; bilder.push(b); }
        var fig = document.createElement("figure");
        fig.className = "im-text";
        var par = img.parentNode;
        (par.tagName === "P" && par.childNodes.length === 1 ? par : img).replaceWith(fig);
        fig.appendChild(img);
        fig.insertAdjacentHTML("beforeend", "<figcaption>" + zwei(b) + nachweis(b) + "</figcaption>");
        img.addEventListener("click", function () { lightbox(); lbListe = bilder; zeige(bilder.indexOf(b)); lb.classList.add("offen"); });
      });
      galerie(document.getElementById("b-galerie"), bilder);
    });

    var vor = posts[i - 1], nach = posts[i + 1], nav = "";
    nav += vor ? '<a href="bericht.html?id=' + encodeURIComponent(vor.id) + '"><small>' + zweiHtml("← Vorheriger", "← Previous") + "</small>" + zwei(vor.titel) + "</a>" : "<span></span>";
    nav += nach ? '<a href="bericht.html?id=' + encodeURIComponent(nach.id) + '"><small>' + zweiHtml("Nächster →", "Next →") + "</small>" + zwei(nach.titel) + "</a>" : '<a href="index.html#berichte"><small>' + zweiHtml("Übersicht →", "Overview →") + "</small>" + zweiHtml("Alle Berichte", "All reports") + "</a>";
    document.getElementById("blaettern").innerHTML = nav;
  }

  // ---------- Start ----------
  fetch("content/posts.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (daten) {
      if (seite === "start") startseite(daten);
      if (seite === "bericht") bericht(daten);
      if (seite === "galerie") {
        var posts = daten.posts.slice().sort(function (a, b) { return b.datum.localeCompare(a.datum); });
        var liste = alleBilder(posts);
        document.getElementById("anzahl").innerHTML = zweiHtml(liste.length + " Bilder", liste.length + " pictures");
        galerie(document.getElementById("galerie"), liste);
      }
    });
})();
