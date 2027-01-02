# v0.22 • Ölçülen ilerleme ve duraklama

**Amaç:** 90 gerçek adımın doğrulanması tek başına parkur geçişi değildir. Sağlıklı arka ayak yüksek tümseğin ön yüzünde kaldığında gövde üç ayakla adım atmaya devam edebilir fakat ileri yönde çok az yol alır. Bu sürüm ölçülen ilerlemeyi ayrı bir fizik sonucu olarak kaydeder ve dar kapsamda ayak hedefini uyarlar. Gerçek donanım doğrulaması değildir.

## 1. Ölçüm

`mobilityPlan:true` yalnız `stabilityPlan:true` ile etkin. Seçenek açıkça false ve üst plan etkinse denetim ölçer fakat hareketi değiştirmez; seçenek verilmezse önceki API çıktıları korunur. Eski hareket planı, temas eşikleri ve servo/enerji hesabı korunur.

Mevcut fizik çözücüsü alt-adım zaman sınırlarında gerçek dünya gövde konumu X ve Z okunur. Adım ve çevrim için işaretli X farkı (mm), yanal sürüklenme, fiziksel adım doğrulaması ve ölçüm aralığı kaydedilir. Komutlanan adım boyu veya seyreltilmiş görsel kareler mesafe olarak kullanılmaz. `completedCycles` fiziksel başlangıç ve bitiş sınırına erişmiş çevrim sayısı; `verifiedCycles` bunların üç fiziksel adımı da doğrulanan kısmıdır. Pil/başka erken duruşta kısmi gözlem ayrı kalır; kayıp ölçümler uydurulmaz.

- Ardışık iki doğrulanmış çevrimde ileri hareket 4 mm'nin altındaysa duraklama başlar.
- Ardışık iki doğrulanmış çevrimde hareket en az 8 mm ise toparlanma doğrulanır.
- Eksik adım doğrulaması veya yarım çevrim durumu belirsiz bırakır.
- Son üç ortalama, en son kesintisiz en çok üç doğrulanmış tam çevrimdir; gerçek ölçüm sayısı da verilir.

Enine tümsekte (ridge) zemin modelinin tepe dünya X konumu 120 mm. Her sağlam arka ayağın yalnız gerçek pozitif normal yükteki son ve en ileri dünya X konumu kaydedilir. Bu değerler tepeye erişim kanıtı için kullanılır, tek başlarına tüm robotun parkuru aştığına işaret etmez.

## 2. Basış planı

Açık engelsiz, en az 23 mm enine tümsek; arka bacak arızası (tek sağlıklı arka ayak); ayak komutu ve erişim taraması geçerli. Yeni karar yalnız o arka ayakta, aynı fazın bir önceki gerçek gövde X ölçümüyle (bir tam çevrim aralığı) alınır.

- Ölçülen ileri fark ≥−2 mm ve <6 mm; ayak altındaki X eğimi >0,12 iken negatif X ofset sınırı −18 yerine −30 mm'ye kadar genişletilir (pozitif sınır hâlâ +18 mm).
- Ofset, ardışık karar başına en fazla 6 mm değişir. Önceki genişletme, ilerleme <12 mm ve eğim >0,06 iken sürer; veri yoksa, önemli geri kayma veya daha iyi koşul varsa eski sınır kontrollü biçimde geri getirilir.
- Var olan 17 noktalı erişim/engel taraması, IK payı, pozitif salınım uzunluğu, zemin skoru ve iki destek kalkış izni korunur. Genişletme ancak uygun aday seçilirse uygulanır.
- Üstteki denetleyici tetikleri, bölüm 1'deki çevrim durumunun histerezisinden farklıdır; `mobilityStalled` plan kararı, `progressAudit.stalledCycles` fiziksel çevrim durumu olarak ayrı alanlardır.

Bunlar sentetik dünya konumu/eğimi ölçümleridir; gerçek robotta gereken konum kestirim doğruluğu ve kaygan/yüksek zemin birleşimleri henüz sınanmamıştır. Yeni daha geniş geometrinin donanım güvenliği iddiası yoktur.

## 3. Dört eşlenik hedef (30 çevrim, 120 s yürüyüş)

Her hedefte kapalı/açık 90/90 doğrulanmış fiziksel adım, en az 2 temas, 0 ms destek kaybı ve 0 ms sıfır temas. Açıkken 24 genişletilmiş plan kararı ve 30 mm azami arka X ofseti.

| Arıza, tümsek | v0.21 net mm | v0.22 net mm | Kazanç | Batarya çekişi J (eski → yeni) |
|---|---:|---:|---:|---:|
| Sağ arka, 25 mm | 166,989 | 178,408 | %6,84 | 222,023 → 227,227 |
| Sağ arka, 30 mm | 164,357 | 174,820 | %6,37 | 224,043 → 228,959 |
| Sol arka, 25 mm | 161,199 | 172,596 | %7,07 | 222,433 → 227,638 |
| Sol arka, 30 mm | 158,276 | 168,718 | %6,60 | 224,241 → 229,160 |

