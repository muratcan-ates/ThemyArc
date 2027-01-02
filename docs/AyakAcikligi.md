# ThemyArc 0.18.0 — Araziye uyarlanan ayak açıklığı

> Bu belge v0.18 deneylerini tarihsel olarak korur. 22 ve 25 mm tümseklerde kalan fiziksel kalkış sorununa yönelik v0.19 çözümü için [Yeniden planlama](YenidenPlanlama.md) belgesine bak.

## Sorunun tanısı

v0.17, 18 mm enine tümsekte sağ arka bacağı devre dışı olan ARC-4 ile 30 çevrimde 89 adım raporlamıştı. Fizik alt adımlarını ayrı inceleyince ikinci çevrimin ikinci salınımında (beşinci adım, sol arka ayak, plan başlangıcı 8,353333 s) gerçek kalkış izni ve yeniden temas bulundu. Ayak en çok **1,040144 mm** ayrılmıştı; 1 mm eşiğini yaklaşık 4,4 ms boyunca geçti. 5 ms aralıklı görsel kayıt bunu kaçırmıştı.

| Olay | Simülasyon zamanı (s) |
|---|---:|
| Plan başlangıcı | 8,353333 |
| Kalkış izni | 8,372981 |
| En az 1 mm gerçek açıklık | 8,380429 |
| En büyük açıklık | 8,382574 |
| Yeniden yüklenme | 8,392529 |

Eski fizik denklemleri ile aynı yörüngeyi çözüp alt adım kanıtlarını topladığımızda 90/90 adım doğrulandı. Net ilerleme (601,952820 mm) ve sıfır destek kaybı aynen korundu. Bu bir **ölçüm düzeltmesidir**. Asıl kontrol hedefi, bir daha bu kadar dar zemin açıklığına yaklaşmadan adımı tamamlamaktır.

## Alt adım doğrulayıcısı

Her planlı salınım için ayrı kayıt açılır. Ham temas çözümünde:

1. Ayağın önceki veya mevcut pozitif normal yükü izlenir.
2. Yük taşımayan ayağın salınım hedefi sırasında yüzeyden en az 1 mm gerçek açıklığa ulaştığı an saklanır.
3. Kalan destekleri denetleyen gerçek kalkış izninin verilmiş olması ve ayağın yeniden yük alması gerekir.
4. En büyük gerçek açıklık, zamanı ve 1 mm üstünde yüksüz geçirilen süre kaydedilir.

Eşik önceki sürümdeki 1 mm olarak kalır. Doğrulanmış bir olay, kayıt sıklığından bağımsızdır; erken durma veya izin engeli halinde başarısız adımlar sayılmaz (atlanmış adım sayısı, denenip doğrulanmayan adımları ifade eder; henüz başlanmamış gelecek adımlar dahil değildir). Öngörülü denge açıkken sonuç paneli fizik alt adımından doğrulanan adımı gösterir. `stepAudit.sampledSteps` önceki kare tabanlı ölçümün karşılığını ayrıca saklar. Uyarlama açıkken release/ayrılma/yeniden yüklenme olayları çizim için de ayrı kareler olarak saklanır; uyarlama kapalıken eski çizim örneklemesi değiştirilmez.

## Uyarlamalı kaldırma

Öngörülü denge açıkken buna eklenen isteğe bağlı denetleyici, bir salınım başlamadan önce gövde konumu, hızı, açısal hızı ve ayağın gerçek göreli konumunu kullanır. Destek ayaklarıyla birlikte ayaklar arasındaki kot farkını, ileri hedef yol boyunca 13 yerel harita örneğini ve aynı ayağın önceki salınımda ölçülen açıklığını inceler. Bu model simülatörün yükseklik alanından örnek alır, gelecekteki çözücü sonucu kullanılmaz.

Hızlı kaldırma özellikle önemlidir: destekler arasındaki çizgi çevresindeki gövde hareketi salınan ayağı beklenenden aşağı götürebilir. Basit dönme modeliyle tahmini düşey sapma hesaplanır; ilgili tepe açıklığına güvenlik payı eklenmesi gereken durumlarda nominal salınıma sınırlı erken kaldırma komutu verilir. Yeterli destek yokken ek komut uygulanmaz.

