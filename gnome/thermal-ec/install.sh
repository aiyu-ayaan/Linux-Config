#!/bin/sh
# Installs the EC fan helper as a root systemd service (run as root, e.g. via pkexec).
set -eu
here=$(cd "$(dirname "$0")" && pwd)
install -m 755 "$here/thermal-ec-fans" /usr/local/bin/thermal-ec-fans
install -m 644 "$here/thermal-ec-fans.service" /etc/systemd/system/thermal-ec-fans.service
echo ec_sys > /etc/modules-load.d/ec_sys.conf
systemctl daemon-reload
systemctl enable thermal-ec-fans.service
systemctl restart thermal-ec-fans.service
