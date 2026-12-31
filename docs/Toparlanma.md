# ARC-4 • Darbe sonrası denge ve ayak kayması

Bu sayfadaki v0.10 koşularını **ARC-4 darbe ve kayma deneyi** kısayoluyla tekrarlayabilirsin. Yeni [kaygan zemin deneyinde](Tutunma.md) yük aktarımı da denetlenir.

**Gövde ne zaman dengeleniyor ve robot yoluna devam edebiliyor mu?** Bu iki sorunun yanıtı farklı olabilir. Örneğin kaygan tümsekte gövde 205 ms içinde dengelendi. Üç çevrimde dokuz adım komutunun altısı gerçekleşti ve robot 3,70 mm geriye gitti.

## Deneyi tekrarla

[ThemyArc.html](../ThemyArc.html) dosyasını indirip aç. Geometri değiştiyse önce **Sıfırla** düğmesine bas. **ARC-4 darbe ve kayma deneyi** kısayolu [ARC-4 profili](../examples/arc-4.json) ile aşağıdaki deneyi açar.

| Zaman | İzlenecek olay |
| --- | --- |
| 1,000 s | Sağ arka ayağın (Sağ 2) yükü kesilir. |
| 1,020 s | Denetleyici arızayı öğrenir. Sağlam üç ayak için geçiş başlar. |
| 3,020 s | Geçiş biter. İlk yeni hedef 27 mm’dir. |
| 4,100 s | İleri doğru 0,24 N·s itki uygulanır. Mor ok darbenin yönünü 200 ms gösterir. |
| 4,340 s | Gövde 100 ms boyunca toparlanma koşullarını sağlamıştır. |
| 15,020 s | Üç çevrim tamamlanır. Dokuz adım doğrulanır ve geçişten sonra net ilerleme 34,08 mm olur. |

- **Darbe** ve **Toparlanma** düğmeleri ilgili karelere gider. **Ek sönümü karşılaştır** ile aynı deneyi normal sönümle tekrarla. Toparlanma süresi 240 ms’den 470 ms’ye çıkar.
- **Adım planı ve toparlanma** içindeki dokuz düğme sırasıyla 27, 24, 27, 27, 30, 30, 30, 30 ve 33 mm hedeflerine gider. **Sabit adımla karşılaştır** ilk seçim olan 30 mm’yi korur.
- Başlangıç deneyini yeniden açıp **Kaygan zemini dene** ile sürtünme katsayısını 0,65’ten 0,25’e indir. **İlk kaymaya git** düğmesiyle çift halkalı ayağı bul. Bu koşuda 14 olayda toplam 32,90 mm kayma doğrulanır. Mesafe tüm ayakların zemine göre katettiği kayma yoludur. Gövdenin net hareketi ayrı ölçülür.
- Darbeyi kapatmak için itkiyi sıfırla. Yön için X ekseninde artı ileri, eksi geri, Z ekseninde artı sağ, eksi sol. İtki aralığı ±0,60 N·s. Darbe, geçişten sonraki ilk çevrimin %0–95 aralığında bir kez uygulanır.

## Kararlar nasıl alınıyor?

### Her kalkışta araziyi yeniden ölçme

Başlangıçta [önceki yöntemdeki](IMU.md) dört ayak iziyle adım seçilir. Arıza sonrası geçiş bitince [planlayıcı](../web/online.js) her çevrimde üç kez, sıradaki ayak kalkarken çalışır. O anki gövde konumunu ve yatay ayak ötelemesini kullanır. Yalnızca üç sağlam ayağın izlerinde, her aday için iz başına 13 yüzey örneği alır.

Varsayılan adaylar 12–36 mm arasında 3 mm aralıklıdır. Kullanıcının ve profilin üst sınırları korunur. [Puan](../web/stride.js) uzun adımı ödüllendirir, hız maliyetini, en dik eğimi ve izdeki yükseklik farkını hesaba katar. Seçim yerel ve sezgiseldir. Üç çevrim sonunda en fazla yol alınacağını garanti etmez.

