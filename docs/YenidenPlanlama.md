# ThemyArc 0.19.0 — Yüksek engelde öngörülü yeniden planlama

> Bu belge v0.19 deneylerini tarihsel olarak korur. Ölçülü yük aktarımı ve bağımsız ayak hedefleri için [v0.20 arazi yerleşimi](AraziYerlesimi.md) belgesine bak.

## Sorun

v0.18'de 18 mm enine tümsekte 90 gerçek adım ve sıfır destek kaybı elde edilmişti. 22 ve 25 mm tümseklerde ise ikinci çevrimin beşinci planlı adımında (sol arka ayak, sağ arka arızalı model) gerçek açıklık 1 mm eşiğini geçemedi. 25 mm'de uyarlama açıkken ayağın tepe açıklığı 0,310 mm, toplam iki ayaktan az destek süresi 16,030 ms idi. Bu kez sorun görsel örnekleme değil, fiziksel olarak yetersiz ayrılma ve gövdenin destek doğrusu çevresindeki hareketiydi.

v0.19'un amacı aynı 30 çevrimlik deneyde gerçek 90 adımı koruyarak kalkış sırasında en az iki yük taşıyan desteği sürdürmek ve açıklık rezervini artırmaktır. Yeni denetleyici öngörülü denge ve araziye uyarlanan salınım açıkken ayrıca seçilir. Kapatıldığında v0.18 hareketi aynen korunur.

## Model

### 1. Yüksek destek doğrusu için öngörülü ağırlık aktarımı

Kalkacak ayağın ve kalan iki desteğin ölçülen dünya zemin yükseklikleri kullanılır. Salınacak ayağın kotu (h_f), desteklerin kotları (h_a,h_b) ve desteklerin gövdeye göre yatay farkı (d_x,d_z) olsun. Kot farkı milimetreye çevrilir.

```text
spread = max(0, (min(h_a,h_b) - h_f) * 1000)
sameRow = clip((abs(d_z) / hypot(d_x,d_z) - 0.9) / 0.1, 0, 1)
q = clip((spread - 12) / 3, 0, 1) * sameRow
```

Özellikle ön veya arka sıradaki iki ayak, salınacak aşağıdaki ayağın yükünü aldığında ek gövde kaydırma gerekebilir. v0.17 iki destek doğrusu üzerinde öngörülen gövde konumunun izdüşümünü kullanıyordu; çapraz geometrinin dışında ek komut sınırlandırılmıştı. Yeni kapı bu yüksek kot farkında aynı sıra desteğini de kapsar. Önceki çapraz kapı (g) ve yeni (q) birlikte yatay komut için `max(g,q)` olur. İzin verilen hedef normu `predictiveMax + 16*q` mm (nominal 7–23 mm). Mevcut yük rezervi, 0,42 s öngörü ve ikinci dereceden kritik sönümlü filtre korunur; tek filtre konum ve hız sürekliliğini sağlar. Bu yatay ek komut fiziksel konumu doğrudan atamaz, ayak hedeflerine ters yönde uygulanır. Servo ve temas fiziği değişmez.

### 2. Salınım tepesinin ve ileri basış hedefinin uyarlanması

Kalkış anında aynı geometri tekrar ölçülür. Önceki v0.18 açıklık tahmini (yerel 13 örnek, ölçülen gövde hızı ve destek eksenine göre sapma) ve aynı ayağın bir önceki gerçek tepe açıklığı kullanılır. Öngörülenen açıklık hedef açıklık + 0,5 mm'nin altındaysa veya aynı ayağın önceki açıklığı 1 mm'den az ise riskli plan seçilebilir. Her iki desteğin ölçülen normal kuvveti en az 0,5 N ise tepe fazı en çok `0.10*q` kadar öne alınır (nominal 90 ms salınımda en çok 9 ms). Toplam salınım süresi sabittir. Nominal tepe fazı en az 0,30'a kadar indirilebilir; sürekli konum ve hız birleşimleri korunur. Bu uyarlama tekrar eden ayağın bir sonraki planında geçmiş gerçek açıklığı kullanır, aynı zaman diliminde yeni bir adım uydurmaz.

