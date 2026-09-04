@echo off
if exist "C:\Program Files\Android\Android Studio\jbr" (
    set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
) else if exist "C:\Users\nathi\.jdk\jdk-17" (
    set "JAVA_HOME=C:\Users\nathi\.jdk\jdk-17"
)
call gradlew.bat assembleDebug --stacktrace
