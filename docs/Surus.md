# ARC-4 • Sürüş kararları, servo takibi ve batarya

İki engelli parkurda sağ ön ayak altıncı adımda sola doğru bir yay çiziyor. Diz açısının hedefi hızla yön değiştiriyor. Hız önceliğinde bu adım sırasında oluşan en büyük hata, uyarlamalı frenlemeyle **6,72°’den 3,46°’ye** indi. Aynı süre içinde ilerleme 0,04 mm azaldı. Robot iki durumda da dokuz adımı tamamladı.

## Nasıl denerim?

[ThemyArc.html](../ThemyArc.html) dosyasını indirip çevrimdışı aç. **ARC-4 akıllı sürüş ve batarya** ile normal şarjda, sağ arka bacağı devre dışı kalan robotu başlat.

1. **Sürüş ve batarya** panelinde **En büyük hataya git** seçeneğini kullan. Turuncu çizgi tepe hatasını, beyaz çizgi seçilen kareyi gösterir. Üstteki üç değer tüm deneyi özetler. Grafiğin altında o andaki şarjı ve en sıcak motoru görürsün.
2. **7. adımı** seç. Önceki aralığın en büyük hatası 3° eşiğini geçtiği için denge önceliği devreye girmiştir. Düğmeler hem seçilen kareyi hem [basış haritasını](BasisPlani.md) değiştirir.
3. **Standart frenlemeyle karşılaştır** ile aynı koşulları tekrar çalıştır. Ardından uyarlamalı frenlemeyi geri aç. Sağdaki **Sürüş önceliği** listesinden **Hız**, **Denge** veya **Enerji** seçerek otomatik kararı sabitleyebilirsin.
4. **Otomatik** seçeneğine dön. **Şarj eşiği** şarjı %20,04’e getirir. **Sıcak motor** bütün motorları 55 °C’den başlatır. **Son 18 J** şarjı %0,05’e indirir. **Normal** ayarı %80 ve 25 °C’yi geri yükler.
5. **CSV** ile zaman serisini indir. Önceki sürümün deneyini açmak için **ARC-4 engel ve enerji deneyi** kısayoluna dön.

## İki engelde ölçülen sonuçlar

Aynı 15,02 saniyelik deneyde yalnızca öncelik ve ek diz frenlemesi değiştirildi. Hata, tüm etkin eklemlerde hedef ve gerçekleşen açılar arasındaki en büyük mutlak farktır. Son üç sütun uyarlamalı frenleme açıkken ölçüldü.

| Öncelik | Standart hata | Uyarlamalı hata | Net ilerleme | En dar açıklık | Yürüyüş maliyeti |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hız | 6,72° | 3,46° | 106,47 mm | 2,68 mm | 192,36 J/m |
| Denge | 2,21° | 2,21° | 98,84 mm | 2,27 mm | 206,10 J/m |
| Enerji | 2,28° | 2,28° | 103,41 mm | 2,99 mm | 197,25 J/m |
| Otomatik | 6,55° | 3,38° | 104,30 mm | 2,34 mm | 196,19 J/m |

- **Hız** bu parkurda en uzağa gitti ve en düşük J/m değerini verdi. İlk satırdaki standart koşu önceki sürümün iki engelli, enerji seçimi açık koşusuyla aynı tepe hatasına, ilerlemeye ve açıklığa sahip.
- **Denge** bu örnekte en küçük servo hatasını verdi. **Enerji** aday adımların tahmini metre maliyetine göre çalışır. En düşük gerçekleşen tüketimi garanti etmez. Kayma ve darbe de net mesafeyi değiştirir.
- **Otomatik** normal şarjda ilk adımda hızı, kayma sonrasında 2. ve 3. adımlarda dengeyi seçti. 4–6. adımlarda hız, 7. ve 8. adımlarda denge, son adımda yeniden hız seçildi. Son şarj %79,926, toplam tüketim 7,356 mWh ve en sıcak eklem 25,54 °C ile sol arka kalçaydı.

## Robot kararını nasıl veriyor?

