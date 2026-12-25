@echo off
rem Quita la impresion directa de esta PC. El boton Imprimir volvera a abrir la ventana del navegador.
taskkill /im ImpresionDirecta.exe /f >nul 2>nul
timeout /t 1 /nobreak >nul
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v PizzeriaImpresionDirecta /f >nul 2>nul
rmdir /s /q "%LOCALAPPDATA%\PizzeriaGabriel" 2>nul
echo Impresion directa quitada.
pause
