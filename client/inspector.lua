local Inspector = {}

local function label(x, y, z, text, offset, scale)
    local visible, sx, sy = GetScreenCoordFromWorldCoord(x, y, z)
    if not visible then return end
    SetTextScale(0.0, scale)
    SetTextFont(0)
    SetTextCentre(true)
    SetTextColour(236, 245, 242, 255)
    SetTextOutline()
    BeginTextCommandDisplayText('STRING')
    AddTextComponentSubstringPlayerName(text:gsub('~', ''):sub(1, 100))
    EndTextCommandDisplayText(sx, sy + offset)
end

function Inspector.new(matches, onLost)
    local active
    local inspector = {}

    function inspector.stop()
        active = nil
    end

    function inspector.start(target)
        active = { target = target }
        local selection = active
        CreateThread(function()
            while active == selection do
                if not matches(target) then
                    active = nil
                    onLost()
                    break
                end
                local point = GetEntityCoords(target.entity)
                local player = GetEntityCoords(PlayerPedId())
                DrawLine(player.x, player.y, player.z + 0.4, point.x, point.y, point.z, 163, 209, 195, 190)
                DrawMarker(28, point.x, point.y, point.z + 0.8, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
                    0.20, 0.20, 0.20, 163, 209, 195, 205, false, false, 2, false, nil, nil, false)
                label(point.x, point.y, point.z + 1.15, target.row.name, -0.02, 0.33)
                label(point.x, point.y, point.z + 1.15, target.row.script, 0.0, 0.27)
                Wait(0)
            end
        end)
    end

    return inspector
end

return Inspector