Kayma ve IMU uyarısı, o anki arazi önerisini ayrı ayrı 3 mm azaltabilir. Uyarı varken hedef büyütülmez. Aynı uyarının etkisi her adımda önceki boydan tekrar düşülmez. Ardışık hedefler en çok 3 mm, sağlam ayakların son hedefleriyle yeni hedef en çok 6 mm farklı olabilir. [Ayak yörüngesi](../web/tripod.js) eski basıştan yeni basışa konum ve hız sürekliliğiyle geçer.

### Yük altında kayma

[Kayma algılayıcısı](../web/slip.js) geçiş sonundan itibaren her ayağı bağımsız izler. Tork sınırı uygulandıktan sonra yüzeye dik yük en az 0,5 N ve teğetsel hız en az 30 mm/s ise 50 ms kesintisiz hareketten sonra kaymayı doğrular. Hız 15 mm/s altına inince veya yük koşulu bozulunca olay kapanır. Devre dışı ayak sayılmaz.

İlk 50 ms kayma yoluna katılmaz. Eşzamanlı kaymalarda mesafeler toplanır, süre yalnız bir kez sayılır. Yeni bir olay bir sonraki adım kararına taşınır. Ayrıca etkin kayma ve bitişinden sonraki 450 ms boyunca uyarı korunur. Bu ölçü, eski CSV’deki anlık sürtünme sınırı göstergesinden ayrıdır.

### Darbe ve IMU tepkisi

[Çözücü](../web/rough.js) dünya düşeyinde kütle merkezinin 20 mm üstüne anlık yatay itki uygular. Kütleye bölünen itki hızı değiştirir. Uygulama noktası aynı zamanda öne veya yana dönme momentumu verir. Yön açısı sabit tutulur.

[Denetleyici](../web/resilience.js) darbe takvimini almaz. 200 Hz sanal IMU’da iki eksendeki jiroskop hızının büyüklüğü 1,6 rad/s’yi veya kestirilen eğim 2,5°’yi aşarsa uyarı verir. Önceki sekiz ölçüm 0,12 rad/s altındaysa ve son kalkıştan 200 ms’den fazla geçtiyse hız eşiği 0,7 rad/s olur. Bu ek koşul iki örnek arasındaki hızlı darbeleri yakalamaya yardım eder. Uyarı başka bir gövde hareketinden de kaynaklanabilir.

Kapalı çevrim ve ek sönüm açıkken [dengeleyicinin](../web/feedback.js) açısal hız katsayısı son uyarıdan itibaren 200 ms boyunca 0,65’ten 1,5’e çıkar. Açı katsayısı 95 olarak kalır. Son uyarıdan sonraki 450 ms içinde yeni adım kararı da uyarıyı dikkate alır.

**Ölçüm kuralları**

- Algılama zamanı, darbeden sonraki ilk 500 ms içinde eşiğin aşıldığı ilk IMU örneğidir. Bu aralıkta uyarı yoksa toparlanma süresi boş bırakılır. Aynı anda ölçülen bir darbenin gecikmesi 0 ms olabilir.
- Toparlanma, algılamadan sonra en az iki ayak yük taşırken kestirilen eğimin en fazla 1°, süzülmüş açısal hızın en fazla 0,25 rad/s olduğu kesintisiz 100 ms’nin sonudur. Süre darbe anından başlar. Tepe eğim ilk 500 ms içinde simülasyonun gerçek gövde açısından ölçülür.
- Adım için önceden yük taşıyan ayak boşalmalı, salınım sırasında zeminden en az 1 mm ayrılmalı ve sıradaki kalkıştan önce tekrar yük almalıdır. Başarılı yürüyüş için süre tamamlanmalı ve her çevrimde hem üç adım hem pozitif X ilerlemesi doğrulanmalıdır.

## Karşılaştırma sonuçları

[48 koşuluk deneyde](../examples/resilience-4.csv) dört arazi ve dört arızalı ayak seçimi üç planla sınandı. Her koşuda 1 kg gövde, 20 ms arıza algılama gecikmesi, 42 numaralı gürültü tohumu, μ = 0,65, 36 mm üst sınır ve 4,10 s’de +X yönünde 0,24 N·s itki kullanıldı. Tüm gruplarda IMU ve temel geri besleme açıktı.

