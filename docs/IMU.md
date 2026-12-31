# ARC-4 • Ölçümden dengeye

Bu kısayolda adım boyu başlangıçta seçilir ve koşu boyunca korunur. Her kalkışta seçim yapan v0.10 deneyi için [darbe ve kayma kılavuzunu](Toparlanma.md) aç.

**Deney sorusu** — Sağ arka ayak devre dışı kaldığında, gürültülü açı ölçümleriyle gövdeyi dengelerken enine tümsekte ne kadar ilerleyebiliriz?

[Çevrimdışı laboratuvarı](../ThemyArc.html) aç ve **ARC-4 IMU ve otomatik adım** seçeneğine gir. Daha önce robot ölçülerini değiştirdiysen önce 3B modelde **Sıfırla** düğmesine bas. Deney [başlangıç geometrisini](../examples/arc-4.json) ve [servo sınırlarını](Servo.md) kullanır. Arıza 1,000 s’de olur, 1,020 s’de algılanır. Geçiş 3,020 s’de biter. Üç yürüyüş çevrimi 15,020 s’de tamamlanır.

| İlk örnekte neyi incelemek istersin? | Denenecek işlem | Beklenen sonuç |
| --- | --- | --- |
| Filtrenin etkisi | **IMU ve denge → Açı hatalarını göster** | Ham açı hatası 0,087°, süzülmüş hata 0,017° |
| Dengeleyicinin etkisi | **Geri beslemeyi karşılaştır** | Arızadan itibaren en büyük eğilme kapalıyken 8,56°, açıkken 7,46° |
| Adım boyunun etkisi | Geri beslemeyi tekrar açıp **Otomatik adımı karşılaştır** | Geçişten sonraki ilerleme 24 mm ile 2,90 mm, 30 mm ile 38,43 mm |
| Geçişin etkisi | **Arıza anı**, **Geçiş sonu** ve **Son an** konumlarını karşılaştır | 30 mm ile arızadan itibaren 27,37 mm, geçişten itibaren 38,43 mm |

**Kapalı çevrim denge** devre dışıyken sensör kaydı, servo takibi ve ayak yükseklik uyumu sürer. Yalnızca gövde açısına bağlı yük aktarımı kapanır. **Sanal IMU** devre dışıyken gövde dengelemesi açıksa eski sürekli, hatasız açı hesabı çalışır. Bu iki anahtar farklı deneyleri seçer.

## Ölçüm modeli

[Sanal IMU](../web/imu.js) her 5 ms’de üç eksenli ivmeölçer ve jiroskop verisi üretir. İlk örnek 0 s’dedir. Fizik çözümü daha sık ve değişken aralıklarla ilerler. Olaylar ve sensör saatleri ayrı izlenir. Örneğin 1,023 s’de gelen bir arıza bildirimi 1,020 s’deki son ölçümü kullanır. Sonraki örnek 1,025 s’de gelir.

Gövdenin ileri, yukarı ve sağ yönleri sırasıyla X, Y ve Z’dir. Burun yukarı döndüğünde pitch, sağ taraf alçaldığında roll artar. İvmeölçer, dünya yukarı yönünün gövde eksenlerindeki izdüşümünü g biriminde ölçer. Jiroskop gövde eksenlerinde açısal hız ölçer. Dönüş sırası Rz(pitch) Rx(roll) olduğu için jiroskobun Y ve Z bileşenlerinden pitch hızı hesaplanırken tahmini roll kullanılır.

| 1× gürültüde eksen başına standart sapma | Örnek başına beyaz gürültü | Koşu boyunca sabit sapma |
| --- | ---: | ---: |
| İvmeölçer | 0,0015 g | 0,0001 g |
| Jiroskop | 0,12°/s | 0,015°/s |

Tohum varsayılan olarak 42’dir. Her koşu bağımsız bir sözde rastgele sayı dizisi kullanır. Çarpan 0 ile 3 arasında iki sapma türünü birlikte ölçekler. Bunlar varsayımsal deney parametreleridir. Gerçek bir sensörün kalibrasyonu, öteleme ivmesi, darbe, titreşim, sıcaklık ve iletişim gecikmesi kapsam dışıdır.

