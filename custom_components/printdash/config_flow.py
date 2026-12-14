"""Setup of 3D-PrintDash: found automatically on Home Assistant OS, or address and key by hand."""
from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.const import CONF_HOST, CONF_PORT
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import TextSelector, TextSelectorConfig, TextSelectorType
from homeassistant.helpers.service_info.hassio import HassioServiceInfo

from .api import PrintDashApi, PrintDashAuthError, PrintDashError
from .const import API_VERSION, CONF_TOKEN, DEFAULT_PORT, DOMAIN


# the key can stop prints and switch plugs: hidden while typing
KEY_SELECTOR = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))


class PrintDashConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    def __init__(self) -> None:
        self._discovered: dict[str, Any] = {}

    async def _check(self, data: Mapping[str, Any]) -> tuple[dict[str, Any] | None, str | None]:
        """Ask 3D-PrintDash for its summary. Returns (summary, error key)."""
        api = PrintDashApi(async_get_clientsession(self.hass), data[CONF_HOST], data[CONF_PORT], data[CONF_TOKEN])
        try:
            summary = await api.summary()
        except PrintDashAuthError:
            return None, "invalid_auth"
        except PrintDashError:
            return None, "cannot_connect"
        if not isinstance(summary, dict) or int(summary.get("api") or 0) < API_VERSION:
            return None, "too_old"
        return summary, None

    def _title(self, summary: dict[str, Any]) -> str:
        return "3D-PrintDash"

    # -- by hand ----------------------------------------------------------------------
    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            summary, error = await self._check(user_input)
            if error:
                errors["base"] = error
            else:
                await self.async_set_unique_id(summary.get("instance") or f"{user_input[CONF_HOST]}:{user_input[CONF_PORT]}")
                self._abort_if_unique_id_configured(updates=user_input)
                return self.async_create_entry(title=self._title(summary), data=user_input)
        schema = vol.Schema({
            vol.Required(CONF_HOST, default=(user_input or {}).get(CONF_HOST, "")): str,
            vol.Required(CONF_PORT, default=(user_input or {}).get(CONF_PORT, DEFAULT_PORT)): int,
            vol.Required(CONF_TOKEN): KEY_SELECTOR,
        })
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    # -- found automatically (Home Assistant OS) --------------------------------------
    async def async_step_hassio(self, discovery_info: HassioServiceInfo) -> ConfigFlowResult:
        cfg = discovery_info.config
        data = {CONF_HOST: cfg.get("host"), CONF_PORT: int(cfg.get("port") or DEFAULT_PORT), CONF_TOKEN: cfg.get("token") or ""}
        summary, error = await self._check(data)
        if error:
            return self.async_abort(reason=error)
        await self.async_set_unique_id(summary.get("instance") or discovery_info.slug)
        self._abort_if_unique_id_configured(updates=data)
        self._discovered = {"data": data, "title": self._title(summary)}
        return await self.async_step_hassio_confirm()

    async def async_step_hassio_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(title=self._discovered["title"], data=self._discovered["data"])
        return self.async_show_form(step_id="hassio_confirm")

    # -- new key (after "New key" in 3D-PrintDash) --------------------------------------
    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        entry = self._get_reauth_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            data = {**entry.data, CONF_TOKEN: user_input[CONF_TOKEN]}
            _, error = await self._check(data)
            if error:
                errors["base"] = error
            else:
                return self.async_update_reload_and_abort(entry, data=data)
        return self.async_show_form(step_id="reauth_confirm", data_schema=vol.Schema({vol.Required(CONF_TOKEN): KEY_SELECTOR}),
                                    errors=errors)
