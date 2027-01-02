"""Gün yanınca çıkan dört kısa ses: assets/sounds/. Süreler src/lib/drawing.ts ile aynıdır.
Yumuşak bir tel sesi: gün tek nota, fazladan gün bir üstü, halka kapanınca arkasından açılan akor. Çalıştırma: python3 araclar/sesler.py (numpy ister)"""
import wave
from pathlib import Path
import numpy as np

HIZ = 44100
YER = Path(__file__).resolve().parent.parent / 'assets/sounds'
# Re majör: sıcak ve sakin. Hz
RE, LA, RE2, FA2, LA2 = 293.66, 440.0, 587.33, 739.99, 880.0


def nota(f, bas, sure, guc=1.0, dogus=0.05):
    """bas saniyesinde başlayan, yumuşak doğup sönen nota"""
    def kat(toplam):
        t = np.arange(int(toplam * HIZ)) / HIZ
        x = np.clip(t - bas, 0, None)
        zarf = np.where(t < bas, 0, (1 - np.exp(-x / dogus)) * np.exp(-x / sure))
        ses = np.sin(2 * np.pi * f * x) + 0.28 * np.sin(4 * np.pi * f * x) * np.exp(-x / (sure * 0.5)) + 0.08 * np.sin(6 * np.pi * f * x) * np.exp(-x / (sure * 0.25))
        return guc * zarf * ses
    return kat


def yaz(ad, toplam, notalar):
    s = sum(n(toplam) for n in notalar)
    son = int(0.12 * HIZ)
    s[-son:] *= np.linspace(1, 0, son)
    s = s / np.abs(s).max() * 0.42
    with wave.open(str(YER / ad), 'wb') as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(HIZ)
        w.writeframes((s * 32767).astype('<i2').tobytes())


gun = [nota(RE, 0.06, 0.34), nota(LA, 0.16, 0.42, 0.55)]
isin = [nota(LA, 0.04, 0.3), nota(RE2, 0.12, 0.36, 0.5)]
akor = lambda b: [nota(f, b + i * 0.09, 0.75, g, 0.09) for i, (f, g) in enumerate([(RE, 0.8), (LA, 0.7), (RE2, 0.6), (FA2, 0.42), (LA2, 0.25)])]
yaz('day.wav', 1.1, gun)
yaz('ray.wav', 1.0, isin)
yaz('close.wav', 3.0, gun + akor(0.62))
yaz('close-ray.wav', 2.9, isin + akor(0.52))
