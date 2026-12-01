$adbPath = "C:\Users\Administrator\AppData\Local\Android\Sdk\platform-tools\adb.exe"

Write-Host "Checking for connected devices..."
& $adbPath devices

$devices = & $adbPath devices
if ($devices -match "\tdevice") {
    Write-Host "Device found! Setting up reverse port forwarding..."
    & $adbPath reverse tcp:5000 tcp:5000
    if ($?) {
        Write-Host "✅ Success! Your Android app can now connect to http://127.0.0.1:5000" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to set up reverse port forwarding." -ForegroundColor Red
    }
} else {
    Write-Host "❌ No device connected or authorized." -ForegroundColor Red
    Write-Host "Please ensure:"
    Write-Host "1. Your phone is connected via USB."
    Write-Host "2. 'USB Debugging' is enabled in Developer Options on your phone."
    Write-Host "3. You have accepted the authorization prompt on your phone screen."
}
