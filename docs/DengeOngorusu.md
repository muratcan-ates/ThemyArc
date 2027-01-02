# ThemyArc 0.17.0 — Öngörülü denge ve ağırlık aktarımı

> **v0.18 ölçüm düzeltmesi:** Aşağıdaki 89 adım, v0.17 kare tabanlı ölçümünün tarihsel sonucudur. Fizik alt adımları aynı yörüngede 90 gerçek adımı doğruladı. Ayrıntı için [araziye uyarlanan ayak açıklığı](AyakAcikligi.md).

## Amaç ve karşılaştırma

ARC-4'ün sağ arka bacağı devre dışı kaldığında kalan üç ayağın 30 çevrim boyunca 90 gerçek adımı doğrulamasını hedefliyoruz. Bir ayağın salınımda olduğu sırada diğer ikisinin taşıdığı yük özellikle kalkış ve iniş çevresinde önemlidir. Ölçütler aynı fizik çözücüsünden gelir. Başarı için üç adımın her çevrimde doğrulanması, pozitif toplam net X ilerlemesi, en az iki pozitif yük taşıyan temas, ikiden az destekle geçirilen toplam sürenin sıfır olması ve deneyin erken durmaması gerekir.

v0.16 ile enine tümsekte 30 çevrim ve 90 adım tamamlandı. Bununla birlikte yürüyüşün 64,217859 ms'lik bölümünde yalnız bir ayak yük taşıdı. İlk destek kayıpları, birinci salınımın bitiminden kısa süre sonra gözlendi. Kalkış izni anında yeterli yük bulunması, inişten sonraki destek kaybını tek başına önleyemedi.

Yeni denetleyici mevcut hedef kaydırmaya eklenir. Kapatıldığında eski yörünge, enerji, temas ölçümü ve diğer kontrol seçenekleri korunur.

## Model

### Destek yükünün öngörülmesi

Üç sağlam ayağın sırası sabittir. Her kalkıştan önce bırakacak ayak ve kalan iki destek belirlenir. Denetleyici son örneklerdeki ayakların gövdeye göre yatay konumlarını, normal temas yüklerini ve gövdenin yatay hızını kullanır. Nominal ileri bakış penceresi 0,42 s, iniş sonrasındaki izleme süresi en çok 0,31 s. Öngörü penceresi dışında hedef düzeltme sıfıra döner. Daha kısa çevrimlerde pencere otomatik daraltılır. Yeni komutlar en çok 200 Hz hızında hesaplanır. Denetleyici gelecekteki gerçek kuvvet veya temas sayısını okuyamaz.

İki destek ayağının ölçülen yatay konumları $a,b$ ve 50 ms sonraki yaklaşık gövde konumu $p=0,05v$ için destek doğrusu üzerindeki boyutsuz koordinat şöyle hesaplanır.

$$
u = \frac{(p-a)\cdot (b-a)}{\|b-a\|^2}
$$

İki ayağa paylaştırılan yükte uçlara fazla yaklaşmamak için $u$ değerinin 0,28–0,72 aralığına kırpıldığı nokta $m$ kullanılır. Gövdenin $m$ noktasına uzaklığı ve $u$ değeri, ağırlık $mg$ ile yaklaşık bir yük rezervi üretir. Ölçülen normal kuvvetlerin azalma hızı ayrıca 18 ms ileri taşınır. Denetleyici iki tahminin daha küçüğünü kullanır. Bu yük rezervi fizik modelindeki gerçek temas kuvvetinin ayrı bir kestirimidir. İstatistiksel olarak kalibre edilmiş bir düşme olasılığı değildir.

### Desteğin geometrisine göre düzeltme

İki destek noktasının farkı $(d_x,d_z)$ için boyutsuz geometrik ölçek

$$
q=\operatorname{clip}\left(\frac{|d_xd_z|/(d_x^2+d_z^2)-0,19}{0,12},0,1\right)
$$

olarak hesaplanır. Aynı eksene yakın destek çiftinde $q$ düşük olduğunda mevcut yük aktarımı korunur. Çapraz destek doğrusu yaklaştıkça ilave kaydırma artar. İlk prototip bütün yönlerde aynı kazancı kullandığında dalgalı zeminde 29,09 ms destek kaybı ve yüksek eklem takip hatası oluştu. Bu geometrik çarpanla son prototip dalgalı zeminde kayıpsız yürüdü. Çarpan ayakların ölçülen konumlarına bağlıdır.

