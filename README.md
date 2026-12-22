# SideStore Loopback for GL.iNet Beryl AX

Run BariStore, SideStore, or Locus on your iPhone over the Beryl AX's Wi‑Fi without running LocalDevVPN. The router reflects traffic sent to `10.7.0.1` back to the phone that sent it. Configure it under **Applications → SideStore Loopback** in the GL.iNet Admin Panel.

This third-party port was tested with BariStore on a **Beryl AX (GL-MT3000)** running **GL.iNet v4.11.5**, OpenWrt `21.02-SNAPSHOT r15812+934-46b6ee7ffc`, and kernel `5.4.211`. Use GL.iNet's existing package feeds for dependencies. The native package is `glinet-app-sidestore-loopback`. [Upstream project](https://github.com/taney/luci-app-sidestore-loopback)

## Install from a signed feed

**Feed URL** [https://patrickpro.github.io/glinet-app-sidestore-loopback](https://patrickpro.github.io/glinet-app-sidestore-loopback/) · [Release downloads](https://github.com/PatrickPro/glinet-app-sidestore-loopback/releases)

### 1. Import the feed key once

On this firmware, **Manage Sources** accepts a feed name and URL. Adding the feed requires a one-time public key import over SSH. Feed verification checks the index signature against the router's trusted keys. [GL.iNet Plug-ins guide](https://docs.gl-inet.com/router/en/4/interface_guide/plugins/) · [OpenWrt feed verification](https://lxr.openwrt.org/source/opkg-lede/libopkg/opkg_cmd.c)

Connect to the router from your computer. Replace `192.168.8.1` if you changed its LAN IP.

```sh
ssh root@192.168.8.1
```

The feed key has fingerprint **`fc16254ea0dd98ee`**. The fingerprint check must pass before the key is imported.

```sh
FEED_URL='https://patrickpro.github.io/glinet-app-sidestore-loopback'
wget -O /tmp/sidestore-feed.pub "$FEED_URL/sidestore-feed.pub" &&
  [ "$(usign -F -p /tmp/sidestore-feed.pub)" = 'fc16254ea0dd98ee' ] &&
  opkg-key add /tmp/sidestore-feed.pub &&
  echo 'SideStore feed key imported'
```

### 2. Add the source and install

1. Open **Applications → Plug-ins → Manage Sources** in the GL.iNet Admin Panel.
2. Enter `sidestore` as the name and the feed's **directory URL** as the URL. Click **+**, then **Apply**.
3. Click **Refresh**, search for `glinet-app-sidestore-loopback`, and click **Install**. Reload the Admin Panel if the new sidebar entry takes a moment to appear.

If you installed the LuCI edition previously, record your settings and remove it with `opkg remove luci-app-sidestore-loopback` before installing the native edition. Both editions provide the same loopback service.

### 3. Enable loopback and try a refresh

1. Open **Applications → SideStore Loopback**. Enable loopback, keep `10.7.0.1` and `br-lan` for the default LAN, and click **Save & Apply**.
2. On the iPhone, join the Beryl AX's main Wi‑Fi and disconnect LocalDevVPN. Keep your existing pairing.
3. In BariStore or SideStore, open **My Apps → Refresh all**. A successful refresh confirms the router loopback path. [BariStore connection and refresh docs](https://github.com/barismd/BariStore/blob/main/docs/how-it-works.md#reaching-the-device-a-loopback-vpn)

## Troubleshooting

**The package is missing from Plug-ins.** Check that `Packages.gz` and `Packages.sig` load individually under the feed URL, then confirm the key was imported. A 403 on the directory itself is fine if the individual downloads return HTTP 200.

**The rule is missing.** On the router, reload the service and list its table.

```sh
/etc/init.d/sidestore-loopback reload && nft list table ip sidestore
```

Use native release `1.0.0-5` or newer on the Beryl AX if `nft` reports that `/dev/stdin` is missing. After a phone refresh attempt, run `nft list table ip sidestore` again without reloading. A rising packet counter means traffic matched the rule. Use `tcpdump -n -i br-lan 'ip and host 10.7.0.1'` if you need to verify that the router sent the reflected packet back onto the LAN.

## Build and publish

Build the native IPK with Python 3.

```sh
python3 scripts/build-ipk.py
```

GitHub Pages serves the feed from `docs/` on `main`. For an update, publish `Packages`, `Packages.gz`, `Packages.sig`, `sidestore-feed.pub`, and the IPK named in the index together in that directory. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

The feed public key is intended for distribution. Keep the private signing key offline or in a restricted local directory outside the repository and web root. Sign `Packages` locally using OpenWrt's `usign`, keep `Packages.gz` synchronized with it, and verify the signature before uploading an update. [OpenWrt signing-key guide](https://openwrt.org/docs/guide-user/security/keygen)

## Credits and license

Based on [Taney Dich's SideStore Loopback](https://github.com/taney/luci-app-sidestore-loopback), with the original implementation and packaging credited upstream to Grok Bot. Licensed under [Apache 2.0](LICENSE).
