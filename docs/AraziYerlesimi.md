# ThemyArc 0.20.0 — Araziye göre dengeli ayak yerleşimi

## Amaç ve tanı

v0.19 ile sağ arka bacak arızalı ARC-4, 25 mm enine tümsekte 90 gerçek adımı sıfır destek kaybıyla tamamlamıştı. Ancak azami gövde eğimi 3,975° ve 120 s yürüyüşte net ileri hareket yalnız 151,661 mm idi. Yeni 30 mm enine tümsek deneyinde v0.19 denetleyicisi 90 adımı doğrulamasına rağmen 4,043 ms boyunca ikiden az destek ve 4,024° tepe eğimi üretti. Zemin modeli aynı Gauss sırtıdır; yalnız deney aralığının üst sınırı 25'ten 30 mm'ye genişletildi.

25 mm'de yaklaşık sekizinci çevrimde ön ayaklar tümseği geçmiş, sağlam arka ayak hâlâ yokuşta kalmaktadır. Nominal adım komutu durmaz (çoğunlukla 18 mm / 4 s), fakat zemin normali ve temasın viskoz sürtünme bileşeni bir denge oluşturduğu için net gövde ilerlemesi çok düşer. v0.19'ın 8. çevrimi sonunda ölçülen yaklaşık −0,60 N yatay normal kuvvet ile +0,62 N sürtünme kuvveti bunu destekler. Bu model gerçek zeminin tüm statik/dinamik sürtünme özelliklerini temsil etmez; daha iyi görünmesi için temas çözümünü, sürtünmeyi veya doğrulama eşiklerini değiştirmedik.

## 1. Ölçülü öngörülü yük aktarımı

v0.19'un yüksek aynı sıra destek geometrisine ait boyutsuz kapısı (q) korunur. Yalnız dengeli yerleşim açıkken ek aktarım sınırı 16 mm yerine 8 mm olur:

    cap = predictiveMax + 8*q
    entry = smooth((relative + before) / min(0.18,before))
    geometry = max(diagonal, q*entry)

Varsayılan temel sınır 7 mm, yeni üst sınır 15 mm. Burada q yalnız iki destek aynı enine sıraya yaklaştığında ve kalkacak ayağa göre yeterince yukarıda olduğunda büyür. Genel zaman zarfı ve yük rezervi hesabı korunur; aynı sıra terimine ek yumuşak giriş, erken ve aşırı ötelemeyi azaltır. Çapraz terim, v0.19 iniş yastıklaması, kritik sönümlü konum/hız filtresi ve gerçek destek izinleri korunur. Komut fizik gövde konumunu doğrudan değiştirmez.

Karede `terrainTransferReductionMM` aynı ölçümlerle v0.19'un isteyeceği hedef normu ile yeni hedef normunun pozitif farkıdır; gerçek gövde yer değiştirmesi değildir. `terrainTransferEntry` ek giriş çarpanıdır. Özet, azaltım uygulanan adımları ve en büyük azaltım büyüklüğünü raporlar.

## 2. Ayağa özgü X/Z hedefi

Yalnız açık parkurda, enine tümsek veya çapraz sırt geometrisinde arazi genliği en az 23 mm ise, aday yolu üzerindeki eğim 0,16'yı geçtiğinde (veya önceki ofsetin sıfıra dönüşü gerekiyorsa) mevcut ayak yolu çevresinde bağımsız X/Z adayları denenir. Aktif ayak başına geçmiş kabul edilen ofset saklanır, diğer ayaklara aktarılmaz.

- Mutlak X ofseti ±18 mm, Z ofseti ±12 mm; aynı ayağın bir planından sonrakine her eksen en çok 6 mm.
- Arka/ön ayak etiketine sabit kural yerine dünya hedef konumundaki eğimi ölçer. Pozitif X eğimi ileri yürüyüşe karşı normal kuvveti, mutlak Z eğimi yanal sürüklenme riskini temsil eder.
- Aday skoru (gx,gz hedef yüzey türevleri; X,Z aday ofsetleri mm):

    score = 65*max(0,gx) + 45*abs(gz)
            + 0.10*(abs(X)+abs(Z)) + 0.05*(abs(dX)+abs(dZ))

- Önce mevcut ofsetten en fazla 6 mm ile nötre dönme adayı, ardından 6 mm komşuluk adayları karşılaştırılır. Salınım yönü ileri kalmalı; her yeni hedefte 2 mm erişim payı ve mevcut çizgisel engel güvenliği kontrol edilir. 13 salınım + 4 basış ilerleme örneği değerlendirilir. Geçerli aday yoksa eski kalkış engelleme yolu korunur; geçersiz ofset yazılmaz.
- Özel engelli parkurlarda v0.19 engel kaçınma seçici aynen korunur. Yeni enine/boyuna arazi hedefi taraması yalnız engel içermeyen açık enine/çapraz sırt parkuru için etkinleşir. Yüksek dalgalı zeminde deneysel ofsetler kötüleşme gösterdiğinden yeni seçici çalışmaz.

