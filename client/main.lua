local resource = GetCurrentResourceName()
local function loadModule(path)
    return assert(load(assert(LoadResourceFile(resource, path)), '@' .. resource .. '/' .. path))()
end

local config = loadModule('config.lua')
local profiler = loadModule('client/profiler.lua')
local open, opening, keepInput, inspecting = false, false, false, false
local page, generation, inputGeneration = 'overview', 0, 0
local nextRequest, pending = 0, {}
local targets = {}
local pages = { overview = true, entities = true, resources = true }
local types = { ped = 1, vehicle = 2, object = 3 }

local function emit(action, data)
    SendNUIMessage({ action = action, data = data })
end

local inspector = loadModule('client/inspector.lua').new(profiler.match, function()
    inspecting = false
    emit('inspectionEnded', 'The entity left your stream.')
end)

local function request(action, data, callback)
    nextRequest = nextRequest % 0x7fffffff + 1
    local id = nextRequest
    pending[id] = callback
    TriggerServerEvent('fx-pulse:request', id, action, data)
    SetTimeout(5000, function()
        if pending[id] ~= callback then return end
        pending[id] = nil
        callback({ ok = false, message = 'The server did not respond.' })
    end)
end

RegisterNetEvent('fx-pulse:reply', function(id, result)
    if source ~= 65535 then return end
    local callback = pending[id]
    if not callback then return end
    pending[id] = nil
    callback(result)
end)

local blockedControls = { 1, 2, 24, 25, 68, 69, 70, 91, 92, 140, 141, 142, 257, 263, 264, 199, 200 }
local function setKeepInput(enabled)
    keepInput = enabled
    SetNuiFocusKeepInput(enabled)
    inputGeneration = inputGeneration + 1
    local current = inputGeneration
    if not enabled then return end
    CreateThread(function()
        while open and keepInput and inputGeneration == current do
            DisablePlayerFiring(PlayerId(), true)
            for _, control in ipairs(blockedControls) do DisableControlAction(0, control, true) end
            Wait(0)
        end
    end)
end

local function close()
    open, opening, inspecting = false, false, false
    generation = generation + 1
    targets = {}
    inspector.stop()
    setKeepInput(false)
    SetNuiFocus(false, false)
    emit('visibility', false)
end

local function startSampling()
    generation = generation + 1
    local current = generation
    SetTimeout(0, function()
        local elapsed = config.poolScanInterval
        local counts
        while open and generation == current do
            if not inspecting and elapsed >= config.poolScanInterval then
                if page == 'entities' then
                    local rows
                    counts, rows, targets = profiler.scan(true)
                    emit('entities', rows)
                elseif page == 'overview' then
                    counts = profiler.scan(false)
                end
                elapsed = 0
            end
            local sample = profiler.sample()
            sample.counts = counts
            emit('telemetry', sample)
            local interval = inspecting and config.telemetryInterval or math.min(config.telemetryInterval, config.poolScanInterval)
            Wait(interval)
            elapsed = elapsed + interval
        end
    end)
end

RegisterCommand(config.command, function()
    if open then return close() end
    if opening then return end
    opening = true
    local current = generation
    request('open', {}, function(result)
        if current ~= generation then return end
        opening = false
        if not result.ok then
            BeginTextCommandThefeedPost('STRING')
            AddTextComponentSubstringPlayerName(result.message)
            EndTextCommandThefeedPostTicker(false, false)
            return
        end
        open, page = true, 'overview'
        SetNuiFocus(true, true)
        setKeepInput(false)
        emit('visibility', true)
        startSampling()
    end)
end, false)

RegisterKeyMapping(config.command, 'Open FX Pulse', 'keyboard', config.key)

RegisterNUICallback('ready', function(_, callback)
    callback({ ok = true, visible = open, reportRadius = config.reportRadius, deleteRadius = config.deleteRadius })
end)

