"""Pause, resume and stop – only where 3D-PrintDash itself may control the printer."""
from __future__ import annotations

from dataclasses import dataclass

from homeassistant.components.button import ButtonEntity, ButtonEntityDescription
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_call_later

from . import PrintDashConfigEntry
from .api import PrintDashError
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity


@dataclass(frozen=True, kw_only=True)
class PrinterButtonDescription(ButtonEntityDescription):
    action: str
    states: tuple[str, ...]   # printer states in which the button makes sense


BUTTONS: tuple[PrinterButtonDescription, ...] = (
    PrinterButtonDescription(key="pause", translation_key="pause", action="pause", states=("printing",)),
    PrinterButtonDescription(key="resume", translation_key="resume", action="resume", states=("paused",)),
    PrinterButtonDescription(key="stop", translation_key="stop", action="stop", states=("printing", "paused", "preparing")),
)


class PrinterButton(PrintDashEntity, ButtonEntity):
    entity_description: PrinterButtonDescription

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, description: PrinterButtonDescription) -> None:
        super().__init__(coordinator, printer_id, description.key)
        self.entity_description = description

    @property
    def available(self) -> bool:
        p = self.printer
        return super().available and bool(p.get("online")) and p.get("state") in self.entity_description.states

    async def async_press(self) -> None:
        try:
            await self.coordinator.api.command(self.printer_id, self.entity_description.action)
        except PrintDashError as err:
            raise HomeAssistantError(str(err)) from err
        # the printer reports the new state a moment later
        async_call_later(self.hass, 3, self._refresh_later)

    @callback
    def _refresh_later(self, _now) -> None:
        self.hass.async_create_task(self.coordinator.async_request_refresh())


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry,
                            async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        new = []
        for p in (coordinator.data or {}).get("printers") or []:
            if p.get("can_control") and p["id"] not in known:
                known.add(p["id"])
                new += [PrinterButton(coordinator, p["id"], d) for d in BUTTONS]
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
