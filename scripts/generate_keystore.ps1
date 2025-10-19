param(# PowerShell script to generate an Android keystore for Google Play

  [string]$KeystorePath = "keystore.jks",# Requires Java JDK (keytool) installed and available in PATH

  [string]$Alias = "graphquiz",# Usage: Open PowerShell as Administrator (if needed) and run:

  [string]$StorePass = "changeit",#   .\generate_keystore.ps1 -KeystorePassword (Read-Host -AsSecureString "Enter keystore password") -Alias "graphquizkey"

  [string]$KeyPass = "changeit",

  [string]$Dname = "CN=Your Name, OU=Dev, O=Your Company, L=City, ST=State, C=JP"param(

)  [Parameter(Mandatory=$false)]

  [string]$Alias = "graphquizkey",

# Generates a JKS keystore using keytool (Java must be installed)  [Parameter(Mandatory=$false)]

  [int]$ValidityDays = 10000,

if (-not (Get-Command keytool -ErrorAction SilentlyContinue)) {  [Parameter(Mandatory=$false)]

  Write-Error "keytool not found in PATH. Install JDK and ensure 'keytool' is available."  [string]$KeystoreFile = "graphquiz.jks",

  exit 1  [Parameter(Mandatory=$false)]

}  [string]$StorePass = "changeit",

  [Parameter(Mandatory=$false)]

$keytoolArgs = @("-genkeypair", "-v", "-keystore", $KeystorePath, "-alias", $Alias, "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000", "-storepass", $StorePass, "-keypass", $KeyPass, "-dname", $Dname)  [string]$KeyPass = "changeit",

  [Parameter(Mandatory=$false)]

Write-Host "Running: keytool $($keytoolArgs -join ' ')"  [string]$DName = "CN=ynbla, OU=Dev, O=YourCompany, L=City, S=State, C=JP"

& keytool @keytoolArgs)



if ($LASTEXITCODE -eq 0) {Write-Host "Generating Android keystore: $KeystoreFile"

  Write-Host "Keystore generated at: $KeystorePath"$keytool = "keytool"

} else {$cmd = "$keytool -genkeypair -v -keystore \"$KeystoreFile\" -storetype JKS -alias \"$Alias\" -keyalg RSA -keysize 2048 -validity $ValidityDays -storepass $StorePass -keypass $KeyPass -dname \"$DName\""

  Write-Error "keytool failed with exit code $LASTEXITCODE"Write-Host "Running: $cmd"

  exit $LASTEXITCODEInvoke-Expression $cmd

}

Write-Host "Keystore generated: $KeystoreFile"
Write-Host "Keep this file and passwords safe. You will need to upload or register its public key (certificate) in Play Console if using app signing by Google Play."