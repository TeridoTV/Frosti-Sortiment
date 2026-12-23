# Frosti · Sortiment

Der wöchentliche Abgleich liest die deutsche Produkt-Sitemap und die zugehörigen öffentlichen Produktseiten von [bofrost*](https://www.bofrost.de/shop). Die Produkte, Fotos und Texte stammen von bofrost*. Der Feed verweist auf Fotos im Shop. Er enthält keine App, Beratungen oder Kundendaten.

## Aktualisierung

Der Workflow „Sortiment“ läuft sonntags um 4 Uhr nach Berliner Ortszeit. In GitHub unter **Actions → Sortiment → Run workflow** lässt sich ein Lauf zusätzlich anstoßen. Ein geplanter Start kann sich verzögern. Das Ergebnis liegt im Hauptzweig als `sortiment.json`. Bei einem fehlgeschlagenen Lauf bleibt die bisherige Datei erhalten.

Der Parser prüft Artikelnummern, Preise in Cent, Währung und Online-Verfügbarkeit. Er lässt fehlende Seiten, Wein und Spirituosen, Küchenutensilien und bofrost*plus aus. Er verwirft den Lauf bei mehr als 3,5 % fehlenden Seiten nach Kategoriefilter oder einem Rückgang des Gesamtbestands um mehr als 22 %. Die Bestandsangabe im Webshop ersetzt keine Prüfung der jeweiligen Tour. Rabatte sind unabhängig vom Katalog.

## Lokaler Test

In einem frischen Arbeitsverzeichnis mit Python 3.11 oder neuer und Node.js 24 ausführen. Für regelmäßige Durchläufe jeweils ein frisches Verzeichnis ohne `cache` verwenden.

```sh
python -m pip install requests
npm ci --ignore-scripts
python download.py
node publish.cjs
```

Der Zwischenspeicher mit HTML-Dateien bleibt lokal. Nach dem Abruf die Anzahl und eventuelle Fehlermeldungen prüfen. Bei Strukturänderungen der Website muss der Parser angepasst werden.
