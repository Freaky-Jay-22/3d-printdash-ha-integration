<img src="custom_components/printdash/brand/icon.png" height="64" alt="3D-PrintDash">

# 3D-PrintDash for Home Assistant

**English** · [Deutsch](#deutsch)

Your 3D printers from [3D-PrintDash](https://github.com/Freaky-Jay-22/3d-printdash) as devices and entities in
Home Assistant – with ready-made dashboard cards and for automations. Everything stays local.

<img src="images/printer-side.png" width="560" alt="Printer card, values on the side">

> This integration needs the 3D-PrintDash app (version 0.4.0 or newer). It does not talk to the printers itself.
>
> Not to be confused with *3dprintdash.com* (a 3D printing service) – that is a different product.

## What you get

One device per printer with:
- **Status** (idle, printing, paused, finished, failed …), **progress**, **time left**, **finish time**, **layer**, **file**
- **Temperatures** of every nozzle, the bed and the chamber
- **Filament** per AMS slot or toolhead (material, colour and fill level as attributes)
- **AMS humidity and temperature**
- **Online**, **printing** and **problem** as on/off sensors
- **Smart plug**, if one is set up in 3D-PrintDash: power use and an on/off switch. Switching off while the printer prints is refused
- **Cameras** (live picture): the printer camera and external cameras assigned to the printer
- **Print preview** of the current print
- **Pause**, **resume**, **stop** buttons – only where 3D-PrintDash itself may control the printer
- **Light** switch, if the printer has a light
- **Print event** (started, finished, failed, cancelled) – the easiest trigger for automations
- **Filament dryer** at the printer (e.g. Flashforge VDS): state, temperature, humidity and time left per chamber
- **Visit** link on the device to the printer's web page (Fluidd, Mainsail, Bambuddy …), as set in 3D-PrintDash

Plus a 3D-PrintDash device with spools in stock, spools running low, filament in stock and external cameras that belong to no printer.

## Dashboard cards

Four cards come with the integration – nothing else to install. Edit a dashboard → **Add card** → search for
**3D-PrintDash**. Everything is set up in the visual editor, no YAML needed.

| Card | Shows |
|---|---|
| **Printer** | Camera (main, extra or both), status, progress, time left, finish time, file, temperatures, filament, buttons. Layout "standard" or "values on the side" |
| **Filament** | The filament boxes of one printer with spools, colours, fill level, temperature and humidity, plus the dryer |
| **Printer list** | All printers, one slim row each: status, progress, finish time |
| **Farm** | All printers as tiles with camera, progress, finish time, file, temperatures, active spool and buttons |

Buttons only appear where 3D-PrintDash may control the printer. Stop always asks first.

| Printer (standard) | Farm | Printer list |
|---|---|---|
| <img src="images/printer.png" width="380"> | <img src="images/farm.png" width="220"> | <img src="images/list.png" width="220"> |

<img src="images/filament.png" width="760" alt="Filament card">

## Installation

1. Add this repository in Home Assistant under **Settings → Marketplace → Add from link**
   (`Freaky-Jay-22/3d-printdash-ha-integration`) and install **3D-PrintDash**. Restart Home Assistant.
2. **Home Assistant OS:** with the 3D-PrintDash app running, Home Assistant shows
   **"3D-PrintDash found"** under Settings → Devices & services. Click **Configure** – done.
3. **Docker / other computer:** Settings → Devices & services → **Add integration → 3D-PrintDash**, enter the
   address and port of 3D-PrintDash and the key from **3D-PrintDash → Settings → About → Home Assistant integration**.

## Example automation

```yaml
automation:
  - alias: "Print finished"
    triggers:
      - trigger: state
        entity_id: event.x1c_print
        attribute: event_type
        to: finished
    actions:
      - action: notify.mobile_app_my_phone
        data:
          message: "The print on the X1C is done"
```

## Support

Questions and ideas: [Discord](https://discord.gg/kBZ86GXGEA) or
[GitHub issues](https://github.com/Freaky-Jay-22/3d-printdash-ha-integration/issues).

---

## Deutsch

Deine 3D-Drucker aus [3D-PrintDash](https://github.com/Freaky-Jay-22/3d-printdash) als Geräte und Entitäten in
Home Assistant – für Dashboards und Automationen. Alles bleibt lokal.

> Die Integration braucht die App 3D-PrintDash (ab Version 0.4.0). Sie spricht nicht selbst mit den Druckern.
>
> Nicht zu verwechseln mit *3dprintdash.com* (ein 3D-Druck-Service) – das ist ein anderes Produkt.

**Pro Drucker:** Status, Fortschritt, Restzeit, Fertig um, Schicht, Datei, Temperaturen aller Düsen, Bett und
Kammer, Filament pro Fach oder Werkzeugkopf, AMS-Feuchte und -Temperatur, Online / Druckt / Problem, Steckdose
(Leistung und Ein/Aus, Ausschalten während dem Druck wird verweigert), Kameras inkl. externe Kameras des Druckers, Druckvorschau, Knöpfe Pause / Weiter / Stopp (nur wo 3D-PrintDash steuern darf),
Licht, Ereignis «Druck» (gestartet, fertig, fehlgeschlagen, abgebrochen) für Automationen. **Dazu:** Spulen im Bestand, knappe Spulen, Filament im Bestand, externe Kameras ohne Drucker.

**Dashboard-Karten** (mit der Integration dabei, nichts weiter zu installieren; Dashboard bearbeiten → **Karte
hinzufügen** → «3D-PrintDash» suchen, alles im visuellen Editor):
- **Drucker:** Kamera (Haupt-, Zusatz- oder beide), Status, Fortschritt, Restzeit, Fertig-Zeit, Datei, Temperaturen, Filament, Knöpfe; Darstellung «Standard» oder «Werte seitlich»
- **Filament:** Filament-Boxen eines Druckers mit Spulen, Farben, Füllstand, Temperatur und Feuchte, dazu der Trockner
- **Druckerliste:** alle Drucker, je eine schmale Zeile mit Status, Fortschritt und Fertig-Zeit
- **Farm:** alle Drucker als Kacheln mit Kamera, Fortschritt, Fertig-Zeit, Datei, Temperaturen, aktiver Spule und Knöpfen

Knöpfe erscheinen nur, wo 3D-PrintDash den Drucker steuern darf. Stopp fragt immer nach.

**Ausserdem:** Filamenttrockner am Drucker (z. B. Flashforge VDS) pro Kammer, Link «Besuchen» zur Weboberfläche des
Druckers (Fluidd, Mainsail, Bambuddy …) wie in 3D-PrintDash eingestellt.

**Installation:**
1. In Home Assistant unter **Einstellungen → Marketplace → «Add from link»** dieses Repository hinzufügen und
   **3D-PrintDash** installieren, dann Home Assistant neu starten.
2. **Home Assistant OS:** Läuft die App, zeigt Home Assistant unter Geräte & Dienste **«3D-PrintDash gefunden»**
   – auf **Konfigurieren** klicken, fertig.
3. **Docker / anderer Rechner:** Integration **3D-PrintDash** hinzufügen, Adresse und Port von 3D-PrintDash und den
   Schlüssel aus **3D-PrintDash → Einstellungen → Über → Home-Assistant-Integration** eintragen.
