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
git commit -m "fix: sua loi in de thi / luu PDF ra trang trang va chuan hoa kho giay A4 doc"
git push origin main
echo.
echo ========================================================
echo DA DONG BO XONG! VERCEL SE CAP NHAT TRONG 1 PHUT.
echo ========================================================
pause
