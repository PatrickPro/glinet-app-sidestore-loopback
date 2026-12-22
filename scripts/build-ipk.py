#!/usr/bin/env python3
"""Build the script-only OpenWrt package without an SDK."""
import gzip
import io
import os
from pathlib import Path
import tarfile

ROOT = Path(__file__).resolve().parent.parent
EPOCH = int(os.environ.get('SOURCE_DATE_EPOCH', '0'))


def archive(entries, sort=True):
    out = io.BytesIO()
    with gzip.GzipFile(fileobj=out, mode='wb', filename='', mtime=EPOCH) as zipped:
        with tarfile.open(fileobj=zipped, mode='w', format=tarfile.GNU_FORMAT) as tar:
            for name, content, mode in (sorted(entries) if sort else entries):
                info = tarfile.TarInfo('./' + name)
                info.size, info.mode, info.mtime = len(content), mode, EPOCH
                info.uid = info.gid = 0
                info.uname = info.gname = 'root'
                tar.addfile(info, io.BytesIO(content))
    return out.getvalue()


def main():
    name = 'glinet-app-sidestore-loopback'
    version = '1.0.0-5'
    control = (f'Package: {name}\nVersion: {version}\nArchitecture: all\n'
               'Depends: gl-sdk4-ui-core, gl-oui-rpc, nftables\n'
               'Conflicts: luci-app-sidestore-loopback\n'
               'Description: SideStore Loopback for GL.iNet Admin Panel\n').encode()
    entries = [('control', control, 0o644),
               ('conffiles', b'/etc/config/sidestore_loopback\n', 0o644)]
    for src, dst in [('glinet-post-install', 'postinst'), ('pre-deinstall', 'prerm')]:
        entries.append((dst, (ROOT / 'scripts' / src).read_bytes(), 0o755))
    data = [
        ('etc/config/sidestore_loopback', (ROOT / 'root/etc/config/sidestore_loopback').read_bytes(), 0o644),
        ('etc/init.d/sidestore-loopback', (ROOT / 'root/etc/init.d/sidestore-loopback').read_bytes(), 0o755),
        ('usr/share/oui/menu.d/sidestoreloopback.json', (ROOT / 'glinet/menu.json').read_bytes(), 0o644),
        ('usr/lib/oui-httpd/rpc/sidestoreloopback', (ROOT / 'glinet/rpc.lua').read_bytes(), 0o644),
        ('www/views/gl-sdk4-ui-sidestoreloopback.common.js.gz',
         gzip.compress((ROOT / 'glinet/view.js').read_bytes(), mtime=EPOCH), 0o644),
    ]
    package = archive([('debian-binary', b'2.0\n', 0o644),
                       ('control.tar.gz', archive(entries), 0o644),
                       ('data.tar.gz', archive(data), 0o644)], sort=False)
    destination = ROOT / 'dist' / f'{name}_{version}_all.ipk'
    destination.parent.mkdir(exist_ok=True)
    destination.write_bytes(package)
    print(destination)


if __name__ == '__main__':
    main()
