@echo off
cd /d "%~dp0"
echo Reviewing the 5 made-up invoices. This uses your Claude plan allowance.
node run.mjs
if errorlevel 1 goto end
start "" "results\latest-demo.html"
:end
pause