### Yatay kaydırma ve kontrollü iniş

Tahmin edilen yük düşükse destek doğrusu üzerindeki hedef ile gövdenin öngörülen konumu arasındaki farktan ilave yatay öteleme üretilir. Nominal kazanç 0,5 ve komut normu en fazla 7 mm. Risk bayrağı tahmini yük ağırlığın %25’inin altındaysa açılır. Kaydırma hedefinin yük rezervi çarpanı $\operatorname{clip}((0,35mg-N_{\min})/(0,22mg),0,1)$ olarak hesaplanır ve geometrik çarpanla birlikte uygulanır. Kalkış civarında yumuşakça yükselir, inişten sonra söner. Kritik sönümlü ikinci dereceden filtre ($\omega=15\,\mathrm{s}^{-1}$) hedefin konum ve hızını sürekli tutar.

Ayak hedefleri gövdeye göre ters yönde kaydırılır. Basan ayakların yüzeyle etkileşimi gerçek gövde hareketini üretir. Salınan ayak için önceden seçilen kaldırma oranı iniş darbesini azaltabilir. Kaldırma oranı en az 0,84 ve en çok 1’dir. Geometri çarpanı ile hedefe uzaklık arttıkça küçülür. Oran kalkıştan önce sabitlenir. Servo hız ve ivme sınırları, eklem erişimi, gerilim/ısıl tork sınırları, sürtünme ve gerçek temas denklemleri her zamanki gibi uygulanır.

### Destek sayımı

Pozitif yük taşıyan ayak sayısı her fizik alt adımında ölçülür. Çevrim başına en az destek ve ikiden az ayakla geçen süre integrasyon aralığı üzerinden birikir. Kaybın başladığı anda da çizim karesi kaydedilir. Uzun deneyler için seyreltilen görsel örnekler bu süreyi değiştirmez.

## Kullanım

**ARC-4 öngörülü denge · 90 adım** kısa yolunu aç. 30 çevrim, enine tümsek ve öngörü etkin olarak başlar. Öngörülü denge panelinde doğrulanan adım, gerçek destek kaybı süresi, en büyük gövde kaydırması ve ek kaydırma yapılan ve yumuşatılan adım sayılarını görebilirsin. Her çevrimin destek kaydına tıklayarak o çevrimin başına git. **En düşük tahmine git** düğmesi öngörünün en düşük yük gösterdiği anı açar. **Öngörü kapalıyken karşılaştır** aynı ayarlarla eski yöntemi çalıştırır. İki sonuçtaki toplam ilerleme, adım sayısı, destek kaybı ve bataryadan çekilen enerji birlikte gösterilir.

CSV çıktısına öngörü ayarı, öngörülen ayak ve destek çifti, kalan kalkış zamanı, öngörülen en düşük normal yük, risk işareti, anlık ve hedef X/Z düzeltmeleri, kaldırma oranı, geometri çarpanı ve aktif düzeltme işareti eklenmiştir.

## Nominal deneyler

Sağ arka bacak arızası, 30 çevrim, 4 s periyot, 1 kg gövde, 12 mm engebe (düzde 0 mm), $\mu=0,65$, IMU gürültü ölçeği 1, tohum 42, ileri yönde 0,24 N·s darbe, %80 başlangıç şarjı ve 25 °C motor sıcaklığı kullanıldı. Yürüyüş 120 s, arıza ve geçiş dahil deney 123,02 s sürüyor. Her iki taraf bağımsız olarak başlar. Tek değişken öngörü seçeneğidir.

| Arazi | Adım (kapalı → açık) | İkiden az destek (ms) | Net ilerleme (mm) | Batarya tüketimi (J) | En büyük servo hatası (°) |
| --- | --- | --- | --- | --- | --- |
| Düz | 90 → 90 | 0 → 0 | 691,40 → 689,54 | 207,45 → 207,98 | 0,74 → 0,89 |
| Enine tümsek | 90 → 90 | 64,218 → 0 | 705,40 → 724,69 | 208,38 → 207,16 | 0,96 → 0,70 |
| Dalgalı | 90 → 90 | 0 → 0 | 320,38 → 294,91 | 209,38 → 209,84 | 5,28 → 5,28 |
| Çapraz sırt | 90 → 90 | 0 → 0 | 687,53 → 685,19 | 212,06 → 212,74 | 0,76 → 0,91 |

