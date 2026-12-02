fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'fx-pulse'
description 'In-game performance telemetry, entity radar, and resource controls'
version '1.0.0'

ui_page 'web/build/index.html'

files {
    'config.lua',
    'client/profiler.lua',
    'client/inspector.lua',
    'web/build/index.html',
    'web/build/**/*'
}

client_script 'client/main.lua'
server_script 'server/main.lua'
