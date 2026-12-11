# Indien 2027

Erfahrungsberichte und Bilder von Luk: Pflegepraktikum in Trivandrum (Kerala), danach unterwegs durch Indien.

**Website:** https://puetzluk.github.io/indien/

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html` | Startseite: Titelbild, Berichte als Raster, Karte, Bildvorschau |
| `bericht.html?id=…` | Einzelner Bericht (Deutsch/Englisch umschaltbar) |
| `galerie.html` | Alle Bilder, Klick vergrößert |
| `content/posts.json` | Liste aller Berichte, Kategorien und Stationen auf der Karte |
| `content/posts/<id>.de.md` / `<id>.en.md` | Text eines Berichts in Markdown |
| `bilder/` | Fotos |
| `assets/` | Design (CSS), Logik (JS), Schriften, Leaflet (Karte), marked (Markdown) |

Die Seite ist rein statisch: Kein Build-Schritt, GitHub Pages liefert die Dateien direkt aus (`.nojekyll`).

## Neuen Bericht hinzufügen

1. Fotos nach `bilder/` hochladen (am besten JPG, lange Seite ca. 2000 px).
2. Text als `content/posts/<id>.de.md` und Übersetzung als `<id>.en.md` anlegen.
3. In `content/posts.json` unter `posts` einen Eintrag ergänzen:

```json
{
  "id": "erster-tag-im-krankenhaus",
  "datum": "2027-01-18",
  "kategorie": "krankenhaus",
  "ort": { "name": "Trivandrum", "lat": 8.5241, "lng": 76.9366 },
  "titel":  { "de": "…", "en": "…" },
  "teaser": { "de": "…", "en": "…" },
  "cover": "bilder/foto1.jpg",
  "bilder": [ { "src": "bilder/foto1.jpg", "de": "Bildunterschrift", "en": "Caption" } ]
}
```

Kategorien: `krankenhaus`, `reise`, `alltag`, `menschen`, `sport`, `geschichte`, `religion`. Neue Kategorie = neuer Eintrag unter `kategorien` mit Name und Farbe.

Der Beispielbericht (`beispiel-ankunft`) und die `beispiel-*.svg`-Bilder werden gelöscht, sobald der erste echte Bericht online ist.

## Hinweis zu Fotos

Patientinnen und Patienten nur mit Einwilligung und sonst nicht erkennbar zeigen.