Yükseklik düzensizliği `q = clip((max(ayaklar arası kot, iz kot farkı) − 2 mm) / 8 mm, 0, 1)` olarak ölçeklenir. Hedef açıklık `1,35 + 0,75 q` mm. Salınımın %30'undaki tahmin mevcut açıklık, nominal kaldırmanın düşey bileşeni, destek ekseni çevresindeki yaklaşık gövde düşüşü ve haritadaki yükselmenin %20'si ile hesaplanır. Tahmin açığı `1,10 q` ile ağırlıklandırılır, önceki aynı ayağın ölçülen açıklık açığıyla karşılaştırılır. Daha büyük gereksinim seçilir. İki desteğin her birinde en az 0,5 N ölçüldüğünde 0,15 mm'den küçük ek talepler yok sayılır; diğer talepler en çok 2 mm ve profilin izin verdiği toplam kaldırma sınırı (en çok 12 mm) ile sınırlanır. Ölçüm kullanılamıyorsa nominal salınım korunur. Bir sonraki aynı ayak adımında önceki gerçekten ölçülmüş açıklığı kullanarak yeniden uyarlama yapılabilir; yeni yatay hedef seçimi mevcut yürüyüş planlayıcısındadır.

Ek kaldırma yayı, salınımın ilk kısmında sıfırdan başlayıp sıfıra dönen sinüs kare eğrisidir. (u) normalize salınım zamanı, (e) ek yayın bitiş zamanı (%60) ve (B) ek komut genliği ise:

```text
ekY(u) = B sin²(πu/e)    0 ≤ u < e
ekY(u) = 0              e ≤ u ≤ 1
```

İki birleşimde konum ve hız süreklidir. Böylece geç iniş hareketi nominal yörüngeye geri döner. `baseLiftMM + boostMM` dikey komut için bir üst sınırdır; gerçek tepe açıklığıyla aynı şey değildir. Mafsal erişimi, servo hız/ivme, termal ve gerilim tork sınırları, yer tepkisi ve sürtünme fizik çözücüsünde değişmeden geçerlidir. Destek kaybı fizik alt adımında ölçülür.

## Kullanım

**ARC-4 yüksek tümsek · 90 adım** kısa yolu 18 mm tümsek, üç sağlam ayak, öngörülü denge ve salınım uyarlamasıyla 30 çevrimlik deney açar. Panelde gerçek adım sayısı, destek kaybı, en küçük tepe açıklığı, seçili ayak ve erken kaldırma komutu görülür. Bir adımı seçmek o ayağın en büyük açıklığına en yakın kaydedilen kareyi açar.

**v0.17 hareketiyle karşılaştır** aynı koşullarda yalnız uyarlamayı kapatır. Her iki taraf için fizik alt adımı doğrulayıcısı kullanılır. Böylece eski örnekleme hatası denetleyicinin performans artışı olarak sunulmaz.

CSV kaydı salınım planı, kaldırma komutu, ölçülen açıklık, alt adım zaman damgaları ve gerçek adım doğrulamasını içerir.

## Deneyler

Her koşuda sağ arka bacak arızalı, 30 çevrim, 4 s periyot, 1 kg gövde, %80 başlangıç şarjı, 25 °C motor sıcaklığı ve öngörülü denge açık. Nominal sürtünme 0,65, IMU gürültüsü 1×, tohum 42 ve ilk çevrimde ileri yönde 0,24 N·s darbe. Karşılaştırmada yalnız ek kaldırma denetleyicisi değişir. Alt adım doğrulayıcısı iki tarafta da aynıdır. Her doğrulanan adımın ölçülen en büyük zemin açıklığı alınır; tabloda bunların en küçüğü gösterilir.

| Koşul | Gerçek adım (kapalı → açık) | İkiden az destek (ms) | Min. tepe açıklığı (mm) | Net X (mm) | Batarya (J) | Uyarlanan plan |
| --- | --- | --- | --- | --- | --- | --- |
| Düz | 90 → 90 | 0,000 → 0,000 | 2,051 → 2,051 | 689,54 → 689,54 | 207,98 → 207,98 | 0 |
| Enine tümsek 12 mm | 90 → 90 | 0,000 → 0,000 | 1,898 → 2,063 | 724,69 → 723,61 | 207,16 → 207,16 | 14 |
| Dalgalı 12 mm | 90 → 90 | 0,000 → 0,000 | 1,833 → 1,950 | 294,91 → 285,12 | 209,84 → 209,73 | 26 |
| Çapraz sırt 12 mm | 90 → 90 | 0,000 → 0,000 | 1,835 → 1,992 | 685,19 → 683,01 | 212,74 → 212,75 | 20 |
| 2× IMU gürültüsü | 90 → 90 | 0,000 → 0,000 | 1,841 → 2,050 | 725,12 → 724,13 | 207,19 → 207,19 | 15 |
| Sürtünme 0,45 | 90 → 90 | 0,000 → 0,000 | 2,354 → 2,429 | 782,10 → 782,11 | 203,29 → 203,29 | 5 |
| 0,36 N·s darbe | 90 → 90 | 0,000 → 0,000 | 1,904 → 2,068 | 725,57 → 724,45 | 207,20 → 207,20 | 14 |
| Enine tümsek 18 mm | 90 → 90 | 0,000 → 0,000 | 1,040 → 1,529 | 601,95 → 591,41 | 209,24 → 209,37 | 30 |