**Tamamlayıcı filtre** ilk açıyı ivmeölçerden alır. Ardından önceki ve güncel jiroskop hızlarının ortalamasıyla açıyı ilerletir. İvmeölçer açısıyla aradaki farkı her örnekte 1 − exp(−5/80) oranında düzeltir. Dengeleyicinin kullandığı açısal hızın yumuşatma zaman sabiti 4 ms’dir. Gürültü sıfır olsa bile hızın ayrık integrasyonu küçük bir açı hatası bırakabilir.

Özetteki RMSE, iki eksenin açı hatalarının kareleri toplamının ölçüm sayısının iki katına bölünüp karekökünün alınmasıyla bulunur. Gerçek gövde açısı bu hata hesabında, fizik çözümünde ve durma sınırlarında kullanılır. Grafik, ara olay karelerinde son ölçüm ile o andaki gövde açısını karşılaştırır.

## Kapalı çevrim nasıl çalışıyor?

[PD denetleyicisi](../web/feedback.js) gövdeyi yatay tutmak için her eksende **95 × tahmini açı + 0,65 × süzülmüş açısal hız** hesaplar. Açı radyan, hız rad/s’dir. Bu iki değer yeni ölçüme kadar sabittir. Denetleyici yalnızca IMU tahminlerini alır. [Temas çözücüsü](../web/rough.js) bu çıktıları her fizik adımında servo konumlarına göre ayaklara dağıtır.

1. Her yüklü ayak için düzeltme, pitch çıktısı × ileri kol ile roll çıktısı × sağ kol arasındaki farkın 100 mm’ye bölünmesidir. Her düzeltme −0,45 ile +0,45 arasında sınırlanır.
2. Düzeltilmemiş normal yüklerle ağırlıklandırılan ortalama hesaplanır. Ayak yükü **1 + ortalama − ayak düzeltmesi** ile çarpılır. Tork sınırları uygulanmadan önce toplam normal yük büyüklüğü korunur. Tek temas varsa net aktarım sıfırdır. Havada kuvvet üretilemez.
3. Sürtünme ve eklem torku sınırları uygulanır. Elde edilen kuvvetler gövdenin hareketini değiştirir. Sonraki IMU ölçümü bu hareketten üretilir.

**Ham komut / sınır** en yüksek mutlak ayak düzeltmesinin 0,45’e oranıdır. **Aktarılan yük** ise tork sınırlamasından önce yükü artan ayaklara eklenen normal yükün tüm normal yüke oranıdır. %100 ham komut, bütün ağırlığın tek ayağa geçtiğini göstermez. Bu deneyde yük paylaşımı doğrudan temas modeline uygulanır. Yük hücresi, motor sürücüsü ve fiziksel kuvvet kontrol döngüsü modellenmedi.

## Adım boyu nasıl seçiliyor?

[Adım planlayıcı](../web/stride.js) koşu öncesinde dört nötr ayak izinin her biri için ileri eksende 13 arazi noktası tarar. Arıza saati ve hangi bacağın devre dışı kalacağı bu seçime girmez. Kullanıcının verdiği üst sınır ile profilin yatay mesafesinden küçük olanı geçmeden, 12 mm’den başlayarak 3 mm aralıklı adaylar ve tam üst sınır denenir. Daha kısa bir profil uzatılmaz.

Her adayda **d** adım boyu, **s** en yüksek yerel eğim büyüklüğü, **h** tek ayak izinde görülen en büyük yükseklik aralığıdır. **L**, 1–8 mm aralığına sınırlanmış kaldırma yüksekliğidir. Mesafeler mm, eğim boyutsuzdur.

```text
puan = d − d² / 72 − ((d × s)² + 2 × h²) / L
```

İlk terim ilerlemeyi ödüllendirir. İkinci terim sabit salınım süresinde uzun adımların hız maliyetini temsil eder. Son terim en dik eğimi ve kot farkını cezalandırır. Bu sezgisel puan motor enerjisi tahmini değildir. En yüksek puanlı adım ilk hareketten itibaren sabit kalır. Dikey ayak uyarlaması yürüyüş boyunca sürer. Planlayıcı bilinen arazi fonksiyonunu kullanır. Çevrim içinde bilinmeyen zemini algılama ve yeniden planlama yoktur.

