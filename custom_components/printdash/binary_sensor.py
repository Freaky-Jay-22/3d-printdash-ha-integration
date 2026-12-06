"""Yes/no states per printer: online, printing, error."""
from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
    BinarySensorEntityDescription,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PrintDashConfigEntry
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity


@dataclass(frozen=True, kw_only=True)
class PrinterBinaryDescription(BinarySensorEntityDescription):
    value: Callable[[dict[str, Any]], bool]


BINARY_SENSORS: tuple[PrinterBinaryDescription, ...] = (
    PrinterBinaryDescription(key="online", translation_key="online", device_class=BinarySensorDeviceClass.CONNECTIVITY,
                             value=lambda p: bool(p.get("online"))),
    PrinterBinaryDescription(key="printing", translation_key="printing", device_class=BinarySensorDeviceClass.RUNNING,
                             value=lambda p: p.get("state") in ("printing", "preparing")),
    PrinterBinaryDescription(key="problem", translation_key="problem", device_class=BinarySensorDeviceClass.PROBLEM,
                             value=lambda p: bool(p.get("error")) or p.get("state") in ("error", "failed")),
)


class PrinterBinarySensor(PrintDashEntity, BinarySensorEntity):
    entity_description: PrinterBinaryDescription

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, description: PrinterBinaryDescription) -> None:
        super().__init__(coordinator, printer_id, description.key)
        self.entity_description = description

    @property
    def is_on(self) -> bool:
        return self.entity_description.value(self.printer)


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry,
                            async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        new = []
        for p in (coordinator.data or {}).get("printers") or []:
            for d in BINARY_SENSORS:
                uid = f"{p['id']}/{d.key}"
                if uid not in known:
                    known.add(uid)
                    new.append(PrinterBinarySensor(coordinator, p["id"], d))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
