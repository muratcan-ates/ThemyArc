# ARC-4 v0.13 • Ayak teması ve kurtarma

[Demoyu indir](https://github.com/muratcan-ates/ThemyArc/raw/refs/heads/main/ThemyArc.html) ve **ARC-4 ayak teması ve kurtarma** düğmesine bas. Grafikler ve düğmeler tamamlanmış bir simülasyonu gösterir. Her ayar değişikliğinde koşu yeniden hesaplanır.

## Örnek koşuyu oku

Sağ 2, yani sağ arka bacak 1,000 s anında devre dışı kalır. Arıza 20 ms sonra bildirilir. 3,020 s anında üç ayaklı yürüyüş başlar. 4,100 s anında ileri yönde 0,24 N·s itki uygulanır. Ardından Sol 1’in altındaki yüzey 9 mm alçalır.

| Paneldeki olay | Zaman | Gözlem |
| --- | ---: | --- |
| Temas kaybı | 4,820 s | Sol 1’in normal yükü sıfıra iner. Diğer iki ayak gövdeyi destekler. |
| Arama başladı | 4,821 s | Yük kaybı ve açıklık artışı doğrulanır. İleri ve aşağı hareket başlar. |
| İlk yük | 4,837 s | Sol 1 en az 0,5 N taşır. Yeniden sıçrama hâlâ mümkündür. |
| Yük doğrulandı | 4,857 s | Yük en az 20 ms kesintisiz sürmüştür. |

**Kurtarma kapalıyken dene** aynı yüzeyleri, motor uyarlamasını, darbe ve düşüş zamanlarını korur. Yalnız kurtarma komutunu değiştirir. Örnekte doğrulama 49,52 ms yerine 37,14 ms sürer. **v0.12 ile karşılaştır** ortak sürtünme tahminine döner, yeni motor uyarlamasını ve otomatik kurtarmayı birlikte kapatır. Düşüş ve bağımsız yüzeyler bu karşılaştırmada da fizik modeline uygulanır.

## Her ayak nasıl ölçülüyor?

**Ayaklara farklı sürtünme uygula** seçiliyken Sol 1, Sağ 1, Sol 2 ve Sağ 2’nin her birine 0–1,2 arasında bir katsayı verilebilir. **Yürüyüş sırasında sürtünme** menüsü ikinci bir yüzeyi tüm ayaklara veya tek sağlam ayağa uygular. Giriş ilk çevrimin ortasında, eski değere dönüş ikinci çevrimin ortasındadır. Bir çevrim seçilirse dönüş gerçekleşmez.

- [Temas modeli](../web/rough.js) her ayağın teğetsel kuvvetini kendi sürtünme katsayısı ile normal yükünün çarpımında sınırlar. Ardından eklem tork sınırını uygular.
- [Bağımsız tahmin](../web/foot-grip.js) her ayağın kuvvet, yüzey normali, teğetsel hız ve tork sınırı geçmişini ayrı işler. Uygulanan katsayı, değişim takvimi ve düşüş zamanı ölçüm girdileri arasında yer almaz.
- Ayak en az 0,5 N yük ve 30 mm/s teğetsel hızla, tork sınırlaması olmadan, kesintisiz 10 ms sürtünme sınırında kaldığında kuvvet oranı doğrulanır. Yeterli kayma yoksa yalnız bir alt sınır bulunabilir. Önceki tahmin çelişen kanıta kadar saklanır. Yüksüz süreler birleştirilmez.
- Ayak kartlarındaki **Yüzey** değeri simülasyonun kullandığı katsayı, **Tahmin** ölçülen değerdir. Bir ayağın teması yoksa son tahmini yeni bir ölçüm gibi yorumlama. Arızalı ayak yürüyüş kararından çıkarılır.

[16 karma yüzey koşusunda](../examples/contact-mixed.csv) her arazi için bir sabit dağılım ve üç ayrı tek ayak değişimi denendi. Başlangıç değerleri 0,65 / 0,25 / 0,45 / 0,55 idi. Sağ 2 arızalıydı. On iki geçiş deneyinde giriş ve dönüş yalnız hedef ayakta kaydedildi. Dört sabit koşuda sahte değişim oluşmadı. On altı koşuda da dokuz adım tamamlandı ve en az iki ayak yük taşıdı.

## Arazi ve motor komutları

[Adım denetimi](../web/traction.js) nominal ayak yerlerindeki kotları, arızanın hangi tarafta olduğunu ve ölçülmüş tutunmayı kullanır. İyi tutunan ayak kalktığında geride en az 0,10 daha düşük katsayılı, 0,50’nin altında bir destek kalıyorsa adım seçiminde 3 mm pay bırakılır. Katsayı düşüşünde 6 mm, yükselişinde 3 mm pay istenir. Payların en büyüğü kullanılır. Erişim, kayma ve ardışık adımlar arasındaki değişim sınırları da son seçimi etkiler.

- **Ön bacak arızasında** ikinci ayağın ileri hareketi salınımın %96’sına yayılır. [Yörünge](../web/tripod.js) ilk ve son hızları koruyarak dizin hareket süresini ayarlar. Ayak izi aşağıda kaldıkça düzeltme büyür. Düşük ilk tutunmada gövde 8–10 mm daha alçalır.
- **Arka bacak arızasında** iyi tutunmayla başlayan deneylerde ek boyuna kaydırma ertelenir. İlk düşük tutunma ölçümünden sonra 700 ms içinde devreye girer. Yanal kaydırma sürer. İki ön destek de tek arka ayaktan daha kaygansa ve arka ayağın tutunması düşükse ikinci kalkışın tepe noktası salınımın %40’ından %38’ine çekilir.
- Hareket izinleri ve servo sınırları korunur. Hız 600°/s, ivme 24.000°/s² ve tork 1,2 N·m ile sınırlıdır. Komut eğrisi ve hız türevi birlikte hesaplanır. Ayarlar seçilen deneylerde sınanan kurallardır. Amaç adımları ve desteği korurken eklem takip hatasını azaltmaktır.

### v0.12 ile eşleştirilmiş 50 koşu

Her hücrede soldaki sonuç [v0.12](DegisenZemin.md), sağdaki v0.13 içindir. Takip hatası her koşuda tüm etkin motorlar boyunca ölçülen en büyük mutlak açı farkıdır. Tabloda bu tepe değerlerinin aritmetik ortalaması verilir. Mesafe geçiş bittikten sonraki net ileri harekettir. Kayma, ayakların doğrulanmış toplam kayma yoludur.

| Koşul | Sayı | Takip hatası (°) | İlerleme (mm) | Kayma (mm) |
| --- | ---: | ---: | ---: | ---: |
| [Normal, μ = 0,65](../examples/contact-normal.csv) | 16 | 4,13 → 2,32 | 71,15 → 68,97 | 0,02 → 0,62 |
| [Kaygan, μ = 0,25](../examples/contact-slick.csv) | 16 | 6,66 → 4,42 | 92,58 → 92,58 | 21,41 → 16,79 |
| [Değişen yüzey](../examples/contact-surface.csv) | 10 | 4,43 → 4,22 | 93,62 → 91,02 | 10,34 → 10,84 |
| [Dört darbe yönü](../examples/contact-directions.csv) | 8 | 5,47 → 5,47 | 116,33 → 116,33 | 9,59 → 9,59 |
| **Tüm kayıtlar** | **50** | **5,21 → 3,87** | **89,73 → 88,52** | **10,46 → 9,28** |

İki sürüm de 50 koşuda üç çevrimin her birinde ileri gitti, dokuz adımı tamamladı ve en az iki teması korudu. Ortalama hata %25,7 azaldı. Normal zeminde ortalama ilerleme 2,18 mm azaldı ve kayma 0,60 mm arttı. Bu grupta tek koşudaki en yüksek hata 5,28°’den 5,29°’ye çıktı. Kaygan zemindeki en yüksek hata 11,77°’den 5,74°’ye indi. Dört yöndeki itki grubunda takip hatası değişmedi.

## Ani temas kaybı

[Deney düzeneğinde](../web/contact-lab.js) sağlam bir ayağın altı ilk yürüyüş çevriminin seçilen anında bir kez 0–25 mm alçalır. Sıfır, düşüşü kapatır. Turuncu halka yeni kotu, kesikli halka eski kotu gösterir. Yüzey ayakla birlikte hareket eden bir test düzlemidir. İleride yeniden basılacak bir çukurun konumunu modellemez.

1. [Kurtarma denetimi](../web/rescue.js) planlı salınımları ve inişten sonraki 30 ms’yi dışarıda tutar. Sonraki kalkışa en az 160 ms kalmalıdır.
2. En az 12 ms boyunca 0,5 N taşıyan ayak tamamen boşalır, ölçülen açıklık en az 1 mm artıp 0,5 mm’yi aşar ve diğer iki ayağın da yükü pozitif kalırsa kayıp adayı oluşur. İki desteğin de en az 0,5 N taşıdığı kesintisiz 1 ms doğrulanana kadar hareket başlamaz. Denetleyici en fazla 10 ms bekler. Desteklerden biri tamamen boşalırsa aday iptal edilir.
3. Ayak 16 ms’de 2 mm ileri yönelir. Ölçülen kot değişimi 0,5 mm çözünürlükle ve en fazla 12 mm aşağı hareketle karşılanır. Son sıradaki ayağın veya tek kalan ön desteğin inişi 46 ms, diğerlerininki 36 ms sürer. Destekler kısa süreliğine en fazla 0,5 mm uzatılır. Tüm komutlar gerçeklenen eklem hareketi üzerinden temas kuvveti üretir.
4. Normal yük en az 20 ms boyunca 0,5 N veya üstünde kalınca arama başarılıdır. Arama 150 ms sonunda doğrulanamazsa süre aşımı kaydedilir. İleri düzeltme yumuşakça geri çekilir. Başarıdan sonra komşu ayağın erişimini korumak için kot farkı ortak çömelmeyle karşılanır. Bir koşuda en çok bir kurtarma adımı denenir.

### 9 mm düşüşte eşli karşılaştırma

[Dört arazi ve üç sağlam ayak için 12 çift, ayrıca açılıştaki karma yüzey için bir çift](../examples/contact-rescue.csv) kullanıldı. Sağ arka bacak arızalıydı. Düşüş ilk yürüyüş çevriminin %45’inde gerçekleşti. İlk yük ve doğrulama süreleri iki durumda da aynı bağımsız ölçümden, düşüş anına göre hesaplandı.

| Ölçüm | Kurtarma kapalı | Kurtarma açık |
| --- | ---: | ---: |
| İlk 0,5 N’a kadar ortalama süre | 50,04 ms | 22,99 ms |
| Kesintisiz yükün doğrulanmasına kadar ortalama süre | 70,09 ms | 43,04 ms |
| Ortalama tepe gövde eğimi | 3,96° | 2,37° |
| En az iki desteğin korunduğu koşu | 11/13 | 13/13 |
| Dokuz adım ve üç çevrimde ilerleme | 13/13 | 13/13 |
| Ortalama elektrik enerjisi | 26,45 J | 26,54 J |

İlk yük ve doğrulama 13 çiftin her birinde daha erken gerçekleşti. Kurtarma başlangıcı kayıptan ortalama 1,07 ms sonraydı. Düşüş uygulanmayan 66 kayıtta yanlış kurtarma tetiklenmedi. Denetimin kapalı olduğu koşuda da bacak gövdenin hareketiyle yeniden yük alabilir.

### Farklı bacaklar ve düşüş zamanları

[12 ek çiftte](../examples/contact-variation.csv) arızalı bacağın dört seçimi de denendi. Her arıza için çapraz ayak ilk çevrimin %18’inde 6 mm, aynı sıradaki ayak %54’ünde 8 mm ve son ayak %83’ünde 10 mm aşağı indi. Arazi enine tümsek, dalgalı yüzey veya çapraz sırttı. Bu gruptaki denemelerle tek ön desteğin iniş süresi ve hafifleyen destek için bekleme kuralı ayarlandı.

- Yük doğrulama ortalaması 65,50 ms’den 42,96 ms’ye indi. Her iki desteği koruyup dokuz adımı tamamlayan koşu sayısı 7/12’den 12/12’ye çıktı. Ortalama ilerleme 71,47 mm’den 69,60 mm’ye düştü.
- Sol arka bacak arızasında sağ arka ayağın altı 8 mm düştüğünde ön desteklerden birinin yükü 0,41 N’a indi. Yük yeniden doğrulanınca kurtarma 6,06 ms sonra başladı. Temasın doğrulanması 60,00 ms’den 43,08 ms’ye indi.
- İki gruptaki 25 çift birlikte değerlendirildiğinde ortalama yük doğrulama süresi 67,88 ms’den 43,00 ms’ye indi. Her çiftte kurtarma açıkken hem ilk yük hem doğrulama daha erken gerçekleşti. İki temas ve dokuz adım ölçütlerini birlikte karşılayan koşular 18/25’ten 25/25’e çıktı. Bunlar geliştirme sırasında kullanılan deneylerdir.

## Tekrar çalıştırma

Depo kökünden Node.js ile çalıştır. Kayıtlar farklı deney gruplarında aynı koşulu tekrar içerebilir. Eşleştirme arazi, arızalı bacak, sürtünme, ikinci yüzey ve darbe ile yapılır. İlk altı grupta IMU tohumu 42, ek düşüş grubunda 71’dir. Önceki sürüm için ilgili `adaptive-*.csv` dosyasında `adaptive=1` satırları kullanılır.

```sh
for mode in normal slick surface directions mixed rescue variation
do
  node tools/contact_compare.js "$mode" > "$mode.csv"
  diff -u "examples/contact-$mode.csv" "$mode.csv"
done
node tests/contact-matrix.test.js
```

`walked=1` dokuz doğrulanmış adım ve üç pozitif çevrim gerektirir. Ayrıca `walk_min_contacts >= 2` koşulunu kontrol et. Temas sayısı pozitif normal kuvvetleri sayar. Hareket izni ve yeniden yüklenme için kullanılan 0,5 N eşiği daha sıkıdır. Kurtarma komutu dokuz planlı adıma eklenmez. `stable_load_ms` düşüşten itibaren doğrulama süresidir. `rescue_confirmed` yalnız denetimin kendi başarı kaydıdır. [Kare kayıtları ve diğer testler](Testler.md) ayrıca incelenebilir.

## Deneyin sınırları

Bu karşılaştırmalar [tek ARC-4 geometrisi](../examples/arc-4.json), 1 kg gövde, 4 s çevrim, 30 mm adım sınırı, 200 Hz gürültülü IMU ve 0,24 N·s darbe ile yapıldı. Düz yüzey dışında arazi genliği 12 mm’dir. Sürtünme katsayıları ayak başına atanır. Yük, hız ve açıklık çözücüden gelir. Gerçek kuvvet sensörlerindeki gürültü ve gecikme, motor boşluğu, mekanik çarpışma ve fiziksel prototip performansı bu deneylerde ölçülmedi. Ayak zaten havadaysa, iki destek kalmadıysa veya bir sonraki salınım çok yakınsa arama başlamayabilir.