Yeni kot kapısı (q≥0.5) olduğunda ileri hedef seçiciye 3 mm daha kısa hedef talebi gönderilir. Mevcut sürtünme, enerji, önceki sağlam ayak komutları ve 3/6 mm ardışık komut sınırlarıyla birleştirilerek gerçek hedef seçilir. Seçim mevcut engel/erişilebilirlik planlayıcısından önce yapılır; yol engellenirse eski fiziksel durma kararı değiştirilmez. Bağımsız yeni Z hedefi taraması eklenmemiştir; mevcut yanal yol planlayıcısı kullanılmaya devam eder.

Ölçüm kullanılamıyorsa yeni plan nominal kalır. Adım sayımı v0.18 ile aynı fizik alt adımlarıyla yapılır: önce yük, gerçek kalkış izni, en az 1 mm ayrılma ve yeniden yüklenme gereklidir. Yeni denetleyici bu eşiği veya iki destek ölçümünü gevşetmez.

### 3. Dalgalı zeminde kontrollü iniş

18 mm dalgalı zeminde yeniden temas sonrası gövdenin yukarı sekmesi iki desteğin kısa süreli kaybına yol açıyordu. Boyuna iki destek için `side=clip((abs(dx)/hypot(dx,dz)-0.9)/0.1,0,1)` ve üç ayağın zemin kotlarının toplam aralığı `reliefMM` kullanılır. Ek risk `sideRisk=side*clip((reliefMM-14)/8,0,1)`. Nominal öngörülü denetleyicinin iniş riskiyle maksimumu alınır ve kalkış öncesinde `liftFactor = 1 - predictiveCushion * max(landingRisk, sideRisk)` sabitlenir. Varsayılan yastıklama kazancı 0,16; destek kapısı eksen seçimine bağlı olduğu için yüksek aynı sıra desteğinin yatay aktarımıyla karıştırılmaz. Havada geriye dönük hedef değiştirilmez. Bu, ek kuvvet uydurmak veya çözücünün sönümünü değiştirmek yerine salınımın dikey komutunu düzenler. Ek azaltma oranı ve etkilenen adımlar telemetride izlenir.

## Kullanım

**ARC-4 25 mm tümsek · yeniden planla** kısayolu, 25 mm enine tümsek ve sağ arka bacak arızasıyla 30 çevrimlik deneyi başlatır. Engebede adım planlama panelinde fizik alt adımlarından doğrulanan adım sayısı, iki ayaktan az destek süresi ve gerçek açıklık izlenir. Her bir adımı seçerek en yakın tepe açıklığı kaydına gidilebilir. Yeniden planlama bölümünde destek aktarımının en büyük komutu, uyarlanan salınım, destek ve iniş adedi ile seçili ayağın hedef değişimleri gösterilir.

**v0.18 ile karşılaştır** düğmesi yalnız yeni denetleyiciyi kapatarak aynı koşulu tekrar çözer. Her iki karşılaştırmada temas ve adım doğrulaması aynı alt adım koşullarını kullanır. Yükseklik, sürtünme, motor/tork sınırları, batarya, IMU ve diğer ayarlar korunur.

## Sonuçlar

Tüm deneylerde sağ arka bacak arızalı, yürüyüş süresi 120 s (geçiş dahil 123,02 s), 30 çevrim ve 90 planlı salınım vardır. Kapatılmış/etkin denetleyici çiftleri aynı tohum, IMU, sürtünme, darbe ve batarya ayarlarını kullanır. 12 eşlenik çiftin tümü yeniden çözüldü; kapatılmış 12 koşu v0.18 kayıtlarına ölçüm hassasiyetinde birebir eşittir.

