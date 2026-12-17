@echo off
chcp 65001 >nul
echo ============================================
echo   Fechamento das Entregas - Gerar EXE Local
echo ============================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERRO] Node.js nao encontrado. Instale o Node.js LTS em https://nodejs.org e tente novamente.
  pause
  exit /b 1
)

echo [1/3] Instalando dependencias...
call npm install
if %errorlevel% neq 0 (
  echo [ERRO] Falha ao instalar dependencias.
  pause
  exit /b 1
)

echo.
echo [2/3] Gerando arquivos e executavel (.exe)...
call npm run build:win
if %errorlevel% neq 0 (
  echo [ERRO] Falha ao gerar o executavel .exe.
  pause
  exit /b 1
)

echo.
echo [OK] Executaveis gerados com sucesso na pasta "release":
dir /b release\*.exe
echo.
pause
