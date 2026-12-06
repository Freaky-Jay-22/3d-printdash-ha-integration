"""Common base: every printer of 3D-PrintDash is one device in Home Assistant."""
from __future__ import annotations

from typing import Any

from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN
from .coordinator import PrintDashCoordinator

MANUFACTURER = {"bambu": "Bambu Lab", "moonraker": "Klipper / Moonraker", "creality": "Creality", "elegoo": "Elegoo"}


def web_url(p: dict[str, Any]) -> str | None:
    """Web page of the printer (Fluidd, Mainsail, Bambuddy …) as set in 3D-PrintDash; only http(s) links."""
    url = str(p.get("web_url") or "").strip()
    return url if url.startswith(("http://", "https://")) else None


def hub_id(coordinator: PrintDashCoordinator) -> str:
    return (coordinator.data or {}).get("instance") or coordinator.config_entry.entry_id


class PrintDashEntity(CoordinatorEntity[PrintDashCoordinator]):
    """Entity of one printer."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, key: str) -> None:
        super().__init__(coordinator)
        self.printer_id = printer_id
        hub = hub_id(coordinator)
        p = coordinator.printer(printer_id) or {}
        self._attr_unique_id = f"{hub}_{printer_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, f"{hub}_{printer_id}")},
            name=p.get("name") or printer_id,
            manufacturer=MANUFACTURER.get(p.get("type"), p.get("type")),
            model=p.get("model") or None,
            via_device=(DOMAIN, hub),
            configuration_url=web_url(p),
        )

    @property
    def printer(self) -> dict[str, Any]:
        return self.coordinator.printer(self.printer_id) or {}

    @property
    def available(self) -> bool:
        # the printer was removed in 3D-PrintDash: entities become unavailable
        return super().available and bool(self.coordinator.printer(self.printer_id))


class PrintDashHubEntity(CoordinatorEntity[PrintDashCoordinator]):
    """Entity of 3D-PrintDash itself (e.g. the filament inventory)."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: PrintDashCoordinator, key: str) -> None:
        super().__init__(coordinator)
        hub = hub_id(coordinator)
        self._attr_unique_id = f"{hub}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, hub)},
            name="3D-PrintDash",
            manufacturer="3D-PrintDash",
            sw_version=(coordinator.data or {}).get("version"),
        )