| Koşul | Adım (v0.18 → v0.19) | Destek kaybı (ms) | Net X (mm) | Asgari doğrulanan tepe açıklığı (mm, v0.19) | Batarya çekişi (J, v0.19) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Düz | 90 → 90 | 0,000 → 0,000 | 689,54 → 689,54 | 2,051 | 207,98 |
| Tümsek 12 mm | 90 → 90 | 0,000 → 0,000 | 723,61 → 723,61 | 2,063 | 207,16 |
| Dalgalı 12 mm | 90 → 90 | 0,000 → 0,000 | 285,12 → 290,27 | 1,952 | 209,74 |
| Çapraz 12 mm | 90 → 90 | 0,000 → 0,000 | 683,01 → 683,01 | 1,992 | 212,75 |
| Tümsek · IMU gürültüsü 2× | 90 → 90 | 0,000 → 0,000 | 724,13 → 724,13 | 2,050 | 207,19 |
| Tümsek · μ=0,45 | 90 → 90 | 0,000 → 0,000 | 782,11 → 782,11 | 2,429 | 203,29 |
| Tümsek · 0,36 Ns darbe | 90 → 90 | 0,000 → 0,000 | 724,45 → 724,45 | 2,068 | 207,20 |
| Tümsek 18 mm | 90 → 90 | 0,000 → 0,000 | 591,41 → 591,94 | 1,559 | 209,42 |
| Tümsek 22 mm | 89 → 90 | 11,897 → 0,000 | 166,02 → 166,00 | 1,916 | 215,77 |
| Tümsek 25 mm | 89 → 90 | 16,030 → 0,000 | 151,66 → 151,66 | 1,875 | 216,11 |
| Çapraz 18 mm | 90 → 90 | 0,000 → 0,000 | 517,64 → 518,03 | 2,040 | 220,83 |
| Dalgalı 18 mm | 90 → 90 | 12,977 → 0,000 | 56,30 → 58,87 | 2,554 | 214,85 |

**25 mm ana hedef:** 89 → 90 gerçek adım; 16,030 → 0 ms destek kaybı. Min. doğrulanmış tepe açıklığı 1,875 mm, en az iki eşzamanlı gerçek temas, toplam 19,430 mm azami filtrelenmiş öteleme. İki salınımın tepe fazı yeniden planlandı; en büyük değişim 0,099183 (yaklaşık 8,93 ms). Kısaltma talebi mevcut ileri hedef sınırlarıyla çakıştığı için bu deneyde gerçek adım boyu değişmedi. Ek iniş yastıklaması dahil model tüm deneylerde aynı kuralları kullanır. 18 mm dalgalı koşulda 12,977 → 0 ms; iyileşme yatay ek projeksiyon veya tepe yeniden zamanlaması olmadan gerçekleşti.

**Ödünleşimler:** 25 mm'de net yol 151,661 mm ile yaklaşık aynı, maksimum yürüyüş gövde eğimi 2,013° → 3,975°, hedef açı takip hatasının tepesi 0,264° → 3,106°, toplam batarya enerjisi 216,088 → 216,111 J. 22/25 mm ve dalgalı 18 mm koşullarında net hareket hâlâ yavaştır. Başarı burada fiziksel adım ve destek sürekliliğidir; hız ve gövde açısı performansının tamamının arttığı anlamına gelmez. Önceki v0.18 başarısız adımları doğrulanmış açıklık minimumuna dahil değildir, dolayısıyla bu sütun yalnız başarılı olaylar arasında karşılaştırılır.

Kare bazlı CSV'de `replan_landing_extra_cushion` ek kaldırma azaltma oranını, `replan_support_*` destek kapısı ve hedefini gösterir. [Nominal arazi](../examples/replan-terrain.csv), [Stres koşulları](../examples/replan-stress.csv), [Yüksek arazi](../examples/replan-exploratory.csv) kayıtları 24 uzun koşunun özetini içerir.

## Yeniden üretme

```bash
node tests/replan-support.test.js
node tests/replan.test.js
node tests/replan-integration.test.js
node tests/replan-stop.test.js
node tools/replan_compare.js terrain > examples/replan-terrain.csv
node tools/replan_compare.js stress > examples/replan-stress.csv
node tools/replan_compare.js exploratory > examples/replan-exploratory.csv
node tests/replan-matrix.test.js
python3 web/build.py --check
python3 tests/replan_browser.py
```

## Sınırlar

Denetleyici bilinen simülasyon yüksekliği alanı, ölçülen ayak teması ve gövde durumundan yararlanır. Fiziksel robot için çevre algısı, sensör gecikmesi ve gürültüsü, motor ve mekanik kalibrasyon ve güvenli deney ortamı ayrıca doğrulanmalıdır. İki ayaklı destek dinamik denge durumudur; sıfır destek kaybı her koşulda devrilmeme garantisi değildir.
