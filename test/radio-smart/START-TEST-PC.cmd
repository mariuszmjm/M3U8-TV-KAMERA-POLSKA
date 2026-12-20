@echo off
cd /d "%~dp0..\.."
where py >nul 2>nul
if errorlevel 1 (
  echo Python 3 nie jest dostepny. Zainstaluj go lub uruchom inny lokalny serwer HTTP.
  pause
  exit /b 1
)
start "" "http://127.0.0.1:8766/test/radio-smart/test.html"
py -3 -m http.server 8766 --bind 127.0.0.1