| 16 koşunun ortalaması | Başlangıçta seçim | Her adımda seçim | Her adımda seçim ve ek sönüm |
| --- | ---: | ---: | ---: |
| Toparlanma | 495,00 ms | 485,94 ms | 338,44 ms |
| İlk 500 ms içinde tepe eğim | 2,336° | 2,340° | 2,348° |
| Geçişten sonra X hareketi | 70,85 mm | 68,16 mm | 68,42 mm |
| En büyük servo takip hatası | 4,252° | 4,054° | 3,995° |
| Tahmini elektrik tüketimi | 26,64 J | 26,59 J | 26,57 J |

48 koşunun tümünde dokuz adım, her çevrimde ileri hareket ve geçiş sonrasında sürekli en az iki yüklü ayak doğrulandı. Yeniden planlama açıkken ek sönüm 15 eşleşmede toparlanmayı hızlandırdı, birinde süre aynı kaldı. Ortalama süre %30,35 kısaldı. Tepe eğim ortalaması hafif yükseldi. Ek sönüm kapalıyken yalnızca yeniden planlamayı açmak 16 eşleşmenin 14’ünde net ilerlemeyi azalttı.

| Ek deney | Gözlem |
| --- | --- |
| [16 darbesiz koşu](../examples/resilience-quiet.csv) | IMU uyarısı oluşmadı. Her koşu dokuz adımla tamamlandı. |
| [20 zamanlama denemesi](../examples/resilience-timing.csv) | Dört yön ve beş zamanlamada darbe ilk uygun IMU ölçümünde algılandı. Gecikme 0–4 ms, toparlanma 191–240 ms oldu. Tek çevrimde üçer adım gerçekleşti. Beş koşuda destek kısa süreliğine tek ayağa indi. |
| [24 yön ve sürtünme denemesi](../examples/resilience-stress.csv) | Sağ 2 arızalı, enine tümsek, ek sönüm açık. Dört yönde μ = 0,65, 0,35 ve 0,25 için başlangıçta seçim ile her adımda seçim karşılaştırıldı. |

**Kaygan zemindeki sınır** — μ = 0,35 ve 0,25 için sekiz eşleşmede yeniden planlama, doğrulanmış kayma yolunu ortalama 51,18 mm’den 27,21 mm’ye düşürdü. Ortalama net X hareketi ise +0,43 mm’den −13,69 mm’ye geriledi. İki yöntem de bu sekiz durumda yürüyüş ölçütünü karşılayamadı. Gövdenin dengelenmesi, ayağın yükten kurtulduğunu veya robotun ilerlediğini kanıtlamıyor.

Bu sonuçlar bilinen bir arazi yüzeyi ve simülatörün verdiği ayak yükleri, konumları ve hızlarıyla elde edildi. Sanal ivmeölçer yalnızca yerçekimi yönünü ve gürültüyü içeriyor. Darbeye bağlı öteleme ivmesi, gerçek sensör gecikmeleri ve fiziksel motor davranışı donanımda doğrulanmadı.

## Kayıtları yeniden üretme

[Deney betiğini](../tools/resilience_compare.js) Node.js ile depo kökünden çalıştır. Dört dizi toplam 108 kayıt içerir. Bazı başlangıç koşulları diziler arasında ortaktır.

~~~sh
node tools/resilience_compare.js > darbe.csv
node tools/resilience_compare.js --quiet > darbesiz.csv
node tools/resilience_compare.js --timing > zamanlama.csv
node tools/resilience_compare.js --stress > surtunme.csv
~~~

Özet CSV’de `completed` sürenin tamamlandığını, `walked` yürüyüş ölçütünün karşılandığını gösterir. Arayüzün kare bazlı CSV’sinde `stride_mm` başlangıç seçimini, `target_stride_mm` son komutu ve `terrain_stride_mm` o adımdaki arazi önerisini verir. `leg_1_confirmed_slip` gibi alanlar ayağa özgüdür. `slip_path_m` metre, `slip_union_s` saniye cinsindedir. `impact_now`, `impact_detected`, `reacting` ve `recovered` alanları darbe, algılama, müdahale ve toparlanmayı ayırır.
