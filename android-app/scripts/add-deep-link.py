import xml.etree.ElementTree as ET
from pathlib import Path

manifest = Path("android/app/src/main/AndroidManifest.xml")
if not manifest.exists():
    raise SystemExit(f"Android manifest not found: {manifest}")

ET.register_namespace("android", "http://schemas.android.com/apk/res/android")
android = "{http://schemas.android.com/apk/res/android}"
tree = ET.parse(manifest)
root = tree.getroot()
application = root.find("application")
if application is None:
    raise SystemExit("Android application element not found")

activity = None
for candidate in application.findall("activity"):
    for intent in candidate.findall("intent-filter"):
        actions = {node.get(android + "name") for node in intent.findall("action")}
        categories = {node.get(android + "name") for node in intent.findall("category")}
        if "android.intent.action.MAIN" in actions and "android.intent.category.LAUNCHER" in categories:
            activity = candidate
            break
    if activity is not None:
        break
if activity is None:
    raise SystemExit("Capacitor launcher activity not found")

for intent in activity.findall("intent-filter"):
    for data in intent.findall("data"):
        if data.get(android + "scheme") == "com.amir.arash" and data.get(android + "host") == "auth":
            print("Arash OAuth deep link already registered.")
            raise SystemExit(0)

intent = ET.SubElement(activity, "intent-filter")
ET.SubElement(intent, "action", {android + "name": "android.intent.action.VIEW"})
ET.SubElement(intent, "category", {android + "name": "android.intent.category.DEFAULT"})
ET.SubElement(intent, "category", {android + "name": "android.intent.category.BROWSABLE"})
ET.SubElement(intent, "data", {
    android + "scheme": "com.amir.arash",
    android + "host": "auth",
    android + "path": "/callback",
})
tree.write(manifest, encoding="utf-8", xml_declaration=True)
print("Registered com.amir.arash://auth/callback")
