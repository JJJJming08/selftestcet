@echo off
chcp 65001 >nul
cd /d "%~dp0"

git add -A
git diff --cached --quiet
if %errorlevel%==0 (
  echo 没有改动，跳过提交。
) else (
  git commit -m "update: %date% %time%"
)

git push
echo.
echo 已推送。等 1 分钟左右 GitHub Pages 自动更新。
pause
