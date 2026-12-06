"""Sensors per printer (status, progress, time left, temperatures …) and of the filament inventory."""
from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE, UnitOfPower, UnitOfTemperature, UnitOfTime
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import PrintDashConfigEntry
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity, PrintDashHubEntity

STATES = ["off", "offline", "idle", "preparing", "printing", "paused", "finished", "failed", "cancelled", "error"]


def _status(p: dict[str, Any]) -> str | None:
    if p.get("power_on") is False:
        return "off"
    if not p.get("online"):
        return "offline"
    s = p.get("state")
    return s if s in STATES else None


def _finish(p: dict[str, Any]) -> datetime | None:
    rem = p.get("remaining_s")
    if p.get("state") not in ("printing", "paused") or rem is None:
        return None
    # rounded to the minute, so the state does not change on every update
    return (dt_util.utcnow() + timedelta(seconds=int(rem))).replace(second=0, microsecond=0)


@dataclass(frozen=True, kw_only=True)
class PrinterSensorDescription(SensorEntityDescription):
    value: Callable[[dict[str, Any]], Any]
    attrs: Callable[[dict[str, Any]], dict[str, Any]] | None = None


PRINTER_SENSORS: tuple[PrinterSensorDescription, ...] = (
    PrinterSensorDescription(key="status", translation_key="status", device_class=SensorDeviceClass.ENUM,
                             options=STATES, value=_status,
                             attrs=lambda p: {"error": p.get("error")} if p.get("error") else {}),
    PrinterSensorDescription(key="progress", translation_key="progress", native_unit_of_measurement=PERCENTAGE,
                             state_class=SensorStateClass.MEASUREMENT,
                             value=lambda p: p.get("progress") if p.get("state") in ("printing", "paused", "finished") else None),
    PrinterSensorDescription(key="remaining", translation_key="remaining", device_class=SensorDeviceClass.DURATION,
                             native_unit_of_measurement=UnitOfTime.MINUTES, suggested_display_precision=0,
                             value=lambda p: round(p["remaining_s"] / 60) if p.get("remaining_s") is not None
                             and p.get("state") in ("printing", "paused") else None),
    PrinterSensorDescription(key="finish", translation_key="finish", device_class=SensorDeviceClass.TIMESTAMP,
                             value=_finish),
    PrinterSensorDescription(key="layer", translation_key="layer", value=lambda p: p.get("layer")
                             if p.get("state") in ("printing", "paused") else None,
                             attrs=lambda p: {"total_layers": p.get("total_layers")}),
    PrinterSensorDescription(key="file", translation_key="file",
                             value=lambda p: (p.get("file_label") or p.get("file") or None) and str(p.get("file_label") or p.get("file"))[:255],
                             attrs=lambda p: {"file": p.get("file")} if p.get("file") else {}),
    PrinterSensorDescription(key="power", translation_key="power", device_class=SensorDeviceClass.POWER,
                             native_unit_of_measurement=UnitOfPower.WATT, state_class=SensorStateClass.MEASUREMENT,
                             value=lambda p: p.get("power_w")),
)


class PrinterSensor(PrintDashEntity, SensorEntity):
    entity_description: PrinterSensorDescription

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, description: PrinterSensorDescription) -> None:
        super().__init__(coordinator, printer_id, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> Any:
        return self.entity_description.value(self.printer)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        fn = self.entity_description.attrs
        return fn(self.printer) if fn else None


class TemperatureSensor(PrintDashEntity, SensorEntity):
    """One sensor per heater the printer reports (nozzle T0…, bed, chamber)."""

    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_suggested_display_precision = 0

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, name: str) -> None:
        super().__init__(coordinator, printer_id, f"temp_{name.lower()}")
        self._heater = name
        low = name.lower()
        if low in ("bed", "chamber", "nozzle"):
            self._attr_translation_key = f"temp_{low}"
        else:
            self._attr_translation_key = "temp_tool"
            self._attr_translation_placeholders = {"tool": name}

    def _t(self) -> dict[str, Any]:
        return next((t for t in self.printer.get("temperatures") or [] if t.get("name") == self._heater), {})

    @property
    def native_value(self) -> float | None:
        return self._t().get("current")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        t = self._t()
        return {"target": t.get("target"), "active": t.get("active")}


class AmsSensor(PrintDashEntity, SensorEntity):
    """Humidity and temperature of an AMS / filament box."""

    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, index: int, kind: str) -> None:
        super().__init__(coordinator, printer_id, f"ams{index}_{kind}")
        self._index, self._kind = index, kind
        self._attr_translation_key = f"ams_{kind}"
        self._attr_translation_placeholders = {"ams": str(index + 1)}
        if kind == "humidity":
            self._attr_device_class = SensorDeviceClass.HUMIDITY
            self._attr_native_unit_of_measurement = PERCENTAGE
        else:
            self._attr_device_class = SensorDeviceClass.TEMPERATURE
            self._attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS

    @property
    def native_value(self) -> float | None:
        ams = self.printer.get("ams") or []
        return ams[self._index].get(self._kind) if self._index < len(ams) else None


