"""Constants of the 3D-PrintDash integration."""
from datetime import timedelta

DOMAIN = "printdash"
DEFAULT_PORT = 8090
SCAN_INTERVAL = timedelta(seconds=5)
API_VERSION = 1   # interface version of 3D-PrintDash this integration understands

CONF_TOKEN = "token"
