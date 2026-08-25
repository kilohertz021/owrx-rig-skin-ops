# Rig Skin Ops

Operational record for the public OpenWebRX+ receiver at `https://sdr.kilohertz021.org/`.

## Active production state — 2026-08-25

- OpenWebRX runs in the `openwebrx` Docker container.
- The host mount containing the served UI is `/opt/owrx/htdocs`.
- Current UI cache-buster: `20260825-rig-097-pinned`.
- Rig Skin is installed locally at `plugins/receiver/rig_skin/`; it is **not** loaded from a floating GitHub Pages URL.
- Pinned upstream revision: [`cc2509b08b079ef0decdcaacee988488f10f9880`](https://github.com/aganet/openwebrxplus-rig-skin/commit/cc2509b08b079ef0decdcaacee988488f10f9880), version `0.9.7`.

The receiver init file loads the local plugin with `Plugins.load('rig_skin')`.

## Incident record

The prior configuration loaded `https://aganet.github.io/openwebrxplus-rig-skin/.../rig_skin.js`, which tracks upstream `main`. On 2026-08-24 upstream changed to 0.9.8 and introduced a fluid layout. This changed the live receiver UI without a server-side deployment.

The local 0.9.7 pin is the recovery point. Do not replace it with a remote `main` URL. Upgrade only by deliberately selecting, reviewing, and locally installing a tagged/commit-pinned version.

## Server backup

An exact archive of the active UI and local Rig Skin was created before this Git update:

```text
/opt/owrx/backups/rig-097-pinned-20260825-094758.tar.gz
sha256: ea497a63f8c8e236f237e2833de3cda57564643277a716167aef775270cf475b
```

The archive contains `index.html`, `plugins.js`, the active receiver `init.js`, and `rig_skin/`.

## Recovery guardrail

Before UI experiments, create a dated directory under `/opt/owrx/backups/`, copy those four active artifacts into it, and archive it. After a rollback or upgrade, restart the Docker container:

```bash
sudo docker restart openwebrx
```

Verify the public page loads the expected cache-buster and that
`/static/plugins/receiver/rig_skin/rig_skin.js` reports version `0.9.7`.
