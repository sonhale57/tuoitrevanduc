@echo off
echo ==============================================================================
echo   TUOI TRE VAN DUC - KHOI DONG HE THONG (DEV)
echo ==============================================================================
echo.

set ROOT_DIR=%~dp0

echo [*] Dang khoi dong Backend (.NET 8 Web API tren port 5260)...
start "Backend - Tuoi Tre Van Duc" cmd /k "cd /d %ROOT_DIR%backend\TuoitreVanDuc.Api && dotnet bin\Debug\net8.0\TuoitreVanDuc.Api.dll --urls http://localhost:5260"

echo [*] Dang khoi dong Frontend (Vite tren port 5173)...
start "Frontend - Tuoi Tre Van Duc" cmd /k "cd /d %ROOT_DIR%frontend && npm run dev"

echo.
echo ==============================================================================
echo   [DA KHOI DONG THANH CONG]
echo   - Backend API  : http://localhost:5260
echo   - Swagger UI   : http://localhost:5260/swagger
echo   - Frontend Web : http://localhost:5173
echo ==============================================================================
pause
