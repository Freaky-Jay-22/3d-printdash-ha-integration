"""Preview picture of the current print (from the print file)."""
from __future__ import annotations

from homeassistant.components.image import ImageEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import PrintDashConfigEntry
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity


class PrintPreview(PrintDashEntity, ImageEntity):
    _attr_translation_key = "preview"
    _attr_content_type = "image/png"

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str) -> None:
        PrintDashEntity.__init__(self, coordinator, printer_id, "preview")
        ImageEntity.__init__(self, coordinator.hass)
        self._job_key = self._key()
        self._attr_image_last_updated = dt_util.utcnow()

    def _key(self):
        job = self.printer.get("job") or {}
        return (job.get("key"), job.get("thumb"))

    @callback
    def _handle_coordinator_update(self) -> None:
        key = self._key()
        if key != self._job_key:  # new print: the picture changes
            self._job_key = key
            self._cached_image = None
            self._attr_image_last_updated = dt_util.utcnow()
        super()._handle_coordinator_update()

    async def async_image(self) -> bytes | None:
        if not (self.printer.get("job") or {}).get("thumb"):
            return None
        return await self.coordinator.api.image(f"/api/printers/{self.printer_id}/thumbnail")


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry,
                            async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        new = []
        for p in (coordinator.data or {}).get("printers") or []:
            if p["id"] not in known:
                known.add(p["id"])
                new.append(PrintPreview(coordinator, p["id"]))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
