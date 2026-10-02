#!/usr/bin/env python3
"""
Ilustracje do strony przykładowej (public/materialy/html-css/demo/img/*.jpg).
Rysowane jako SVG i zamieniane na JPG narzędziami macOS (qlmanage + sips), bez zależności.
Uruchamiane ręcznie, tylko gdy zmieniają się ilustracje: python3 scripts/materials/make-demo-images.py
"""
import pathlib
import subprocess
import tempfile

OUT = pathlib.Path(__file__).resolve().parents[2] / "public/materialy/html-css/demo/img"

GORY = """
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffd9b0"/><stop offset="0.55" stop-color="#f9b49a"/><stop offset="1" stop-color="#e98f8f"/>
  </linearGradient>
</defs>
<rect width="1200" height="800" fill="url(#sky)"/>
<circle cx="820" cy="300" r="120" fill="#fff4dc" opacity="0.55"/>
<circle cx="820" cy="300" r="78" fill="#fff8e8"/>
<path d="M0 520 L140 400 L230 470 L380 300 L500 430 L620 340 L760 470 L900 360 L1040 480 L1200 390 L1200 800 L0 800Z" fill="#c98aa0"/>
<path d="M0 600 L160 470 L300 560 L470 400 L610 540 L770 450 L930 580 L1080 500 L1200 570 L1200 800 L0 800Z" fill="#8f6b93"/>
<path d="M380 300 L420 345 L395 350 L370 380 L352 332Z M900 360 L935 400 L910 402 L890 425 L872 388Z" fill="#fbe9e4" opacity="0.8"/>
<path d="M0 690 L200 580 L380 660 L560 560 L760 670 L940 600 L1200 690 L1200 800 L0 800Z" fill="#4f4a70"/>
<path d="M0 760 L260 690 L520 740 L800 700 L1200 760 L1200 800 L0 800Z" fill="#2f2f4f"/>
"""

MORZE = """
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6f5"/><stop offset="1" stop-color="#fdf1d8"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa7c4"/><stop offset="1" stop-color="#17617e"/></linearGradient>
</defs>
<rect width="1200" height="800" fill="url(#sky)"/>
<circle cx="300" cy="230" r="70" fill="#ffe9a8"/>
<path d="M620 120 q40 -30 80 0 q-40 -12 -80 0Z M760 180 q30 -22 60 0 q-30 -9 -60 0Z M540 210 q24 -18 48 0 q-24 -7 -48 0Z" fill="#6b8794"/>
<rect y="430" width="1200" height="370" fill="url(#sea)"/>
<path d="M0 470 q75 -18 150 0 t150 0 t150 0 t150 0 t150 0 t150 0 t150 0 t150 0 V490 H0Z" fill="#6fc3d8" opacity="0.6"/>
<path d="M0 560 q75 -18 150 0 t150 0 t150 0 t150 0 t150 0 t150 0 t150 0 t150 0 V584 H0Z" fill="#8fd5e3" opacity="0.4"/>
<path d="M0 660 q75 -18 150 0 t150 0 t150 0 t150 0 t150 0 t150 0 t150 0 t150 0 V690 H0Z" fill="#b5e6ee" opacity="0.3"/>
<path d="M780 440 L780 250 L900 420Z" fill="#ffffff"/>
<path d="M770 440 L770 290 L690 425Z" fill="#f4f0e6"/>
<path d="M660 440 H930 L890 480 H700Z" fill="#c8553d"/>
<rect x="772" y="240" width="6" height="205" fill="#5b4636"/>
<path d="M0 730 q200 -50 420 -10 t400 10 t380 -20 V800 H0Z" fill="#f3dfb5"/>
"""

KAWA = """
<rect width="800" height="600" fill="#efe3d3"/>
<path d="M0 0 H800 V600 H0Z" fill="#e8d8c3"/>
<g opacity="0.5" stroke="#dcc8ae" stroke-width="3"><path d="M0 120 H800 M0 300 H800 M0 480 H800"/></g>
<ellipse cx="410" cy="318" rx="235" ry="235" fill="#00000018"/>
<circle cx="400" cy="300" r="235" fill="#fbf7f1"/>
<circle cx="400" cy="300" r="200" fill="#f1e9dd"/>
<circle cx="400" cy="300" r="160" fill="#ffffff"/>
<circle cx="400" cy="300" r="140" fill="#9c6239"/>
<circle cx="400" cy="300" r="140" fill="none" stroke="#7d4a28" stroke-width="6"/>
<path d="M400 372 C330 320 330 250 372 250 C390 250 400 264 400 276 C400 264 410 250 428 250 C470 250 470 320 400 372Z" fill="#f6e7d2"/>
<path d="M400 352 C352 314 352 270 376 270 C390 270 400 282 400 294 C400 282 410 270 424 270 C448 270 448 314 400 352Z" fill="#b97a4b"/>
<path d="M400 334 C374 312 374 290 386 290 C394 290 400 298 400 306 C400 298 406 290 414 290 C426 290 426 312 400 334Z" fill="#f6e7d2"/>
<path d="M548 300 a52 52 0 1 1 0 1Z" fill="none" stroke="#ffffff" stroke-width="26" transform="translate(60 0)"/>
<g fill="#5a3620"><ellipse cx="110" cy="470" rx="26" ry="17" transform="rotate(-28 110 470)"/><ellipse cx="170" cy="520" rx="26" ry="17" transform="rotate(18 170 520)"/><ellipse cx="690" cy="110" rx="26" ry="17" transform="rotate(40 690 110)"/></g>
<g stroke="#3d2414" stroke-width="3" fill="none"><path d="M90 480 q20 -16 40 -20"/><path d="M148 514 q22 4 44 12"/><path d="M676 96 q10 18 28 28"/></g>
"""

