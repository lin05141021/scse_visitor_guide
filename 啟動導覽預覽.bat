@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在啟動 2027 智慧城市展｜民眾動態導覽預覽伺服器 (http://127.0.0.1:8090)...
start "" http://127.0.0.1:8090
"C:\Users\TCA\AppData\Local\Programs\Python\Python313\python.exe" -m http.server 8090 --bind 127.0.0.1
pause
