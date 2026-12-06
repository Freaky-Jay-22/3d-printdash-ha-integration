"""Cameras through 3D-PrintDash: the printer's own camera, external cameras assigned to a printer
(on that printer's device) and external cameras without a printer (on the 3D-PrintDash device)."""
from __future__ import annotations

from typing import Any

from aiohttp import web

from homeassistant.components.camera import Camera
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_aiohttp_proxy_web, async_get_clientsession
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PrintDashConfigEntry
from .coordinator import PrintDashCoordinator
from .entity import PrintDashEntity, PrintDashHubEntity


class _StreamCamera(Camera):
    """Snapshot and MJPEG live stream of one camera of 3D-PrintDash."""

    _attr_frame_interval = 0.5
    coordinator: PrintDashCoordinator
    _cam_id: str

    def _present(self) -> bool:
        raise NotImplementedError

    async def async_camera_image(self, width: int | None = None, height: int | None = None) -> bytes | None:
        if not self._present():
            return None
        return await self.coordinator.api.image(f"/api/camera/{self._cam_id}/snapshot.jpg")

    async def handle_async_mjpeg_stream(self, request: web.Request) -> web.StreamResponse | None:
        if not self._present():
            return None
        api = self.coordinator.api
        stream = async_get_clientsession(self.hass).get(api.url(f"/api/camera/{self._cam_id}/stream.mjpg"),
                                                        headers=api.headers)
        return await async_aiohttp_proxy_web(self.hass, request, stream)


def _ids(cams: list[Any]) -> list[str]:
    return [c["id"] if isinstance(c, dict) else c for c in cams]


class PrinterCamera(PrintDashEntity, _StreamCamera):
    """A camera of one printer. The first one is called "Camera", others carry their own name."""

    def __init__(self, coordinator: PrintDashCoordinator, printer_id: str, cam: dict[str, Any], main: bool) -> None:
        PrintDashEntity.__init__(self, coordinator, printer_id, "camera" if main else f"camera_{cam['id']}")
        _StreamCamera.__init__(self)
        self._cam_id = cam["id"]
        if main:
            self._attr_translation_key = "camera"
        else:
            self._attr_translation_key = "camera_extra"
            self._attr_name = cam.get("name") or cam["id"]

    def _present(self) -> bool:
        return self._cam_id in _ids(self.printer.get("cameras") or [])

    @property
    def available(self) -> bool:
        return super().available and self._present() and bool(self.printer.get("online"))


class HubCamera(PrintDashHubEntity, _StreamCamera):
    """External camera that belongs to no printer (e.g. a room camera)."""

    _attr_translation_key = "camera_extra"

    def __init__(self, coordinator: PrintDashCoordinator, cam: dict[str, Any]) -> None:
        PrintDashHubEntity.__init__(self, coordinator, f"camera_{cam['id']}")
        _StreamCamera.__init__(self)
        self._cam_id = cam["id"]
        self._attr_name = cam.get("name") or cam["id"]

    def _present(self) -> bool:
        return self._cam_id in _ids((self.coordinator.data or {}).get("cameras") or [])

    @property
    def available(self) -> bool:
        return super().available and self._present()


async def async_setup_entry(hass: HomeAssistant, entry: PrintDashConfigEntry,
                            async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        data = coordinator.data or {}
        new: list[Camera] = []
        for p in data.get("printers") or []:
            for i, cam in enumerate(p.get("cameras") or []):
                if not isinstance(cam, dict):  # older 3D-PrintDash: only ids
                    cam = {"id": cam, "name": cam}
                main = i == 0
                key = f"{p['id']}/{'main' if main else cam['id']}"
                if key not in known:
                    known.add(key)
                    new.append(PrinterCamera(coordinator, p["id"], cam, main))
        for cam in data.get("cameras") or []:
            key = f"hub/{cam['id']}"
            if key not in known:
                known.add(key)
                new.append(HubCamera(coordinator, cam))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))
