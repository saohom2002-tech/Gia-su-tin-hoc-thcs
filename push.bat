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
git commit -m "feat: nang cap boc tach file Word/PDF giu auto-numbering, bang Word, tach phuong an dinh lien va Phan Dung/Sai 1)..16)"
git push origin main
echo.
echo ========================================================
echo DA DONG BO XONG! VERCEL SE CAP NHAT TRONG 1 PHUT.
echo ========================================================
pause
