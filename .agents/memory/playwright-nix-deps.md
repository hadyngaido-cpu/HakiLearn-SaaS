---
name: Playwright Nix deps
description: Full list of Nix system packages required to run Playwright Chromium headless shell in Replit.
---

Playwright's downloaded Chromium headless shell needs these Nix packages installed via `installSystemDependencies`. Missing any causes `error while loading shared libraries` at launch time.

**Batch 1 (core):**
`glib`, `nss`, `nspr`, `atk`, `at-spi2-atk`, `dbus`, `pango`, `cairo`, `xorg.libX11`, `xorg.libXcursor`, `xorg.libXdamage`, `xorg.libXext`, `xorg.libXfixes`, `xorg.libXi`, `xorg.libXrandr`, `xorg.libXrender`, `xorg.libXtst`, `xorg.libxcb`, `alsa-lib`, `mesa`, `libxkbcommon`, `expat`

**Batch 2 (X11 extras + rendering):**
`xorg.libXcomposite`, `xorg.libXScrnSaver`, `xorg.libxshmfence`, `xorg.libXau`, `xorg.libXdmcp`, `xorg.libXinerama`, `xorg.libXxf86vm`, `cups`, `libdrm`, `libgbm`, `gtk3`, `gdk-pixbuf`, `harfbuzz`, `fontconfig`, `freetype`

**Why:** Playwright downloads pre-built binaries that are dynamically linked against standard glibc system libs. NixOS doesn't have these on the default library path, so each missing `.so` causes a launch crash.

**How to apply:** Call `installSystemDependencies` with the full combined list before running `playwright install chromium` for any new project in Replit.
