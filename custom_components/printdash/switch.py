"""Light of the printer (where the printer has one) and its socket (where one is set up in 3D-PrintDash)."""
from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchDeviceClass, SwitchEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_call_later

from . import PrintDashConfigEntry
from .api import PrintDashError
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity


class _OptimisticSwitch(PrintDashEntity, SwitchEntity):
    """Shows the new state right away; the printer reports it only a moment later, so check again in 3 s."""

    _field = ""

    @property
    def is_on(self) -> bool | None:
        return self.printer.get(self._field)

    async def _send(self, on: bool) -> None:
        raise NotImplementedError

    async def _set(self, on: bool) -> None:
        try:
            await self._send(on)
        except PrintDashError as err:
            raise HomeAssistantError(str(err)) from err
        self.printer[self._field] = on
        self.async_write_ha_state()
        async_call_later(self.hass, 3, self._refresh_later)

    @callback
    def _refresh_later(self, _now) -> None:
        self.hass.async_create_task(self.coordinator.async_request_refresh())

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)


class PrinterLight(_OptimisticSwitch):
    _attr_translation_key = "light"
    _field = "light"

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str) -> None:
        super().__init__(coordinator, printer_id, "light")

    @property
    def available(self) -> bool:
        return super().available and bool(self.printer.get("online")) and self.printer.get("light") is not None

    async def _send(self, on: bool) -> None:
        await self.coordinator.api.command(self.printer_id, "light_on" if on else "light_off")


class PrinterPower(_OptimisticSwitch):
    """Socket of the printer. Switching off while it prints is refused by 3D-PrintDash."""

    _attr_translation_key = "power"
    _attr_device_class = SwitchDeviceClass.OUTLET
    _field = "power_on"

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str) -> None:
        super().__init__(coordinator, printer_id, "power")

    @property
    def available(self) -> bool:
        # also when the printer is off (then it is offline, of course)
        return super().available and self.printer.get("power_on") is not None

    async def _send(self, on: bool) -> None:
        await self.coordinator.api.power(self.printer_id, on)


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry,
                            async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        new: list[SwitchEntity] = []
        for p in (coordinator.data or {}).get("printers") or []:
            if p.get("light") is not None and f"{p['id']}_light" not in known:
                known.add(f"{p['id']}_light")
                new.append(PrinterLight(coordinator, p["id"]))
            if (p.get("has_power") or p.get("power_on") is not None) and f"{p['id']}_power" not in known:
                known.add(f"{p['id']}_power")
                new.append(PrinterPower(coordinator, p["id"]))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
