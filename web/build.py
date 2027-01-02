"""Çevrimdışı laboratuvarı üret veya --check ile kayıtlı kopyanın güncelliğini sına."""
import argparse
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "ThemyArc.html"
MODULES = {
    "PHYSICS": "physics.frag", "PHYSICSJS": "physics.js",
    "LOADS": "loads.js", "WALK": "walk.js", "LANDING": "landing.js",
    "BALANCE": "balance.js", "PUSH": "push.js",
    "GROUND": "ground.js", "ROUGH": "rough.js", "ROUGHVIEW": "rough-view.js",
    "RECOVERY": "recovery.js", "FAULTVIEW": "fault-view.js",
    "TRIPOD": "tripod.js", "SHIFTVIEW": "shift-view.js",
    "SERVO": "servo.js", "ENERGY": "energy.js",
    "DRIVE": "drive.js", "DRIVEVIEW": "drive-view.js",
    "IMU": "imu.js", "STRIDE": "stride.js", "FEEDBACKJS": "feedback.js",
    "FEEDBACK": "feedback.frag", "FEEDBACKVIEW": "feedback-view.js",
    "ONLINE": "online.js", "SLIP": "slip.js", "RESILIENCEJS": "resilience.js",
    "RESILIENCE": "resilience.frag", "RESILIENCEVIEW": "resilience-view.js",
    "FRICTION": "friction.js", "FOOTGRIP": "foot-grip.js", "TRACTIONJS": "traction.js",
    "ECONOMY": "economy.js", "ROUTE": "route.js",
    "PREDICTIVE": "predictive.js", "PREDICTIVEVIEW": "predictive-view.js", "PREDICTIVEPANEL": "predictive.frag",
    "CLEARANCE": "clearance.js", "CLEARANCEVIEW": "clearance-view.js", "CLEARANCEPANEL": "clearance.frag",
    "REPLAN": "replan.js",
    "RANGE": "range.js", "ENDURANCE": "endurance.js",
    "ENDURANCEPANEL": "endurance.frag", "ENDURANCEVIEW": "endurance-view.js",
    "POWER": "power.js", "PRIORITY": "priority.js",
    "POWERPANEL": "power.frag", "POWERVIEW": "power-view.js",
    "ROUTEVIEW": "route-view.js", "ROUTEPANEL": "route.frag",
    "CONTACTLAB": "contact-lab.js", "RESCUE": "rescue.js",
    "TRACTION": "traction.frag", "TRACTIONVIEW": "traction-view.js",
    "CONTACT": "contact.frag", "CONTACTVIEW": "contact-view.js",
    "LAUNCH": "launch.js", "PROFILES": "profiles.js", "SUPPORT": "support.js",
    "APP": "app.js", "MOTION": "motion.js", "RENDER": "render.js",
    "NOTES": "notes.html", "VIDEO": "video.frag", "BOOST": "boost.frag",
}


def read(name):
    return (HERE / name).read_text(encoding="utf-8")


def build():
    page = read("index.tpl")
    for field, filename in MODULES.items():
        marker = "@@" + field + "@@"
        if page.count(marker) != 1:
            raise ValueError(f"Şablonda bir kez bulunmalı: {marker}")
        page = page.replace(marker, read(filename))
    style = ("<style>header{display:none}main{padding:0 1px 5px;max-width:none}"
             ".intro{margin-top:18px}body{background:#f4f7f6}</style>")
    single = read("ThemyArc-Lab.html").replace("</head>", style + "</head>")
    # İç iframe betiğindeki kapanış etiketi dış betiği sonlandırmasın.
    document = json.dumps(single, ensure_ascii=False).replace("<", r"\u003c")
    if page.count("@@SINGLE@@") != 1:
        raise ValueError("Tek bacak şablonu eksik veya tekrarlanmış.")
    page = page.replace("@@SINGLE@@", document)
    if "@@" in page:
        raise ValueError("Şablonda çözümlenmeyen alan var.")
    return page.encode("utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="HTML dosyasına yazmadan karşılaştır.")
    content = build()
    if parser.parse_args().check:
        if not OUT.is_file() or OUT.read_bytes() != content:
            raise SystemExit("ThemyArc.html güncel değil. python3 web/build.py ile yeniden üret.")
        print("ThemyArc.html kaynaklarla eşleşiyor.")
    else:
        OUT.write_bytes(content)
