# Production snapshot: Rig Skin 0.9.7

This snapshot records the known-good frontend dependency pin installed on 2026-08-25.

- Upstream repository: `aganet/openwebrxplus-rig-skin`
- Immutable commit: `cc2509b08b079ef0decdcaacee988488f10f9880`
- Plugin version: `0.9.7`
- Server mount: `/opt/owrx/htdocs/plugins/receiver/rig_skin/`
- Loader: `Plugins.load('rig_skin')`
- Public cache-buster: `20260825-rig-097-pinned`

The complete deployed file backup is kept on the server at:

```text
/opt/owrx/backups/rig-097-pinned-20260825-094758.tar.gz
sha256: ea497a63f8c8e236f237e2833de3cda57564643277a716167aef775270cf475b
```

Do not switch back to the unversioned GitHub Pages loader. It follows upstream `main` and was the source of the August 2026 layout regression.
