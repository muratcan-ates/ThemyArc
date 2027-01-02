# v0.21 • Yüksek kot farkında iniş/kalkış dengesi

ARC-4 v0.20 arazi yerleşimi üzerine isteğe bağlı iki geometrik düzeltme eklenmiştir. Ölçülen ayak normal yükü, gerçek açıklık, motor ve temas eşikleri korunur. Simülasyon doğrulamasıdır; donanım güvenliği veya parkuru tamamen geçme kanıtı değildir.

## Dalgalı zeminde sekmeyi azaltma

25 mm dalgalı zeminde (tohum 99, sağ arka arıza, açık parkur) v0.20 sırasında inişten sonra gövde yukarı hareket ediyor ve yükler birlikte sıfırlanabiliyordu. Kalkış öncesinde iki destek arasındaki doğrultu ve ölçülen ayak kotları kullanılır:

- Dalgalı zemin, genlik ≥23 mm; iki destek yaklaşık boyuna doğrultuda, salınan ayak iki destekten aşağıda.
- `side = clip((|dx|/L - 0.9)/0.1, 0, 1)`
- `extra = 0.30 × side × clip((spread_mm-18)/6, 0, 1) × clip((depression_mm-3)/5, 0, 1)`
- Ek azaltma en çok 0,30; önceki yastıklama ile toplam en çok 0,50. Bilinmeyen ölçümde uygulanmaz. Kalkıştan önce sabitlenir; salınım içinde değiştirilmez.
- Gerçek adım doğrulaması, sürtünme, tork ve kaldırma sınırları değişmez.

## Tümsekte erken kaldırma tepesi

Yüksek enine tümsekte (≥23 mm), aynı sıra desteği geometrisi >0,90; iki destek yükü ≥0,5 N; salınan ayak kot farkı ≥8 mm ve önceki açıklık tahmini <2 mm ise kaldırma tepesini erkene alır. En fazla 0,12 faz birimi (12 yüzde puan), tepe fazı en az 0,30; yeterli eski plan değiştirilmez. Salınım süresi, temas eşikleri ve kaldırma büyüklüğü sabit kalır. Sol arka arızadaki eksik kalkışlar hedeflenir.

## Fiziksel destek olayı denetimi

`stabilityPlan` açıkça verilmiş ve `terrainPlan:true` ise alt adımlarda ikiden az normal yüklü ayağın bulunduğu kesintilerin başlangıcı/sonu, süresi, sıfır temas alt süresi, en düşük temas sayısı ve bacak maskeleri kaydedilir. Maske bitleri sıfır tabanlı bacak indeksleridir. Arayüz ilk olaya atlar; CSV olay kimliği ve zamanlarını verir. Seçenek hiç verilmezse eski API çıktısı korunur; false iken denetim özeti dışında fizik ve kareler aynı kalır.

## 30 çevrimlik eşlenik sonuç

| 25 mm dalgalı, sağ arka arıza | v0.20 | v0.21 |
|---|---:|---:|
| Gerçek adım | 90/90 | 90/90 |
| İkiden az destek | 67,809 ms | 0 ms |
| Sıfır temas | 44,403 ms | 0 ms |
| En az temas | 0 | 2 |
| Kesinti sayısı | 7 | 0 |
| En uzun kesinti | 12,152 ms | 0 ms |
| Net hareket | 38,684 mm | 38,905 mm |
| Tepe gövde eğimi | 1,914° | 2,879° |
| En küçük doğrulanan ayak tepe açıklığı | 2,499 mm | 2,499 mm |
| Batarya çekişi | 221,720 J | 221,122 J |

17 salınımda ek yumuşatma etkin. Destek kazancı daha yüksek gövde eğimiyle geldi. 120 saniye yürüyüşte ~39 mm net hareket parkurun aşıldığını **göstermez**.

## Farklı arızalar ve genellenebilirlik

25 mm dalgalı zemin, üç çevrim, aynı tohum, dört arıza (1–4: sol ön, sağ ön, sol arka, sağ arka). Tümünde 9/9 gerçek adım; ancak:

