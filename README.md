# Rig Skin Ops

Current product state for `sdr.kilohertz021.org` OpenWebRX+ web UI.

## Production Baseline

As of 2026-07-29, production runs Rig skin by default:

- Default `https://sdr.kilohertz021.org/` loads Rig skin for all users.
- `macrodeck.js?v=20` remains enabled.
- `notify` and `tune_precise` remain enabled.
- Receiver layout guard, startup mask, DX window guard, native top spectrum hide, external knob animator, dark Rig scrollbars, and Receiver button hide/show guard are active.
- Android APK / SignalDeck repository were not touched.
- `kilohertz_sdr` has passwordless sudo for maintenance.

## Production Controls

Normal production:

```text
https://sdr.kilohertz021.org/
```

Emergency per-browser opt-out, without changing server files:

```text
https://sdr.kilohertz021.org/?norig=1
https://sdr.kilohertz021.org/?rig=0
```

Show native top spectrum again while keeping Rig:

```text
https://sdr.kilohertz021.org/?topspectrum=1
https://sdr.kilohertz021.org/?spectrum=1
```

The `?norig=1` and `?rig=0` URLs keep MacroDeck, notify, and tune_precise, but do not load remote Rig skin, Rig theme, Rig DX button, or Rig guards.

## Server

- Host: `192.168.1.191` (`kilohertzsdr`)
- SSH user: `kilohertz_sdr`
- Public URL: `https://sdr.kilohertz021.org/`
- Install type: Ubuntu/Debian package, not Docker
- OpenWebRX+ package observed: `openwebrx 1.2.118`
- Services: `openwebrx.service`, `nginx.service`
- Htdocs path: `/usr/lib/python3/dist-packages/htdocs`
- Receiver plugin path: `/usr/lib/python3/dist-packages/htdocs/plugins/receiver`

## Active Files

```text
/usr/lib/python3/dist-packages/htdocs/index.html
/usr/lib/python3/dist-packages/htdocs/plugins.js
/usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js
```

Current cachebusters:

```text
static/plugins.js?v=20260729-rigprod5
static/plugins/receiver/init.js?v=20260729-rigprod5
```

Local current snapshot:

```text
product/rigprod5/
```

## Server Backups

Current pre-change backup:

```text
/usr/lib/python3/dist-packages/htdocs/index.html.product-rigprod4-before-rigprod5-20260729
/usr/lib/python3/dist-packages/htdocs/plugins.js.product-rigprod4-before-rigprod5-20260729
/usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js.product-rigprod4-before-rigprod5-20260729
```

Previous pre-prod backup:

```text
/usr/lib/python3/dist-packages/htdocs/index.html.product-expgate8-before-rigprod1-20260727
/usr/lib/python3/dist-packages/htdocs/plugins.js.product-expgate8-before-rigprod1-20260727
/usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js.product-expgate8-before-rigprod1-20260727
```

Stable rescue3 backup:

```text
/usr/lib/python3/dist-packages/htdocs/index.html.product-rescue3-20260726
/usr/lib/python3/dist-packages/htdocs/plugins.js.product-rescue3-20260726
/usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js.product-rescue3-20260726
```

## Rollback

Restore the previous rigprod4 state:

```bash
sudo cp /usr/lib/python3/dist-packages/htdocs/index.html.product-rigprod4-before-rigprod5-20260729 /usr/lib/python3/dist-packages/htdocs/index.html
sudo cp /usr/lib/python3/dist-packages/htdocs/plugins.js.product-rigprod4-before-rigprod5-20260729 /usr/lib/python3/dist-packages/htdocs/plugins.js
sudo cp /usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js.product-rigprod4-before-rigprod5-20260729 /usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js
sudo systemctl restart openwebrx.service
```

Restore rescue3 stable-only UI:

```bash
sudo cp /usr/lib/python3/dist-packages/htdocs/index.html.product-rescue3-20260726 /usr/lib/python3/dist-packages/htdocs/index.html
sudo cp /usr/lib/python3/dist-packages/htdocs/plugins.js.product-rescue3-20260726 /usr/lib/python3/dist-packages/htdocs/plugins.js
sudo cp /usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js.product-rescue3-20260726 /usr/lib/python3/dist-packages/htdocs/plugins/receiver/init.js
sudo systemctl restart openwebrx.service
```

## Verified

- Default production URL loads `20260729-rigprod5` and selects Rig.
- Receiver panel is fitted and visible; startup mask clears after Rig is ready.
- Native top spectrum is hidden by default; `?topspectrum=1` shows it again.
- Rig/DX/decoded scrollbars use dark styling instead of native bright scrollbars.
- Rig knob is wired for external frequency changes from MacroDeck-style controls.
- Receiver top-bar button hides and shows the Rig receiver panel again.
- DX button and DX window work on the default production URL.
- DX window guard keeps header and resize grip recoverable.
- `?norig=1` disables Rig without server rollback.


