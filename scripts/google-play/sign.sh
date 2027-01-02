#!/usr/bin/env bash
# Signs the Play Store bundle with the upload key. Usage: sign.sh check | sign.sh <unsigned.aab> <signed.aab>
# UPLOAD_KEY is the GitHub secret ANDROID_UPLOAD_KEY: the password on line 1, then the .p12 file as base64.
set -euo pipefail
umask 077
[ -n "${UPLOAD_KEY:-}" ] || { echo "The GitHub secret ANDROID_UPLOAD_KEY is missing"; exit 1; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
printf '%s\n' "$UPLOAD_KEY" | head -n 1 | tr -d '\r\n' > "$tmp/pass"
printf '%s\n' "$UPLOAD_KEY" | tail -n +2 | tr -d '\r\n ' | base64 -d > "$tmp/key.p12"
keytool -list -keystore "$tmp/key.p12" -storetype PKCS12 -storepass:file "$tmp/pass" -alias upload > /dev/null || { echo "The upload key doesn't open"; exit 1; }
echo "The upload key opens"
[ "$1" = check ] && exit 0

# Only the open testers' game goes to testers: no Google Play buying, and no locks.
unzip -p "$1" base/manifest/AndroidManifest.xml > "$tmp/manifest"
grep -qa 'com.collieandhen.chessgame' "$tmp/manifest" || { echo "This is not the Quirky Chess app"; exit 1; }
if grep -qa 'com.android.vending.BILLING' "$tmp/manifest"; then echo "This build has the shop in it, which Mark hasn't put in the closed test yet"; exit 1; fi
if unzip -p "$1" base/assets/public/lib/edition.js > "$tmp/edition" 2>/dev/null && ! grep -q '"name":"open"' "$tmp/edition"; then echo "This build has locks in it. Testers get the open one"; exit 1; fi

jarsigner -keystore "$tmp/key.p12" -storetype PKCS12 -storepass:file "$tmp/pass" -sigalg SHA256withRSA -digestalg SHA-256 -signedjar "$2" "$1" upload > "$tmp/log" || { cat "$tmp/log"; exit 1; }
verified=$(jarsigner -verify "$2")
grep -q 'jar verified' <<< "$verified" || { echo "The signature doesn't check out"; exit 1; }
echo "Signed"