class FilamentSlotSensor(PrintDashEntity, SensorEntity):
    """Material in one AMS / box slot or toolhead; colour and fill level as attributes."""

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, slot: str) -> None:
        super().__init__(coordinator, printer_id, f"slot_{slot}")
        self._slot = slot
        self._attr_translation_key = "slot"
        self._attr_translation_placeholders = {"slot": slot}

    def _f(self) -> dict[str, Any]:
        return next((f for f in self.printer.get("filaments") or [] if str(f.get("slot")) == self._slot), {})

    @property
    def native_value(self) -> str | None:
        return self._f().get("material")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        f = self._f()
        return {"color": f.get("color"), "vendor": f.get("vendor"), "remain": f.get("remain"), "active": f.get("active")}


DRYER_STATES = ["idle", "drying", "paused", "offline"]


class DryerSensor(PrintDashEntity, SensorEntity):
    """One chamber of a filament dryer at the printer (e.g. Flashforge VDS): state, temperature, humidity, time left."""

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, chamber: str, kind: str) -> None:
        super().__init__(coordinator, printer_id, f"dryer_{chamber}_{kind}")
        self._chamber, self._kind = chamber, kind
        self._attr_translation_key = f"dryer_{kind}"
        self._attr_translation_placeholders = {"chamber": chamber}
        if kind == "state":
            self._attr_device_class = SensorDeviceClass.ENUM
            self._attr_options = DRYER_STATES
        elif kind == "temperature":
            self._attr_device_class = SensorDeviceClass.TEMPERATURE
            self._attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
            self._attr_state_class = SensorStateClass.MEASUREMENT
        elif kind == "humidity":
            self._attr_device_class = SensorDeviceClass.HUMIDITY
            self._attr_native_unit_of_measurement = PERCENTAGE
            self._attr_state_class = SensorStateClass.MEASUREMENT
        else:
            self._attr_device_class = SensorDeviceClass.DURATION
            self._attr_native_unit_of_measurement = UnitOfTime.MINUTES

    def _c(self) -> dict[str, Any]:
        return next((c for c in self.printer.get("dryer") or [] if str(c.get("id")) == self._chamber), {})

    @property
    def native_value(self) -> Any:
        c = self._c()
        if self._kind == "state":
            return c.get("state") if c.get("state") in DRYER_STATES else None
        return c.get({"temperature": "temperature", "humidity": "humidity", "remaining": "remaining_min"}[self._kind])


@dataclass(frozen=True, kw_only=True)
class HubSensorDescription(SensorEntityDescription):
    value: Callable[[dict[str, Any]], Any]


HUB_SENSORS: tuple[HubSensorDescription, ...] = (
    HubSensorDescription(key="spools", translation_key="spools", state_class=SensorStateClass.MEASUREMENT,
                         value=lambda f: f.get("spools")),
    HubSensorDescription(key="spools_low", translation_key="spools_low", state_class=SensorStateClass.MEASUREMENT,
                         value=lambda f: f.get("low")),
    HubSensorDescription(key="filament_kg", translation_key="filament_kg", native_unit_of_measurement="kg",
                         state_class=SensorStateClass.MEASUREMENT, suggested_display_precision=1,
                         value=lambda f: f.get("kg")),
)


class HubSensor(PrintDashHubEntity, SensorEntity):
    entity_description: HubSensorDescription

    def __init__(self, coordinator: PrintDashCoordinator, description: HubSensorDescription) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> Any:
        return self.entity_description.value((self.coordinator.data or {}).get("filament") or {})


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry,
                            async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        """Printers, heaters, AMS units and slots that appear later get their entities too."""
        new: list[SensorEntity] = []

        def add(uid: str, make: Callable[[], SensorEntity]) -> None:
            if uid not in known:
                known.add(uid)
                new.append(make())

        if "hub" not in known:
            known.add("hub")
            new += [HubSensor(coordinator, d) for d in HUB_SENSORS]
        for p in (coordinator.data or {}).get("printers") or []:
            pid = p["id"]
            for d in PRINTER_SENSORS:
                add(f"{pid}/{d.key}", lambda d=d: PrinterSensor(coordinator, pid, d))
            for t in p.get("temperatures") or []:
                if t.get("name"):
                    add(f"{pid}/t/{t['name']}", lambda n=t["name"]: TemperatureSensor(coordinator, pid, n))
            for i, a in enumerate(p.get("ams") or []):
                for kind in ("humidity", "temperature"):
                    if a.get(kind) is not None:
                        add(f"{pid}/ams{i}/{kind}", lambda i=i, kind=kind: AmsSensor(coordinator, pid, i, kind))
            for f in p.get("filaments") or []:
                if f.get("slot") is not None:
                    add(f"{pid}/slot/{f['slot']}", lambda s=str(f["slot"]): FilamentSlotSensor(coordinator, pid, s))
            for c in p.get("dryer") or []:
                if c.get("id") is not None:
                    for kind in ("state", "temperature", "humidity", "remaining"):
                        add(f"{pid}/dryer/{c['id']}/{kind}",
                            lambda ch=str(c["id"]), kind=kind: DryerSensor(coordinator, pid, ch, kind))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