| Zemin | Genlik | 36 mm üst sınırla seçim |
| --- | ---: | ---: |
| Düz | 0 mm | 36 mm |
| Enine tümsek | 12 mm | 30 mm |
| Dalgalı | 12 mm | 27 mm |
| Çapraz sırt | 12 mm | 27 mm |

## Deney sonuçları

Her satırda dört zemin ve dört farklı bacak kaybı vardır. Her koşuda üç çevrim boyunca dokuz ayak kaldırma ve yeniden yükleme doğrulandı. Her çevrimde ileri yönde net yer değiştirme pozitifti. İki temas ölçütü, geçiş sonundan itibaren her fizik adımında en az iki ayağın yük taşımasını gerektirir. Tablodaki diğer değerler 16 koşunun aritmetik ortalamasıdır. Tepe değerleri önce her koşu için ayrı alınır.

| Deney | Sürekli en az iki temas | Arıza sonrası tepe eğim | Yürüyüşte tepe eğim | Yürüyüş mesafesi | En büyük servo hatası | Toplam enerji |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Otomatik, geri besleme kapalı | 6/16 | 9,11° | 1,85° | 74,39 mm | 4,27° | 26,47 J |
| Otomatik, geri besleme açık | 16/16 | 8,32° | 1,64° | 68,72 mm | 4,26° | 26,58 J |
| Sabit 24 mm, geri besleme açık | 16/16 | 8,19° | 1,67° | 49,10 mm | 2,85° | 26,18 J |
| Sabit 36 mm, geri besleme açık | 12/16 | 8,44° | 1,58° | 85,86 mm | 5,73° | 26,96 J |

- **Geçiş dahil** geri besleme 16 koşunun hepsinde tepe eğimi azalttı. Otomatik adım ve geri besleme birlikteyken geçiş sırasında bütün ayakların yüksüz kaldığı toplam süre koşuya bağlı olarak 21,81–76,14 ms oldu.
- **Yalnız yürüyüşte** geri besleme açıkken en büyük eğim iki durumda yükseldi. Sağ arka bacak kaybında enine tümsekte 1,849°’den 1,953°’ye, çapraz sırtta 1,717°’den 1,735°’ye çıktı. Otomatik adımda geri besleme her koşuda mesafeyi azalttı.
- **Adım seçimi** 24 mm’ye göre bütün koşularda daha fazla ilerleme sağladı. Sabit 36 mm ortalamada daha uzağa gitti ancak dört koşuda destek tek ayağa düştü. Otomatik seçimde daha düşük servo hatası ve daha fazla temas sürekliliği ölçüldü.
- **Gürültü taraması** enine tümsekte Sağ 2 ve dalgalı zeminde Sol 1 için 0, 42 ve 2026 tohumlarında 0×, 1× ve 3× çarpanlarla yapıldı. 18 koşunun tamamında üç çevrimde dokuz adım doğrulandı. 3× çarpanda filtrelenmiş açı hatası 0,048°–0,054° aralığındaydı. Bu örnekler tüm zeminleri, arıza zamanlarını veya gürültü dağılımlarını temsil etmez.

## Tekrar çalıştırma ve veri

```bash
node tests/imu.test.js
node tests/stride.test.js
node tests/feedback.test.js
node tools/feedback_compare.js > denge.csv
node tools/feedback_compare.js --long > uzun-adim.csv
node tools/feedback_compare.js --noise > gurultu.csv
```

[48 karşılaştırma](../examples/feedback-4.csv) · [16 uzun adım](../examples/feedback-long.csv) · [18 gürültü koşusu](../examples/feedback-noise.csv)

Tarayıcıdaki **Fizik CSV** kare bazında veri verir. `time_s` kareyi, `imu_time_s` son ölçüm zamanını gösterir. Bir ölçümü bir kez saymak için bu iki değerin aynı olduğu satırları al. `acc_*` ivmeölçerden çıkarılan açılar, `gyro_*` jiroskoptan çıkarılan hızlar, `imu_pitch_*` ve `imu_roll_*` filtrelenmiş açılar ve hızlardır. `control_abs` merkezleme öncesindeki en yüksek mutlak düzeltme, `load_transfer_share` aktarılan yük oranıdır. Özet CSV’lerde `failed_leg` sırayla 1 Sol 1, 2 Sağ 1, 3 Sol 2, 4 Sağ 2 olarak kodlanır.
