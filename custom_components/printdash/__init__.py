"""3D-PrintDash: your 3D printers from 3D-PrintDash as devices and entities in Home Assistant."""
from __future__ import annotations

import hashlib
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST, CONF_PORT, Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv, device_registry as dr
from homeassistant.helpers.typing import ConfigType
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import PrintDashApi
from .const import CONF_TOKEN, DOMAIN
from .coordinator import PrintDashCoordinator
from .entity import hub_id, web_url

PLATFORMS = [Platform.SENSOR, Platform.BINARY_SENSOR, Platform.CAMERA, Platform.IMAGE, Platform.BUTTON,
             Platform.SWITCH, Platform.EVENT]

type PrintDashConfigEntry = ConfigEntry[PrintDashCoordinator]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
CARDS_URL = "/printdash_static/printdash-cards.js"
CARDS_FILE = Path(__file__).parent / "frontend" / "printdash-cards.js"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Dashboard cards: served by the integration and loaded on every dashboard (no resource to add by hand).
    The content hash in the URL makes browsers load a new version after an update."""
    await hass.http.async_register_static_paths([StaticPathConfig(CARDS_URL, str(CARDS_FILE), False)])
    # content hash (not the file date): copying the same file again must not change the URL,
    # otherwise the browser reports «new version of the frontend» after every sync
    digest = await hass.async_add_executor_job(lambda: hashlib.sha1(CARDS_FILE.read_bytes()).hexdigest()[:10])
    try:
        add_extra_js_url(hass, f"{CARDS_URL}?v={digest}")
    except KeyError:  # frontend not loaded (e.g. tests): nothing to show cards in
        pass
    return True


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry) -> bool:
    api = PrintDashApi(async_get_clientsession(hass), entry.data[CONF_HOST], entry.data[CONF_PORT],
                       entry.data[CONF_TOKEN])
    coordinator = PrintDashCoordinator(hass, entry, api)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    # 3D-PrintDash itself as a device; the printers are linked to it
    dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={(DOMAIN, hub_id(coordinator))}, name="3D-PrintDash",
        manufacturer="3D-PrintDash", sw_version=coordinator.data.get("version")
    )
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    @callback
    def update_links() -> None:
        """Link «Visit» of each printer device = its web page in 3D-PrintDash (Fluidd, Bambuddy …)."""
        reg = dr.async_get(hass)
        hub = hub_id(coordinator)
        for p in (coordinator.data or {}).get("printers") or []:
            dev = reg.async_get_device(identifiers={(DOMAIN, f"{hub}_{p['id']}")})
            if dev and dev.configuration_url != web_url(p):
                reg.async_update_device(dev.id, configuration_url=web_url(p))

    update_links()
    entry.async_on_unload(coordinator.async_add_listener(update_links))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: PrintDashConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