Ofsetler önceki izinli basıştan yeni izinli basışa salınım yatay karışım fonksiyonuyla geçer. Konum ve analitik hız birleşimleri süreklidir; bir sonraki kalkışa kadar yeni ofset korunur. Kalkış engellenirse önceki ofset korunur. Adım boyu, toplam salınım süresi, motor hız/ivme, gerilim/ısı torkları ve fiziksel 1 mm ayrılma/yeniden yüklenme şartları değiştirilmez. Öngörülen açıklık taraması da yeni X/Z yol uzunluğunu kullanır.

## Kullanım

**ARC-4 30 mm tümsek · dengeli yerleşim** kısayolu, 30 çevrimi ve üç sağlam ayağı seçer. Engebede adım planlama panelinde gerçek adım sayısı, destek kaybı, tepe gövde eğimi, ortalama net ileri hız, seçili ayağın X/Z ofseti ve aktarımın sınırlandığı adım sayısı görülür. Adım düğmeleri ölçülen tepe açıklığındaki kareyi açar. `v0.19 ile karşılaştır` yalnız `terrainPlan` seçeneğini kapatır, 30 mm zemin dahil diğer ayarları korur. Bu, aynı genişletilmiş zemin aralığında v0.19 denetleyicisinin referansıdır; v0.19 sürümünde 30 mm UI seçeneği yoktu.

CSV'de `terrain_plan_enabled`, seçilen ve önceki X/Z ofsetleri, aday sayısı, skor, ayarlanan basış ve aktarım azaltım alanları bulunur. `terrainPlan` kapatıldığında önceki fizik ve adım kayıtları aynen korunur.

## Deneyler

14 eşlenik deney çiftinde aynı girdi, 30 çevrim, 90 planlı salınım, sağ arka bacak arızası, 120 s yürüyüş (başlangıç/geçiş dahil 123,02 s) kullanıldı. Yeni denetleyici kapalı 12 tarihsel deney, v0.19 kayıtlarına ölçüm hassasiyetinde birebir eşittir. 30 mm tümsek ve 24 mm çapraz, genişletilmiş arazi deneyleri olarak ayrıca çözüldü.

| Koşul | Adım (v0.19 → v0.20) | Destek kaybı (ms) | Net X (mm) | Tepe eğimi (°) | Batarya çekişi (J) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Düz | 90 → 90 | 0,000 → 0,000 | 689,54 → 689,54 | 2,444 → 2,444 | 207,98 → 207,98 |
| Tümsek 12 mm | 90 → 90 | 0,000 → 0,000 | 723,61 → 723,61 | 2,176 → 2,176 | 207,16 → 207,16 |
| Dalgalı 12 mm | 90 → 90 | 0,000 → 0,000 | 290,27 → 290,27 | 2,881 → 2,881 | 209,74 → 209,74 |
| Çapraz 12 mm | 90 → 90 | 0,000 → 0,000 | 683,01 → 683,01 | 2,446 → 2,446 | 212,75 → 212,75 |
| Tümsek · IMU gürültüsü 2× | 90 → 90 | 0,000 → 0,000 | 724,13 → 724,13 | 2,136 → 2,136 | 207,19 → 207,19 |
| Tümsek · μ=0,45 | 90 → 90 | 0,000 → 0,000 | 782,11 → 782,11 | 2,985 → 2,985 | 203,29 → 203,29 |
| Tümsek · 0,36 Ns darbe | 90 → 90 | 0,000 → 0,000 | 724,45 → 724,45 | 5,464 → 5,464 | 207,20 → 207,20 |
| Tümsek 18 mm | 90 → 90 | 0,000 → 0,000 | 591,94 → 591,71 | 4,243 → 2,730 | 209,42 → 209,39 |
| Tümsek 22 mm | 90 → 90 | 0,000 → 0,000 | 166,00 → 166,00 | 4,135 → 2,705 | 215,77 → 215,74 |
| Tümsek 25 mm | 90 → 90 | 0,000 → 0,000 | 151,66 → 166,99 | 3,975 → 2,628 | 216,11 → 222,03 |
| Çapraz 18 mm | 90 → 90 | 0,000 → 0,000 | 518,03 → 518,03 | 2,507 → 2,507 | 220,83 → 220,83 |
| Dalgalı 18 mm | 90 → 90 | 0,000 → 0,000 | 58,87 → 58,87 | 2,056 → 2,056 | 214,85 → 214,85 |
| Tümsek 30 mm | 90 → 90 | 4,043 → 0,000 | 150,30 → 164,36 | 4,024 → 2,707 | 218,57 → 224,10 |
| Çapraz 24 mm | 90 → 90 | 0,000 → 0,000 | 342,57 → 353,52 | 2,606 → 2,641 | 227,92 → 221,60 |

