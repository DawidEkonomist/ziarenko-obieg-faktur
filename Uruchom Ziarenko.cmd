@echo off
chcp 65001 >nul
rem Uruchamia caly projekt: n8n (zminimalizowane okno), Ksiege i strone rejestru
curl -s -m 2 http://127.0.0.1:5680/healthz | find "ok" >nul || start "n8n Ziarenko" /min cmd /c ""%~dp0n8n\start-ziarenko.cmd""
tasklist /fi "imagename eq KsiegaZiarenka.exe" | find "KsiegaZiarenka" >nul || start "" "%~dp0ksiega\KsiegaZiarenka.exe"
echo Czekam, az n8n wstanie (okolo minuty)...
:czekaj
curl -s -m 5 http://127.0.0.1:5680/webhook/ziarenko-rejestr | find "Rejestr faktur" >nul && goto gotowe
curl -s -m 5 http://127.0.0.1:5680/rest/settings | find "{" >nul && if not exist "%~dp0n8n\dane\konto-testowe.json" node "%~dp0n8n\ustaw.mjs"
timeout /t 2 /nobreak >nul 2>nul || ping -n 3 127.0.0.1 >nul
goto czekaj
:gotowe
start "" http://localhost:5680/webhook/ziarenko-rejestr
start "" http://localhost:5680/form/ziarenko-faktura