@echo off
cd /d %~dp0python-app
echo Installing Python packages...
pip install -r requirements.txt
echo.
echo Training ML model (if needed)...
python ml/train_model.py
echo.
echo Starting Recruit Roots (Python + HTML + ML)...
echo Open: http://localhost:5000
echo.
python app.py
pause
