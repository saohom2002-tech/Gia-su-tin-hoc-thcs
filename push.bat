@echo off
echo ========================================================
echo DANG KIEM TRA VA DAY BAN CAP NHAT LEN VERCEL...
echo ========================================================
call npm run build
if %errorlevel% neq 0 (
    echo [LOI] Build that bai! Vui long kiem tra lai.
    pause
    exit /b %errorlevel%
)
git add .
git commit -m "feat: cho giao vien tu nhap ten Bien soan va doi So bao danh thanh So thu tu"
git push origin main
echo.
echo ========================================================
echo DA DONG BO XONG! VERCEL SE CAP NHAT TRONG 1 PHUT.
echo ========================================================
pause
