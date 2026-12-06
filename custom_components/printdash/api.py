"""Small client for the interface of 3D-PrintDash (/api/ha/v1)."""
from __future__ import annotations

import json
from typing import Any

import aiohttp


class PrintDashError(Exception):
    """3D-PrintDash not reachable or answered with an error."""


class PrintDashAuthError(PrintDashError):
    """Wrong or missing key."""


class PrintDashApi:
    def __init__(self, session: aiohttp.ClientSession, host: str, port: int, token: str) -> None:
        self._session = session
        self._base = f"http://{host}:{port}"
        self._headers = {"Authorization": f"Bearer {token}"}

    @property
    def base_url(self) -> str:
        return self._base

    async def _request(self, method: str, path: str, **kwargs: Any) -> Any:
        try:
            async with self._session.request(
                method, f"{self._base}{path}", headers=self._headers,
                timeout=aiohttp.ClientTimeout(total=10), **kwargs
            ) as resp:
                if resp.status == 401:
                    raise PrintDashAuthError("invalid key")
                if resp.status >= 400:
                    text = (await resp.text())[:300]
                    try:  # 3D-PrintDash explains refusals in "detail" (e.g. switching off while printing)
                        text = json.loads(text).get("detail") or text
                    except (ValueError, AttributeError):
                        pass
                    raise PrintDashError(text)
                if resp.content_type == "application/json":
                    return await resp.json()
                return await resp.read()
        except (aiohttp.ClientError, TimeoutError) as err:
            raise PrintDashError(str(err) or type(err).__name__) from err

    async def summary(self) -> dict[str, Any]:
        return await self._request("GET", "/api/ha/v1/summary")

    @property
    def headers(self) -> dict[str, str]:
        return self._headers

    def url(self, path: str) -> str:
        return f"{self._base}{path}"

    async def image(self, path: str) -> bytes | None:
        """A picture (camera snapshot, preview); None if there is none right now."""
        try:
            data = await self._request("GET", path)
        except PrintDashError:
            return None
        return data if isinstance(data, bytes) and data else None

    async def command(self, printer_id: str, action: str) -> None:
        await self._request("POST", f"/api/printers/{printer_id}/command", json={"action": action})

    async def power(self, printer_id: str, on: bool) -> None:
        """Socket of the printer. 3D-PrintDash refuses to switch off while it prints."""
        await self._request("POST", f"/api/printers/{printer_id}/power", json={"on": on})