RegisterNUICallback('close', function(_, callback)
    close()
    callback({ ok = true })
end)

local function register(name, handler)
    RegisterNUICallback(name, function(data, callback)
        if not open then return callback({ ok = false, message = 'FX Pulse is closed.' }) end
        handler(type(data) == 'table' and data or {}, callback)
    end)
end

register('tab', function(data, callback)
    if not pages[data.page] then return callback({ ok = false, message = 'Invalid tab.' }) end
    if page ~= data.page then
        page = data.page
        targets = {}
        startSampling()
    end
    callback({ ok = true })
end)

register('keepInput', function(data, callback)
    setKeepInput(data.enabled == true)
    callback({ ok = true })
end)

register('resources', function(_, callback) request('resources', {}, callback) end)
register('resourceAction', function(data, callback) request('resourceAction', data, callback) end)
register('snapshot', function(_, callback)
    local counts, rows = profiler.scan(true, config.reportRadius)
    local sample = profiler.sample()
    sample.counts = counts
    callback({ ok = true, entities = rows, sample = sample, radius = config.reportRadius })
end)

register('stopInspection', function(_, callback)
    inspecting = false
    inspector.stop()
    startSampling()
    callback({ ok = true })
end)

local function inRange(target)
    return #(GetEntityCoords(target.entity) - GetEntityCoords(PlayerPedId())) <= config.deleteRadius
end

local function protectedLocally(target)
    if target.row.kind == 'ped' then return IsPedAPlayer(target.entity) end
    if target.row.kind == 'vehicle' then
        for _, player in ipairs(GetActivePlayers()) do
            if GetVehiclePedIsIn(GetPlayerPed(player), false) == target.entity then return true end
        end
    end
    return false
end

register('entityAction', function(data, callback)
    local target = targets[data.id]
    if not profiler.match(target) then return callback({ ok = false, message = 'Entity is no longer available.' }) end
    if data.action == 'inspect' then
        inspecting = true
        inspector.start(target)
        return callback({ ok = true })
    end
    if data.action ~= 'delete' and data.action ~= 'teleport' then
        return callback({ ok = false, message = 'Invalid entity action.' })
    end

    local current = generation
    local function available(result)
        if not result.ok then callback(result) return false end
        if not open or generation ~= current or not profiler.match(target) then
            callback({ ok = false, message = 'Entity is no longer available.' })
            return false
        end
        return true
    end

    if data.action == 'teleport' then
        return request('teleport', {}, function(result)
            if not available(result) then return end
            local ped = PlayerPedId()
            if IsPedInAnyVehicle(ped, false) then
                return callback({ ok = false, message = 'Exit your vehicle before teleporting.' })
            end
            local pos = GetOffsetFromEntityInWorldCoords(target.entity, 2.5, 0.0, 0.25)
            RequestCollisionAtCoord(pos.x, pos.y, pos.z)
            SetEntityCoords(ped, pos.x, pos.y, pos.z, false, false, false, false)
            callback({ ok = true })
        end)
    end

    if protectedLocally(target) or not inRange(target) then
        return callback({ ok = false, message = 'This entity is protected or outside the deletion range.' })
    end
    if target.netId then
        return request('deleteNetwork', {
            netId = target.netId, model = target.model, entityType = types[target.row.kind]
        }, callback)
    end
    request('deleteLocal', {}, function(result)
        if not available(result) then return end
        if protectedLocally(target) or not inRange(target) then
            return callback({ ok = false, message = 'This entity is protected or outside the deletion range.' })
        end
        SetEntityAsMissionEntity(target.entity, true, true)
        DeleteEntity(target.entity)
        local deleted = not DoesEntityExist(target.entity)
        callback({ ok = deleted, message = not deleted and 'The game could not remove this entity.' or nil })
    end)
end)

AddEventHandler('onClientResourceStop', function(stopped)
    if stopped == resource and open then close() end
end)