[Öncelik seçici](../web/priority.js) her kalkışta bir kez çalışır. Son IMU okumasından eğimi, önceki kalkıştan bu yana fizik çözücüsünün tüm alt adımlarından en büyük servo hatasını alır. İlk kararda başlangıçtan itibaren biriken hata kullanılır. Gelecekteki darbe veya temas kaybının zamanını kullanmaz.

| Karar sırası | Koşul | Uygulama |
| --- | --- | --- |
| 1. Denge | Hata ≥ 3°, eğim ≥ 2,5°, kayma, darbe veya tutunma uyarısı | Arazi hedefini koru. Uyarılar adımı kısaltabilir. |
| 2. Dengeden çıkış | Uyarısız iki ardışık kalkışta hata ≤ 2° ve eğim ≤ 1,5° | İkinci sakin ölçümde diğer seçenekleri yeniden değerlendir. |
| 3. Enerji | Şarj ≤ %20 veya en sıcak motor ≥ 50 °C | Tahmini J/m düşüyorsa en fazla 3 mm uzat. |
| 4. Hız | Önceki koşullar yok | Uygun adaylar arasından en fazla 6 mm uzayan en uzun adımı seç. |

Düşük şarj uyarısı %25’e, sıcaklık uyarısı 45 °C’ye dönünce kalkar. İki eşik arasındaki fark, küçük dalgalanmaların sürekli kip değiştirmesini önler. Sabit öncelikte de ön ayak arızası, yük aktarımı, erişim ve 30 mm adım sınırları geçerlidir. [Adım boyu](../web/online.js) iki karar arasında en çok 3 mm, sağlam bacakların son hedefleri arasında en çok 6 mm değişir.

### Diz frenlemesi ve yanal sürüklenme

[Servo izleyici](../web/servo.js) yalnızca izin verilmiş bir [yaylı salınımda](../web/tripod.js) diz hedefi yavaşlarken ek öngörü kullanır. Eklemin hedef yönünde gitmesi ve 0,2°’den fazla geride kalması gerekir. İzleyici mevcut açısal hızın ivme sınırına bölümünden durma süresini tahmin eder. Son iki hedef hızından hesaplanan yavaşlamayı bu süreye uygular. Düzeltme, hedefin ileri besleme hızını sıfıra kadar azaltabilir. Ayak alçalırken de aynı kural sürer. Basışta standart denetim kullanılır. Hız ve ivme sınırları 600 °/s ile 24.000 °/s² olarak kaldı.

[Basış planlayıcısı](../web/route.js), önceki yanal komutu ölçümden çıkarır. Aynı ayağın kalan sürüklenmesi 4 mm’yi aşarsa ileri basış aralığını kaymanın ölçülen yönünde genişletir. Engel ile bu alan arasındaki açıklık 2 mm’nin altına düşüyorsa aday elenir. Dar dönüşlerde 3 mm’den az açıklığa sahip ek yaylara puan cezası verilir. Fizik çözücüsü gerçekleşen açıklığı ayrıca denetler. Dalgalı zeminde tek engelin yanından geçerken bu kontrol, dördüncü adımda yana 20 mm yerine 24 mm açılmayı sağladı.

## Batarya ve sıcaklık hesabı

[Batarya modeli](../web/power.js) [elektrik sayacıyla](../web/drive.js) aynı motor güçlerini kullanır. Örnek kapasite 10 Wh. Başlangıç enerjisi, kapasite × 3.600 × başlangıç şarj oranıdır. Zaman adımı içinde enerji biterse fizik adımı kalan enerji / anlık güç kadar kısalır. Gövde ve sayaç aynı anda durur. Enerji kalmamışsa yalnızca ilk kare yazılır.

Her bacakta yön, kalça ve diz motorlarının sıcaklıkları ayrı hesaplanır. Modelin 12 sıcaklık değeri vardır. Isı kaynağına boşta tüketim, torkun karesiyle büyüyen kayıp, pozitif işin dönüşüm kaybı ve frenleme enerjisi eklenir. Frenleme enerjisi bataryaya geri verilmez. Arızalı bacaktaki motorlar güç çekmeden soğur.

| Varsayım | Değer |
| --- | ---: |
| Ortam sıcaklığı | 25 °C |
| Motor başına ısı kapasitesi | 8 J/K |
| Isıl direnç | 12 K/W |
| Boşta güç | 0,12 W |
| Tork kayıp katsayısı | 2 W/(N·m)² |
| Pozitif iş verimi | %75 |

