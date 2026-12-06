"""Print events for automations: started, finished, failed, cancelled."""
from __future__ import annotations

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PrintDashConfigEntry
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity

# state reached -> event (only when the state changes, not when Home Assistant starts)
EVENTS = {"printing": "started", "finished": "finished", "failed": "failed", "cancelled": "cancelled"}


class PrintEvent(PrintDashEntity, EventEntity):
    _attr_translation_key = "print"
    _attr_event_types = ["started", "finished", "failed", "cancelled"]

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str) -> None:
        super().__init__(coordinator, printer_id, "print_event")
        self._last = self.printer.get("state")

    @callback
    def _handle_coordinator_update(self) -> None:
        p = self.printer
        state = p.get("state")
        if state != self._last and p.get("online"):
            event = EVENTS.get(state)
            # paused -> printing is no new print
            if event and not (event == "started" and self._last == "paused"):
                self._trigger_event(event, {"file": p.get("file"), "progress": p.get("progress")})
        self._last = state
        super()._handle_coordinator_update()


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
                new.append(PrintEvent(coordinator, p["id"]))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