Öngörü açıkken dört koşuda da minimum iki destek korundu. Arıza sonrası geçiş süreleri bu yürüyüş hesabına dahil değildir. Tümsek entegrasyon testinde her çevrimin ayrı ayrı pozitif net ilerlediği de doğrulandı. Tümsekte ek yatay kaydırmanın tepe büyüklüğü 6,385 mm oldu, 60 salınımın kaldırma hedefi yumuşatıldı. Dalgalı zeminde ilerleme %7,95 azaldı. Bu arazide tepe gövde eğimi 2,19°'den 2,89°'ye çıktı. Kontrolün amacı destek kayıplarını azaltmaktır, her koşuda hız veya enerji avantajı garanti edilmez.

## Stres deneyleri

Aynı 30 çevrimlik tümsek deneyinin dört ayrı değişkeni sınandı.

| Değişken | Adım (kapalı → açık) | İkiden az destek (ms) | Net ilerleme (mm) | Batarya tüketimi (J) |
| --- | --- | --- | --- | --- |
| 2× IMU gürültüsü, tohum 84 | 90 → 90 | 64,879 → 0 | 705,53 → 725,13 | 208,47 → 207,19 |
| Sürtünme 0,45 | 90 → 90 | 0 → 0 | 779,57 → 782,10 | 203,73 → 203,29 |
| Darbe 0,36 N·s | 90 → 90 | 64,526 → 0 | 706,25 → 725,57 | 208,42 → 207,20 |
| 18 mm tümsek | 89 → 89 | 52,670 → 0 | 568,52 → 601,95 | 210,62 → 209,24 |

Sekiz açık denetleyici koşusunun sekizinde de destek kaybı sıfır, yedisinde 90/90 adım. 18 mm tümsekte 89/90 adım tamamlandı. Destek kaybı önlendi, ancak bir adım doğrulanmadı. Bu adımın neden tamamlanmadığının ayrı incelenmesi gerekiyor.

## Tekrar üretme

Aşağıdaki komutlar repo kökünde çalıştırılır. v0.18 ve sonrasında bu karşılaştırma aracı tarihsel CSV uyumluluğu için eski kare tabanlı adım sayısını kullanır. Yeni alt adım audit sonuçlarını görmek için `tools/clearance_compare.js` çalıştırın.

```bash
node tests/predictive.test.js
node tests/predictive-integration.test.js
node tools/predictive_compare.js terrain > examples/predictive-terrain.csv
node tools/predictive_compare.js stress > examples/predictive-stress.csv
node tests/predictive-matrix.test.js
python3 web/build.py --check
python3 tests/predictive_browser.py
```

[Nominal arazi sonuçları](../examples/predictive-terrain.csv) ve [stres koşulları](../examples/predictive-stress.csv) tek tek ölçülen değerleri içerir. Playwright testinde çevrim seçimi, gerçek 90 adım, karşılaştırma, CSV, dar ekran ve Worker/WebGL kapalı kullanım kontrol edilir.

## Model sınırları

- Öngörü için simülasyondaki gövde yatay hızı, ayak konumu ve normal yük kullanılmaktadır. Gerçek donanımda bu verilerin sensör ve odometriyle kestirilmesi gerekir.
- Örnek IMU gürültüsü, değişen tutunma, motor sıcaklığı ve batarya gerilimi simüle edilir. Gerçek sensör gecikmeleri ve kalibrasyon hataları henüz bütünüyle modellenmemiştir.
- İki temas çizgi oluşturur. Sıfır destek kaybı, her anda pozitif üçgen kararlılık marjı veya gerçek robotta devrilmeme garantisi vermez.
- Eğim, basış doğrultusu, zemin profili, yük ve darbeler değiştikçe tahmin hatası artabilir. Sonuçlar yalnız burada listelenen simülasyon koşullarına aittir.
