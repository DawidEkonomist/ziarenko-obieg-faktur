@echo off
rem n8n projektu Ziarenko: osobne dane, tylko ten komputer, port 5680
set "TU=%~dp0"
if not defined N8N_KAT set "N8N_KAT=%USERPROFILE%\n8n"
if not defined N8N_USER_FOLDER set "N8N_USER_FOLDER=%TU%dane"
if not defined N8N_PORT set "N8N_PORT=5680"
if not defined N8N_RESTRICT_FILE_ACCESS_TO set "N8N_RESTRICT_FILE_ACCESS_TO=%TU%..\wymiana"
rem 5679 to domyslny port pomocniczy n8n, dlatego tu 5681
if not defined N8N_RUNNERS_BROKER_PORT set "N8N_RUNNERS_BROKER_PORT=5681"
set "N8N_HOST=localhost"
set "N8N_LISTEN_ADDRESS=127.0.0.1"
set "GENERIC_TIMEZONE=Europe/Warsaw"
set "TZ=Europe/Warsaw"
set "N8N_DIAGNOSTICS_ENABLED=false"
set "N8N_VERSION_NOTIFICATIONS_ENABLED=false"
set "N8N_TEMPLATES_ENABLED=false"
set "N8N_PERSONALIZATION_ENABLED=false"
rem jedna faktura naraz: dwie takie same wyslane jednoczesnie nie przejda obie
set "N8N_CONCURRENCY_PRODUCTION_LIMIT=1"
node "%N8N_KAT%\node_modules\n8n\bin\n8n" start
