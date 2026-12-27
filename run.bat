@echo off
setlocal enabledelayedexpansion
:: ============================================================
:: WebDown - Electron Desktop App
:: ============================================================
:: Uso: run.bat [dev|build|electron|cli|python-test|install|clean|opendesign|sync|help]

title WebDown - Electron


:: Verificar Node
where node >nul 2>&1
if %errorlevel% neq 0 (echo [ERRO] Node.js nao encontrado & pause & exit /b 1)

set PYTHON=python
set PKG_MANAGER=npm
where pnpm >nul 2>&1 && set PKG_MANAGER=pnpm

set PROJECT_ROOT=%~dp0

if "%~1"=="dev" goto dev
if "%~1"=="build" goto build
if "%~1"=="electron" goto electron
if "%~1"=="cli" goto cli
if "%~1"=="python-test" goto python_test
if "%~1"=="install" goto install
if "%~1"=="clean" goto clean
if "%~1"=="opendesign" goto opendesign
if "%~1"=="sync" goto sync
if "%~1"=="help" goto help
if "%~1"=="--help" goto help
if "%~1"=="-h" goto help
if "%~1"=="1" goto dev
if "%~1"=="2" goto build
if "%~1"=="3" goto electron
if "%~1"=="4" goto cli
if "%~1"=="5" goto install
if "%~1"=="6" goto clean
if "%~1"=="7" goto help
if "%~1"=="0" goto exit
if "%~1"=="" goto menu

echo [ERRO] Opcao desconhecida: %~1
exit /b 1

:menu
cls
echo ================================================================
echo  WebDown / Electron - React UI
echo ================================================================
echo [1] Dev Server  [2] Build  [3] Electron  [4] Cli
echo [5] Install    [6] Clean  [7] Help     [8] Recompilar UI [0] Sair
echo ================================================================
set /p c=Opcao:
if "%c%"=="1" goto dev
if "%c%"=="2" goto build
if "%c%"=="3" goto electron
if "%c%"=="4" goto cli
if "%c%"=="5" goto install
if "%c%"=="6" goto clean
if "%c%"=="7" goto help
if "%c%"=="8" goto sync
if "%c%"=="0" goto exit

echo [ERRO] Opcao invalida!
pause
goto menu

:dev
cd /d %PROJECT_ROOT%frontend
call %PKG_MANAGER% run dev
pause
goto menu

:build
cd /d %PROJECT_ROOT%frontend
call %PKG_MANAGER% run build
echo [BUILD] Arquivos em frontend/dist/
pause
goto menu

:electron
cd /d "%PROJECT_ROOT%frontend"
call npm run verify:build
if errorlevel 1 exit /b 1
call "node_modules\.bin\electron.cmd" . "%~2"
exit /b %errorlevel%

:python_test
cd /d %PROJECT_ROOT%backend
if exist "exemplos" (echo [TESTE] Testando com exemplos... && %PYTHON% -m ai_converter_cli.cli exemplos --indice 1 --force) else (%PYTHON% -c "import ai_converter_cli; print('Python OK')")
pause
goto menu

:cli
echo [CLI] WebDown CLI
set CLI_FILE=%~2
if "%CLI_FILE%"=="" set /p CLI_FILE=Informe o caminho do arquivo .html: 
set "CLI_FILE=%CLI_FILE:"=%"
if "%CLI_FILE%"=="" (
    echo [ERRO] Nenhum arquivo informado.
    pause
    if not "%~1"=="" exit /b 1
    goto menu
)
cd /d %PROJECT_ROOT%backend
echo [CLI] Processando: %CLI_FILE%
%PYTHON% -m ai_converter_cli.cli --arquivo "%CLI_FILE%"
pause
if not "%~1"=="" exit /b %errorlevel%
goto menu

:install
cd /d %PROJECT_ROOT%frontend && call %PKG_MANAGER% install
cd /d %PROJECT_ROOT%frontend && node node_modules\electron\install.js
echo [INSTALL] Dependencias Node instaladas.
cd /d %PROJECT_ROOT%backend && %PYTHON% -m pip install -e ".[dev]" -q 2>nul || %PYTHON% -m pip install -e "." -q 2>nul
echo [INSTALL] Python backend instalado.
pause
goto menu

:clean
if exist "frontend/node_modules" rmdir /s /q frontend\node_modules
echo [CLEAN] node_modules removido.
pause
goto menu

:sync
goto build

:opendesign
start "" "%USERPROFILE%\AppData\Roaming\Open Design\Open Design.exe"
echo [OPEN DESIGN] Abrindo OpenDesign...
pause
goto menu

:help
cls
echo  WebDown / Electron
echo  Uso: run.bat [dev^|build^|electron^|cli^|python-test^|install^|clean^|opendesign^|sync^|help]
echo  dev         - Servidor de desenvolvimento
echo  build       - Build de producao
echo  electron     - App desktop (Electron + React)
echo  cli          - Abre a CLI interativa de conversao
echo  python-test - Testa CLI Python
echo  install      - Instala dependencias
echo  clean       - Limpa node_modules
echo  opendesign   - Abre o OpenDesign
echo  sync        - Recompila a interface WebDown
echo  help        - Mostra esta ajuda
pause
if not "%~1"=="" exit /b 0
goto menu

:exit
exit /b 0