Toplam çekiş %2,19–%2,34 artar; net metre başına çekiş yaklaşık %3,9–%4,4 düşer. Tepe gövde eğimi dört koşulda aynı; sağ arka 25 mm minimum tepe açıklığı 1,883→1,756 mm, sol arka 30 mm 1,778→1,745 mm, diğer ikisinde aynı, hepsi 1 mm doğrulama eşiğinin üzerinde.

| Arıza, tümsek | İlk duraklama çevrimi | Duraklamalı çevrim | Yeni arka ayak azami yüklü X (mm) |
|---|---:|---:|---:|
| Sağ arka, 25 mm | 8 → 10 | 23 → 21 | 47,376 |
| Sağ arka, 30 mm | 8 → 10 | 23 → 21 | 40,706 |
| Sol arka, 25 mm | 7 → 10 | 24 → 21 | 47,425 |
| Sol arka, 30 mm | 8 → 10 | 23 → 21 | 40,738 |

**Önemli:** Yeni durumda gövde biraz daha ilerlese de arka ayağın ulaştığı en ileri yüklü X konumu eskiye göre az miktarda geriledi. Dört senaryoda son durum hâlâ duraklama; gerçek arka ayak 120 mm'deki tepeye ulaşmadı. Son üç çevrimin ortalaması yaklaşık 1,26–1,28 mm. Dolayısıyla daha iyi net konum, tümsekten geçiş veya ilerleme darboğazının çözümü değildir.

## 4. Ön bacak arızası: olumsuz uzun deney

25 mm dalgalı arazide (tohum 99), yeni hedef genişletme etkin değildir. Hem v0.21 hem v0.22 gerçek ölçümleri:

| Arıza | Adım | İkiden az destek | Sıfır temas | Net X |
|---|---:|---:|---:|---:|
| Sol ön | 90/90 | 1146,905 ms | 523,997 ms | 1,668 mm |
| Sağ ön | 75/90 | 54,464 ms | 4,210 ms | −32,786 mm |

Deneysel ilave iniş yastıklaması ve aynı-sıra aktarım azaltımı üç çevrimde başarılı görünse de 30 çevrimde sol önde 1104,304 ms destek kaybı, sağ önde 75/90, 25,454 ms destek kaybı ve negatif ilerleme kaldı. 8 çevrimde daha güçlü ölçülü yastıklama da 168,769 ms kayıp yarattı. Bu adaylar üretime alınmadı. Sağlam iki arka destekle öndeki ayağın yüksek kot farkındaki iniş ve gövde sekmesi, bir sonraki sürümde daha uzun ufuklu fiziksel kontrol gerektiriyor.

## 5. Regresyon ve tekrar üretim

Önceki 17 uzun senaryonun tamamında 1.530 fiziksel adım, en az 2 temas ve sıfır destek kaybı korunur. Bu grubun 13 senaryosunda fizik sonuçları önceki CSV hassasiyetinde aynıdır. Yeni iki ön arıza her iki modda ölçülmüş başarısız sınır deneyleridir; başarı grubuna dahil edilmez.

```sh
node tools/mobility_plan_compare.js exploratory ridge-25 both
node tools/mobility_plan_compare.js exploratory ridge-30 both
node tools/mobility_plan_compare.js fault all both
node tools/mobility_plan_compare.js front all both
node tools/mobility_plan_compare.js terrain all on
node tools/mobility_plan_compare.js stress all on
node tools/mobility_plan_compare.js exploratory all on
node tools/mobility_plan_compare.js ripple all on
node tests/progress-audit.test.js
node tests/mobility-foothold.test.js
node tests/mobility-plan-matrix.test.js
CHROMIUM_PATH=/path/to/chromium python tests/mobility_plan_browser.py
```

[Nominal kayıtlar](../examples/mobility-plan-terrain.csv) · [Stres kayıtları](../examples/mobility-plan-stress.csv) · [Yüksek arazi](../examples/mobility-plan-exploratory.csv) · [Dalga](../examples/mobility-plan-ripple.csv) · [Sol arka arıza](../examples/mobility-plan-fault.csv) · [Ön arıza sınırları](../examples/mobility-plan-front.csv).

Dört hedef senaryosunda ve yeni ön arızalarda her iki mod yeniden ölçülmüştür. Diğer 13 kapalı satır, v0.21 etkin denetleyici kayıtlarından alınmıştır; o sürümde olmayan ilerleme denetimi alanları boştur. Açık satırlar v0.22 fizik çözücüsünden gelir. `status=complete` yalnız adım/destek ve pozitif net hareket ölçütüdür, parkur geçişi değildir; `progress_final_status` duraklamayı ayrıca gösterir.