Sekiz ana deneyin tamamında uyarlama açık 90/90 gerçek adım ve 0 ms destek kaybı ölçüldü. Düz zeminde ilave kaldırma yoktu ve eski hareket aynen korundu. Diğer yedi koşuda en küçük doğrulanan tepe açıklığı arttı.

18 mm tümsekte en küçük açıklık 1,040144 mm'den 1,528617 mm'ye yükseldi (**%46,96**). Ortalama tepe açıklığı 3,429720 → 3,576927 mm, ek yükseltme uygulanan plan sayısı 30/90. Komutun üst sınırı 9,643657 mm oldu. Net ilerleme %1,75 azaldı (601,953 → 591,408 mm); enerji tüketimi %0,064 arttı (209,240 → 209,373 J). Dalgalı 12 mm zeminde de net ilerleme %3,32 azaldı (294,910 → 285,117 mm). Bu denetleyici açıklığı iyileştirir; sabit hız, enerji veya mesafe avantajı garanti edilmez.

[Nominal karşılaştırma](../examples/clearance-terrain.csv) · [Stres karşılaştırması](../examples/clearance-stress.csv)

### Keşif koşulları

| Koşul | Gerçek adım | İkiden az destek (ms) | Min. doğrulanan tepe açıklığı (mm) | Net X (mm) |
| --- | --- | --- | --- | --- |
| Enine tümsek 22 mm | 89 → 89 | 7,935 → 11,897 | 1,532 → 2,101 | 166,32 → 166,02 |
| Enine tümsek 25 mm | 89 → 89 | 6,607 → 16,030 | 1,410 → 2,065 | 151,89 → 151,66 |
| Çapraz sırt 18 mm (tohum 173) | 90 → 90 | 0,000 → 0,000 | 1,644 → 2,040 | 525,36 → 517,64 |
| Dalgalı 18 mm (tohum 99) | 90 → 90 | 12,822 → 12,977 | 1,789 → 2,554 | 56,05 → 56,30 |

22/25 mm tümseklerde beşinci adım gerçek 1 mm açıklık eşiğini geçemedi. Ek kaldırma komutu yetersiz kaldı ve destek kaybı önceki yönteme göre arttı. Bu koşullar v0.18 hedefi dışında tutuldu; sonuçları saklandı. Tablodaki en küçük tepe açıklığı yalnız **doğrulanmış** adımlar arasındaki minimumdur, başarısız bir denemenin gerçek açıklığı bundan küçük olabilir. 18 mm çapraz sırt deneyinde 90/90 adım ve 0 ms destek kaybı devam ederken farklı bir tohumla 18 mm dalgalı zeminde 90 adım gerçekleşti ancak destek kaybı 12,822 → 12,977 ms oldu. Genel 18 mm yüksekliğe kadar her zeminde kayıpsızlık garanti edilmez. Daha yüksek veya daha karmaşık engebeler için yeni yatay basış planı, destek yükü denetimi ve salınım zamanlaması gerekiyor.

[Keşif karşılaştırması](../examples/clearance-exploratory.csv)

## Tekrar üretme

```bash
node tests/clearance.test.js
node tests/clearance-integration.test.js
node tools/clearance_compare.js terrain > examples/clearance-terrain.csv
node tools/clearance_compare.js stress > examples/clearance-stress.csv
node tools/clearance_compare.js exploratory > examples/clearance-exploratory.csv
node tests/clearance-matrix.test.js
python3 web/build.py --check
python3 tests/clearance_browser.py
```

Deneyler simülasyona özgüdür: bilinen yükseklik haritası ve simülasyondaki gerçek gövde hızı/konumu kullanılır. Gerçek donanım için derinlik algısı, odometri, sensör belirsizliği ve gecikmesi, mekanik kalibrasyon, kuvvet sensörleri ve güvenli çalışma alanı doğrulaması gerekir. İki destekli yürüyüş dinamik dengedir; destek kaybının sıfır olması devrilmeme garantisi değildir. Yeni denetleyici henüz engeller için bağımsız X/Z basış hedefini yeniden seçmez; mevcut çevrimiçi adım ve parkur planlayıcısına erken yükseklik komutu ekler.
