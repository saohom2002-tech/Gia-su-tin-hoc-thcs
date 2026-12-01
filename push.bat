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
git commit -m "fix: an hoan toan nut Nhac nen khi in PDF va lam sach ky hieu nhap tren de kiem tra"
git push origin main
echo.
echo ========================================================
echo DA DONG BO XONG! VERCEL SE CAP NHAT TRONG 1 PHUT.
echo ========================================================
pause
