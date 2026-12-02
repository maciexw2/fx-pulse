local Profiler = {}

local pools = {
    { name = 'CVehicle', kind = 'vehicle' },
    { name = 'CPed', kind = 'ped' },
    { name = 'CObject', kind = 'object' }
}

local function modelName(entity, kind, hash)
    local name = GetEntityArchetypeName(entity)
    if name and name ~= '' and name ~= 'NULL' then return name end
    if kind == 'vehicle' then
        name = GetDisplayNameFromVehicleModel(hash)
        if name and name ~= '' and name ~= 'CARNOTFOUND' and name ~= 'NULL' then return name end
    end
    return ('0x%08X'):format(hash)
end

function Profiler.scan(includeRows, radius)
    local counts, rows, byId = {}, {}, {}
    local ped = PlayerPedId()
    local origin = includeRows and GetEntityCoords(ped)
    for _, pool in ipairs(pools) do
        local entities = GetGamePool(pool.name)
        counts[pool.kind] = #entities
        if includeRows then
            for _, entity in ipairs(entities) do
                if entity ~= ped and DoesEntityExist(entity) then
                    local distance = #(GetEntityCoords(entity) - origin)
                    if not radius or distance <= radius then
                        local model = GetEntityModel(entity) & 0xffffffff
                        local netId = NetworkGetEntityIsNetworked(entity) and NetworkGetNetworkIdFromEntity(entity) or nil
                        if netId == 0 then netId = nil end
                        local id = ('%d:%08x:%d'):format(entity, model, netId or 0)
                        local script = GetEntityScript(entity)
                        local row = {
                            id = id,
                            kind = pool.kind,
                            name = modelName(entity, pool.kind, model),
                            hash = ('0x%08X'):format(model),
                            script = type(script) == 'string' and script ~= '' and script ~= 'NULL' and script or 'Unknown',
                            distance = distance,
                            netId = netId or nil
                        }
                        rows[#rows + 1] = row
                        byId[id] = { entity = entity, model = model, netId = netId or nil, row = row }
                    end
                end
            end
        end
    end
    return counts, rows, byId
end

function Profiler.match(target)
    if not target or not DoesEntityExist(target.entity) then return false end
    if GetEntityModel(target.entity) & 0xffffffff ~= target.model then return false end
    local networked = NetworkGetEntityIsNetworked(target.entity)
    if target.netId then
        return networked and NetworkGetNetworkIdFromEntity(target.entity) == target.netId
    end
    return not networked
end

function Profiler.sample()
    local coords = GetEntityCoords(PlayerPedId())
    local area = GetNameOfZone(coords.x, coords.y, coords.z)
    local zone = GetLabelText(area)
    local frame = GetFrameTime()
    return {
        fps = frame > 0 and 1 / frame or 0,
        frameMs = frame * 1000,
        coords = { x = coords.x, y = coords.y, z = coords.z },
        zone = zone ~= 'NULL' and zone or area,
        streamingRequests = GetNumberOfStreamingRequests(),
        luaMemoryKiB = collectgarbage('count')
    }
end

return Profiler