| Arıza | v0.20 destek kaybı | v0.21 destek kaybı |
|---|---:|---:|
| 1 | 96,818 ms | 96,818 ms |
| 2 | 10,870 ms | 10,870 ms |
| 3 | 0 ms | 0 ms |
| 4 | 10,540 ms | 0 ms |

İlk iki geometri ek düzeltmenin etkinlik alanına girmiyor; ilkinde sıfır temas 50,235 ms. Tüm bacak arızaları için güvenilirlik iddiası yok. Tümsek kısa deneylerinde iki yükseklik ve dört arıza konumu için 9/9 ve sıfır destek kaybı; sol arka 25/30 mm için 30 çevrim doğrulaması ayrıca kaydedildi.

## Uzun regresyon matrisi

17 etkin koşu (1.530 gerçek adım): önceki 14 koşunun tamamı ve yeni üç hedef senaryo 90/90, en az iki temas, 0 ms destek kaybı ve 0 ms sıfır temas ile tamamlandı. Önceki 14 koşunun 12'sinde saklanan v0.20 CSV alanları yeni ölçümlerde birebir aynı; 25/30 mm tümsekte küçük tepe-zamanı değişiklikleri var. Sağ arka arızada 30 mm kapalı/açık net hareket ~164,357 mm, minimum tepe açıklığı 1,425→1,296 mm (≥1 mm doğrulama eşiği korunur). Sol arka:

| Tümsek | Kapalı → açık adım | Destek kaybı | Açık net hareket |
|---|---:|---:|---:|
| 25 mm | 89/90 → 90/90 | 14,795 → 0 ms | 161,199 mm |
| 30 mm | 89/90 → 90/90 | 0 → 0 ms | 158,276 mm |

## İlerleme darboğazı (üretim dışı)

30 mm tümsekte sağ arka arıza: arka sağlıklı ayağın yukarı eğimdeki normal kuvvet bileşeni ileri itişi dengeliyor. Ön ayaklar tepenin ötesinde olsa da arka ayak ~45 mm'de kalıyor (tepe 120 mm); son çevrimlerde net ilerleme yaklaşık sıfır. Ayrı v0.20 tabanlı deneylerde ölçüme bağlı daha geniş arka ayak komut sınırı, 25/30 mm tümsekte net mesafeyi 166,99→178,40 mm ve 164,36→174,82 mm artırdı; 90/90 ve 0 ms korundu, mutlak enerji ~%2,2 arttı. Daha hızlı adım + geniş hedef denemesi 4,65 ms destek kaybı oluşturdu. Hiçbiri tepeyi tamamen geçmedi. Yeni hareket sınırları entegre v0.21'de doğrulanmadığından üretime alınmadı.

## Tekrar üretim

```sh
node tools/stability_plan_compare.js ripple all both
node tools/stability_plan_compare.js fault all both
node tools/stability_plan_compare.js terrain all both
node tools/stability_plan_compare.js stress all both
node tools/stability_plan_compare.js exploratory all both
node tools/stability_plan_compare.js fault-short all both
node tests/stability-cushion.test.js
node tests/stability-ridge-fault.test.js
node tests/support-loss-audit.test.js
node tests/stability-plan-matrix.test.js
CHROMIUM_PATH=/path/to/chromium python tests/stability_plan_browser.py
```

Kayıtlar: [dalga](../examples/stability-plan-ripple.csv), [farklı arıza](../examples/stability-plan-fault.csv), [nominal](../examples/stability-plan-terrain.csv), [stres](../examples/stability-plan-stress.csv), [yüksek kot](../examples/stability-plan-exploratory.csv). Nominal/stres/yüksek kot çiftlerindeki kapalı satır **v0.20 saklanmış etkin arazi yerleşimi kaydı**, açık satır v0.21 tekrar koşusudur; eski kayıtta yeni denetim sütunları boş. Yeni dalga ve sol arka arıza çiftlerinde her iki mod yeniden koşulur.
