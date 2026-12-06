"""Reads the summary of 3D-PrintDash every few seconds for all entities."""
from __future__ import annotations

import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import PrintDashApi, PrintDashAuthError, PrintDashError
from .const import DOMAIN, SCAN_INTERVAL

_LOGGER = logging.getLogger(__name__)


class PrintDashCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    config_entry: ConfigEntry

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, api: PrintDashApi) -> None:
        super().__init__(hass, _LOGGER, config_entry=entry, name=DOMAIN, update_interval=SCAN_INTERVAL)
        self.api = api

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            data = await self.api.summary()
        except PrintDashAuthError as err:
            raise ConfigEntryAuthFailed("The key of 3D-PrintDash is no longer valid") from err
        except PrintDashError as err:
            raise UpdateFailed(f"3D-PrintDash not reachable: {err}") from err
        # printers by id, for quick lookup by the entities
        data["by_id"] = {p["id"]: p for p in data.get("printers") or []}
        return data

    def printer(self, printer_id: str) -> dict[str, Any] | None:
        return (self.data or {}).get("by_id", {}).get(printer_id)
