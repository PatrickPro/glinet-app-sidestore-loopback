local rpc = require "oui.rpc"
local uci = require "uci"

local app = {}
local config = "sidestore_loopback"
local section = "main"

local function valid_ipv4(address)
    if type(address) ~= "string" or #address > 15 then
        return false
    end
    local a, b, c, d = address:match("^(%d+)%.(%d+)%.(%d+)%.(%d+)$")
    if not a then
        return false
    end
    for _, octet in ipairs({a, b, c, d}) do
        local value = tonumber(octet)
        if value > 255 or tostring(value) ~= octet then
            return false
        end
    end
    return true
end

local function valid_interfaces(interfaces)
    if type(interfaces) ~= "table" or #interfaces < 1 or #interfaces > 16 then
        return false
    end
    for key, name in pairs(interfaces) do
        if type(key) ~= "number" or key % 1 ~= 0 or key < 1 or key > #interfaces
            or type(name) ~= "string" or #name > 15 or not name:match("^[a-zA-Z0-9_.:%-]+$") then
            return false
        end
    end
    for index = 1, #interfaces do
        if not interfaces[index] then
            return false
        end
    end
    return true
end

function app.get_config()
    local settings = uci.cursor():get_all(config, section) or {}
    local interfaces = settings.iface
    if type(interfaces) == "string" then
        interfaces = {interfaces}
    elseif type(interfaces) ~= "table" or #interfaces == 0 then
        interfaces = {"br-lan"}
    end
    return {
        enabled = settings.enabled == "1" or settings.enabled == "true"
            or settings.enabled == "yes" or settings.enabled == "on" or settings.enabled == "enabled",
        target_ip = settings.target_ip or "10.7.0.1",
        interfaces = interfaces
    }
end

function app.set_config(params)
    if type(params) ~= "table" or type(params.enabled) ~= "boolean"
        or not valid_ipv4(params.target_ip) or not valid_interfaces(params.interfaces) then
        return rpc.ERROR_CODE_INVALID_PARAMS
    end

    local cursor = uci.cursor()
    if not cursor:set(config, section, "enabled", params.enabled and "1" or "0")
        or not cursor:set(config, section, "target_ip", params.target_ip)
        or not cursor:set(config, section, "iface", params.interfaces)
        or not cursor:commit(config) then
        return {applied = false, message = "Could not save settings."}
    end

    local process = ngx.pipe.spawn({"/etc/init.d/sidestore-loopback", "reload"})
    if not process or not process:wait() then
        return {applied = false, message = "Settings saved, but the loopback rule could not be applied."}
    end
    return {applied = true}
end

return app
