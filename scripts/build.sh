set -e
F=node_modules/@fontsource-variable
cp $F/source-serif-4/files/source-serif-4-latin-wght-normal.woff2 www/serif.woff2
cp $F/inter/files/inter-latin-wght-normal.woff2 www/sans.woff2
cp node_modules/appwrite/dist/iife/sdk.js www/appwrite.js
npx cap add android
sed -i '0,/<\/intent-filter>/s##</intent-filter><intent-filter><action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data android:scheme="even"/></intent-filter>#' android/app/src/main/AndroidManifest.xml
grep -q 'android:scheme="even"' android/app/src/main/AndroidManifest.xml
rm -f android/app/src/main/res/drawable/splash.png
cp -r res/. android/app/src/main/res/
cd android && chmod +x gradlew && ./gradlew assembleDebug
