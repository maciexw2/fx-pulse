local resource = GetCurrentResourceName()
local function loadModule(path)
    return assert(load(assert(LoadResourceFile(resource, path)), '@' .. resource .. '/' .. path))()
end

local config = loadModule('config.lua')
local resources = loadModule('server/resources.lua').new(config)
local lastRequests = {}

local function deleteNetworkEntity(src, data)
    local netId, model, entityType = data.netId, data.model, data.entityType
    if type(netId) ~= 'number' or netId % 1 ~= 0 or netId < 1 or netId > 65535
        or type(model) ~= 'number' or model % 1 ~= 0 or model < 0 or model > 0xffffffff
        or (entityType ~= 1 and entityType ~= 2 and entityType ~= 3) then
        return { ok = false, message = 'Invalid entity.' }
    end
    if GetConvar('onesync', 'off') == 'off' then
        return { ok = false, message = 'Networked deletion requires OneSync.' }
    end
    local entity, ped = NetworkGetEntityFromNetworkId(netId), GetPlayerPed(src)
    if entity == 0 or ped == 0 or not DoesEntityExist(entity)
        or GetEntityType(entity) ~= entityType or GetEntityModel(entity) & 0xffffffff ~= model then
        return { ok = false, message = 'Entity is no longer available.' }
    end
    if GetEntityRoutingBucket(entity) ~= GetPlayerRoutingBucket(src)
        or #(GetEntityCoords(entity) - GetEntityCoords(ped)) > config.deleteRadius then
        return { ok = false, message = 'Entity is outside the deletion range.' }
    end

    if entityType == 1 or entityType == 2 then
        for _, player in ipairs(GetPlayers()) do
            local playerPed = GetPlayerPed(player)
            if playerPed ~= 0 and (entity == playerPed
                or (entityType == 2 and GetVehiclePedIsIn(playerPed, false) == entity)) then
                return { ok = false, message = 'Player peds and vehicles carrying players are protected.' }
            end
        end
    end

    DeleteEntity(entity)
    if DoesEntityExist(entity) then
        return { ok = false, message = 'The server could not remove this entity.' }
    end
    return { ok = true }
end

local handlers = {
    open = function() return { ok = true } end,
    resources = function() return { ok = true, resources = resources.list() } end,
    resourceAction = function(_, data) return resources.change(data) end,
    teleport = function() return { ok = true } end,
    deleteLocal = function() return { ok = true } end,
    deleteNetwork = deleteNetworkEntity
}
local cooldown = { open = 250, resources = 350, resourceAction = 900, teleport = 500, deleteLocal = 650, deleteNetwork = 650 }

RegisterNetEvent('fx-pulse:request', function(id, action, data)
    local src = source
    if src <= 0 or type(id) ~= 'number' or id % 1 ~= 0 or id < 1 or id > 0x7fffffff
        or type(action) ~= 'string' or not handlers[action] or type(data) ~= 'table' then return end

    local function reply(result)
        TriggerClientEvent('fx-pulse:reply', src, id, result)
    end

    local now = GetGameTimer()
    local requests = lastRequests[src] or {}
    lastRequests[src] = requests
    if requests[action] and now - requests[action] < cooldown[action] then
        return reply({ ok = false, message = 'Try again in a moment.' })
    end
    requests[action] = now

    if not IsPlayerAceAllowed(src, 'command.fxpulse') then
        return reply({ ok = false, message = 'FX Pulse requires command.fxpulse ACE access.' })
    end

    local ok, result = pcall(handlers[action], src, data)
    if not ok then
        print(('[fx-pulse] %s request failed for player %d: %s'):format(action, src, result))
        return reply({ ok = false, message = 'The server could not complete the request.' })
    end
    if result.ok and (action == 'resourceAction' or action == 'deleteNetwork' or action == 'deleteLocal') then
        local target = action == 'resourceAction' and ('%s %q'):format(data.action, data.name)
            or (action == 'deleteNetwork' and ('network ID %d'):format(data.netId) or 'local entity permission')
        print(('[fx-pulse] Player %d: %s'):format(src, target))
    end
    reply(result)
end)

AddEventHandler('playerDropped', function()
    lastRequests[source] = nil
end)
