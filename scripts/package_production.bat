@echo off
setlocal enabledelayedexpansion

echo ==============================================================================
echo   TUOI TRE VAN DUC - PRODUCTION PACKAGING SCRIPT
echo ==============================================================================
echo.

set ROOT_DIR=%~dp0..
set RELEASE_DIR=%ROOT_DIR%\release

echo [*] Cleaning old release directory...
if exist "%RELEASE_DIR%" rd /s /q "%RELEASE_DIR%"
mkdir "%RELEASE_DIR%"
mkdir "%RELEASE_DIR%\backend"
mkdir "%RELEASE_DIR%\frontend"

echo.
echo [*] STEP 1: Building Frontend (Vite + React)...
cd /d "%ROOT_DIR%\frontend"
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build failed with error code %errorlevel%!
    exit /b %errorlevel%
)

echo [*] Copying Frontend dist to release\frontend...
xcopy "%ROOT_DIR%\frontend\dist\*" "%RELEASE_DIR%\frontend\" /E /I /Y /Q

echo.
echo [*] STEP 2: Publishing Backend (.NET 8 Web API)...
cd /d "%ROOT_DIR%\backend\TuoitreVanDuc.Api"
dotnet publish -c Release -o "%RELEASE_DIR%\backend"
if %errorlevel% neq 0 (
    echo [ERROR] Backend publish failed with error code %errorlevel%!
    exit /b %errorlevel%
)

echo [*] Signing published DLL for Smart App Control compatibility...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$cert = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Select-Object -First 1; if ($cert) { Set-AuthenticodeSignature -FilePath '%RELEASE_DIR%\backend\TuoitreVanDuc.Api.dll' -Certificate $cert | Out-Null }"

echo.
echo [*] STEP 3: Integrating Frontend into Backend wwwroot (All-in-One)...
if not exist "%RELEASE_DIR%\backend\wwwroot" mkdir "%RELEASE_DIR%\backend\wwwroot"
xcopy "%ROOT_DIR%\frontend\dist\*" "%RELEASE_DIR%\backend\wwwroot\" /E /I /Y /Q

echo.
echo ==============================================================================
echo   [SUCCESS] PACKAGING COMPLETED SUCCESSFULLY!
echo ==============================================================================
echo Output location: %RELEASE_DIR%
echo   - release\backend  : Published Backend with embedded Frontend in wwwroot
echo   - release\frontend : Standalone Frontend dist (web.config, .htaccess, _redirects)
echo ==============================================================================
echo.
