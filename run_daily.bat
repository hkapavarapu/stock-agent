@echo off
REM Daily Stock Agent launcher — called by Windows Task Scheduler at 7:30 AM Mon-Fri
cd /d "C:\ClaudeCode\stock-agent"
C:\Python\python.exe -m stock_agent.run >> logs\task_scheduler.log 2>&1
