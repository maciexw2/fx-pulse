local Resources = {}

local self = GetCurrentResourceName()
local actions = {
    start = { state = 'stopped', run = StartResource },
    stop = { state = 'started', run = StopResource },
    restart = {
        state = 'started',
        run = function(name)
            if not StopResource(name) then return false, 'Could not stop the resource.' end
            if not StartResource(name) then return false, 'Resource stopped but failed to start.' end
            return true
        end
    }
}

function Resources.new(config)
    local function isProtected(name)
        return name == self or config.protectedResources[name] == true
    end

    local function list()
        local rows = {}
        for index = 0, GetNumResources() - 1 do
            local name = GetResourceByFindIndex(index)
            if name then
                rows[#rows + 1] = {
                    name = name,
                    state = GetResourceState(name),
                    protected = isProtected(name)
                }
            end
        end
        table.sort(rows, function(a, b) return a.name < b.name end)
        return rows
    end

    local function change(payload)
        local name, action = payload.name, actions[payload.action]
        if type(name) ~= 'string' or #name > 128 or not action then
            return { ok = false, message = 'Invalid resource action.' }
        end
        if isProtected(name) then
            return { ok = false, message = 'This resource is protected.' }
        end
        local state = GetResourceState(name)
        if state ~= action.state and not (payload.action == 'start' and state == 'uninitialized') then
            return { ok = false, message = 'Resource state changed. Refresh and try again.', resources = list() }
        end

        local ok, message = action.run(name)
        return { ok = ok == true, message = message or (not ok and 'Resource rejected the action.' or nil), resources = list() }
    end

    return { list = list, change = change }
end

return Resources