Isı kaynağı her fizik alt adımında sabit kabul edilir. Motor sıcaklığı, ortam sıcaklığı ile ısıl direnç × ısı gücü toplamına 96 saniyelik zaman sabitiyle yaklaşır. Sıcak motor denemesinde 55 °C’den başlayan en sıcak motor koşu sonunda 51,20 °C’ye indi. Bu, varsayılan soğumanın etkisini de içerir.

### Sınır durumları

| Deney | Gözlenen davranış |
| --- | --- |
| Başlangıç şarjı %20,04 | Beşinci adımda enerji seçildi. Son şarj %19,967 oldu. |
| Başlangıç enerjisi 18 J | 9,838 saniyede durdu. Ölçülen tüketim 18 J. |
| Boş batarya | Süre 0 saniye. Tüketim 0 J. Kalkış kararı yok. |
| Kapalı geçit | 5,687 saniyede üçüncü kalkışa izin verilmedi. |

Duran deneylerde J/m alanı boş kalır. Yürüyüş maliyeti yalnızca üç ayaklı yürüyüşteki elektrik tüketimi ve net ileri mesafeyi kullanır. Batarya ise arıza öncesi ve geçiş dahil tüm deneyi kapsar.

## 87 kaydı yeniden oluştur

[Deney betiği](../tools/power_compare.js) [ARC-4 profilini](../examples/arc-4.json), 1 kg gövdeyi, 4 saniyelik çevrimi, 20 ms gecikmeyi, 42 numaralı gürültü tohumunu ve 0,24 N·s ileri darbeyi kullanır. Her çiftte yalnızca ek frenleme değiştirilir.

- [Normal yüzey](../examples/power-normal.csv) ve [kaygan yüzey](../examples/power-slick.csv) birlikte dört arazi, dört arıza konumu ve iki sürtünme katsayısıyla 32 açık yol çifti içerir. İki ayarın kaydedilen sonuçları her çiftte aynıdır.
- [Dört özel engel](../examples/power-posts.csv) ve [hazır senaryolar](../examples/power-demo.csv) birlikte 10 geçiş çifti ve üç erken duruş içerir. Geçişlerin 20’sinde de dokuz adım tamamlandı ve en az iki destek korundu. Tepe hata üç çiftte düştü, yedisinde aynı kaldı. Bu on çiftin ortalaması 3,53°’den 2,62°’ye indi. En küçük açıklık 2,27 mm oldu.

Depo kökünde aşağıdaki komutları çalıştır. Son komut yalnızca kayıtlı CSV’leri denetler.

```sh
set -e
out=$(mktemp -d)
for mode in normal slick posts demo
do
  node tools/power_compare.js "$mode" > "$out/$mode.csv"
  diff -u "examples/power-$mode.csv" "$out/$mode.csv"
done
node tests/power-matrix.test.js
```

Özet CSV’de `modes`, `reasons` ve `strides_mm` sırasıyla her kalkışın kipini, gerekçesini ve hedefini taşır. Değerler dikey çizgiyle ayrılır. Tarayıcı CSV’sinde `decision_error_deg` geride kalan aralığın en yüksek hatası, `tracking_error_deg` o anki hatadır. `decision_charge_pct` ve `decision_temp_c` karar anına, `charge_pct` ve `hottest_c` seçili kareye aittir. `hold_gap_mm` yalnızca sürüklenme kontrolü yapılmış ve yakın engel bulunmuşsa doludur.

## Yorum sınırları

Bu sonuçlar tek geometri ve sabit tohumla elde edilmiş simülasyon çıktılarıdır. Motor sıcaklıkları donanımda kalibre edilmedi. Batarya gerilimi, iç direnç, sürücü ve işlemci tüketimi, yaşlanma ve sıcaklığa bağlı tork düşüşü modellenmiyor. Karar eşikleri deney ayarlarıdır. Fiziksel bir motorun veya bataryanın çalışma sınırını vermez. Enerji bittiğinde deney sona erer. Sonraki düşme veya mekanik duruş hesaplanmaz.