- **30 mm tümsek:** 4,043 → 0 ms kayıp; 4,024° → 2,707° tepe eğimi; 150,302 → 164,357 mm net yürüyüş (%9,35 artış). Tüm 90 adım gerçek fizik olaylarıyla doğrulandı, en küçük gerçek tepe açıklığı 1,425 mm. İki salınımda yük aktarımı sınırlandı ve 27 arazi planında X ofseti kullanıldı. En büyük gerçek komut ofseti 18 mm, Z ofseti 0 mm (bu zemin Z ekseninde sabit).
- **25 mm tümsek:** 3,975° → 2,628° tepe eğimi (%33,9 düşüş), 151,661 → 166,989 mm (%10,1 artış), 0 ms destek kaybı korundu; en küçük tepe açıklığı 1,884 mm.
- **24 mm çapraz:** 90/90, 0 ms kayıp, X 18 mm ve Z 12 mm azami ofset ile iki eksenli çözüm etkin. Net X 342,566 → 353,524 mm (%3,2 artış), tepe eğimi 2,606° → 2,641°, enerji 227,925 → 221,601 J. Sınırlı öngörülü aktarım ve bağımsız ayak ofsetlerinin farklı olayları hedeflediği görünür.
- **Bedeli:** 30 mm'de 218,571 → 224,097 J (%2,5 artış); 25 mm'de 216,111 → 222,031 J (%2,7 artış). Net ortalama hız 30 mm için yaklaşık 1,37 mm/s; yokuştaki ilerleme dengesi tümüyle çözülmemiştir. 18 mm tümsek eğiminde hafif artış vardır; yeni sürüm her metriği her koşulda iyileştirmez.

Daha agresif hız seçimi araştırmasında çevrim kısaltması kalkış ve desteği bozdu; yalnız ölçülen düşük ilerlemeye göre adım adayı sınırını genişletmek 25 mm'de net mesafeyi artırsa da 30 mm'de sınırlı iyileşme sağladı ve ayrı pace/yerleşim bileşimi destek kaybı üretti. Bu deneysel stratejiler üretime alınmadı.

**Ek keşif sınırı:** 25 mm dalgalı arazi (tohum 99, 6 çevrim) eski denetleyiciyle 28,507 ms, sınırsız arazi yerleşimi prototipiyle 32,678 ms ikiden az destek üretti (18/18 adım; en az 0 temas). Bu nedenle v0.20'nin yeni X/Z taraması enine/çapraz sırtla sınırlandı. Nihai 25 mm dalgalı kısa eşlenik deneyde her iki sürüm 28,507 ms ile birebir aynı sonucu verdi; kötüleşme üretime alınmadı. Bu şiddette dalgalı zemindeki kontrol yine iyileştirilmeli. Önceki 18 mm dalgalı ana deney ise 90/90 ve 0 ms ile korundu. [Kısa keşif CSV](../examples/terrain-plan-short.csv) 30 çevrimlik matrisin parçası değildir.

CSV kayıtları: [Nominal arazi](../examples/terrain-plan-terrain.csv), [Stres](../examples/terrain-plan-stress.csv), [Yüksek arazi](../examples/terrain-plan-exploratory.csv).

## Yeniden üretme

```bash
node tests/terrain-balance.test.js
node tests/terrain-foothold.test.js
node tests/terrain-plan-integration.test.js
node tools/terrain_plan_compare.js terrain > examples/terrain-plan-terrain.csv
node tools/terrain_plan_compare.js stress > examples/terrain-plan-stress.csv
node tools/terrain_plan_compare.js exploratory > examples/terrain-plan-exploratory.csv
node tools/terrain_plan_compare.js short > examples/terrain-plan-short.csv
node tests/terrain-plan-matrix.test.js
python3 web/build.py --check
python3 tests/terrain_plan_browser.py
```

## Sınırlar

Bu versiyon simülatörün zemin haritasını ölçüm girdisi olarak kullanır. Düzensiz doğal zemin, bilinmeyen engeller, sensör gecikmesi, sürtünme kalibrasyonu ve gerçek mekanik denge ayrıca fiziksel platformda sınanmalıdır. Geometrik/yerel aday taraması küresel optimum veya engelden arınmış gerçek dünya garantisi değildir. İki teması korumak burada ölçülen dinamik denge kriteridir; devrilmeme garantisi değildir. Başarılı adımların çokluğu sürekli ya da yüksek net hız anlamına gelmez.