SERNIK = """
<rect width="800" height="600" fill="#f4ece2"/>
<ellipse cx="400" cy="440" rx="300" ry="70" fill="#00000014"/>
<ellipse cx="400" cy="420" rx="300" ry="70" fill="#ffffff"/>
<ellipse cx="400" cy="412" rx="250" ry="52" fill="#f3eee8"/>
<path d="M220 400 L560 330 L560 250 L220 320Z" fill="#f7dc8d"/>
<path d="M220 400 L560 330 L600 360 L260 430Z" fill="#e9c66c"/>
<path d="M220 320 L560 250 L600 280 L260 350Z" fill="#fbe9ad"/>
<path d="M260 430 L600 360 L600 280 L260 350Z" fill="#f2d27c"/>
<path d="M220 400 L260 430 L260 350 L220 320Z" fill="#c9924e"/>
<path d="M220 320 L560 250 L600 280 L260 350Z" fill="none" stroke="#b9783a" stroke-width="10" stroke-linejoin="round"/>
<path d="M300 318 q40 -30 90 -12 q50 -34 110 -18 q30 -6 54 6 L300 344Z" fill="#b5273a" opacity="0.9"/>
<circle cx="410" cy="286" r="20" fill="#8e1d2f"/><circle cx="452" cy="280" r="16" fill="#a72439"/><circle cx="376" cy="298" r="14" fill="#a72439"/>
<path d="M430 262 q16 -22 40 -18 q-12 20 -40 18Z" fill="#4f8a4b"/>
"""

ROGALIK = """
<rect width="800" height="600" fill="#eef1ea"/>
<ellipse cx="400" cy="450" rx="300" ry="60" fill="#00000012"/>
<path d="M120 380 C140 220 300 130 400 130 C500 130 660 220 680 380 C640 330 590 320 560 350 C520 290 470 270 400 270 C330 270 280 290 240 350 C210 320 160 330 120 380Z" fill="#e2a24e"/>
<path d="M120 380 C140 220 300 130 400 130 C500 130 660 220 680 380 C640 330 590 320 560 350 C520 290 470 270 400 270 C330 270 280 290 240 350 C210 320 160 330 120 380Z" fill="none" stroke="#b9722b" stroke-width="10" stroke-linejoin="round"/>
<g fill="none" stroke="#b9722b" stroke-width="9" stroke-linecap="round">
  <path d="M250 190 C260 240 270 290 262 330"/><path d="M330 150 C330 200 334 240 330 276"/>
  <path d="M470 150 C470 200 466 240 470 276"/><path d="M550 190 C540 240 530 290 538 330"/>
</g>
<g fill="#f5c880" opacity="0.7"><path d="M280 200 C300 180 320 172 318 200 C316 230 300 250 290 262Z"/><path d="M400 160 C430 160 450 170 440 200 C430 230 414 250 400 256 C390 230 384 190 400 160Z"/><path d="M520 200 C500 180 482 176 484 204 C486 232 500 250 510 262Z"/></g>
"""

def render(name: str, body: str, w: int, h: int) -> None:
    side = max(w, h)
    # Quick Look robi kwadratową miniaturę, więc rysunek trafia na kwadratowe płótno i jest potem wycinany.
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{side}" height="{side}" '
           f'viewBox="0 {-(side - h) // 2} {side} {side}"><rect y="{-(side - h) // 2}" width="{side}" height="{side}" fill="#ffffff"/>{body}</svg>')
    with tempfile.TemporaryDirectory() as tmp:
        src = pathlib.Path(tmp) / f"{name}.svg"
        src.write_text(svg, encoding="utf8")
        subprocess.run(["qlmanage", "-t", "-s", str(side), "-o", tmp, str(src)], check=True, capture_output=True)
        png = pathlib.Path(tmp) / f"{name}.svg.png"
        subprocess.run(["sips", "-c", str(h), str(w), str(png)], check=True, capture_output=True)
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "80", str(png), "--out", str(OUT / f"{name}.jpg")], check=True, capture_output=True)
    print(f"{name}.jpg {w}x{h} {(OUT / f'{name}.jpg').stat().st_size // 1024} kB")

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    render("gory", GORY, 1200, 800)
    render("morze", MORZE, 1200, 800)
    render("kawa", KAWA, 800, 600)
    render("sernik", SERNIK, 800, 600)
    render("rogalik", ROGALIK, 800, 600)
