# ARC-4 • Yürüyüş sırasında değişen tutunma

**Soru** — Sağ arka bacak devre dışıyken diğer üç ayak hem yanal darbeye hem de iki kez değişen sürtünmeye uyum sağlayabilir mi?

[Laboratuvarı](../ThemyArc.html) indirip aç. Geometriyi değiştirdiysen önce **Sıfırla**, ardından **ARC-4 değişen zeminde yürüyüş** düğmesine bas. **Tutunma ve yük aktarımı** panelinde kesikli eğri uygulanan sürtünmeyi, düz eğri ölçümlerden çıkarılan tahmini gösterir. Koyu dikey çizgi seçilen kareyi izler. Tahmin çürütüldüğünde düz çizgide boşluk oluşur.

## Bir koşuyu adım adım oku

| Deney zamanı | Gözlem |
| --- | --- |
| 1,000 s | Sağ arka bacak yükünü kaybeder. Arıza 20 ms sonra algılanır. |
| 1,084 s | İlk sürtünme tahmini 0,25 olur. |
| 3,020 s | Üç ayaklı yürüyüş ve destek süresi ölçümü başlar. |
| 4,100 s | Kütle merkezinin 20 mm üstünden sağa doğru 0,24 N·s itki uygulanır. |
| 5,020 s | **Giriş** ile ikinci yüzeye geç. Gerçek μ 0,65 olur. Ayaklarda bunu kanıtlayacak ölçüm henüz yoktur. |
| 5,761 s | **Doğrulama** ile ilk yeni tahmini gör. Dördüncü kalkışta adım seçimi 3 mm ek payı dikkate alır. |
| 9,020 s | **Dönüş** ile ilk yüzeye git. Gerçek μ yeniden 0,25 olur. |
| 9,761 s | İkinci değişim doğrulanır. Yedinci kalkışta adım seçimi 6 mm ek payı dikkate alır. |
| 15,020 s | Üçüncü çevrim tamamlanır. Net ilerleme 108,94 mm, doğrulanan adım sayısı 9’dur. |

**v0.11 ile karşılaştır** düğmesi aynı yüzey geçmişini, darbe zamanını ve sensör tohumunu korur. Bu örnekte önceki denetleyici 114,40 mm ilerledi ve 1,448 ms boyunca yalnız bir ayak yük taşıdı. Yeni denetleyicide bu süre sıfır oldu. Bu koşuda yaklaşık 5,46 mm daha az ilerledi.

## Denetleyici ne biliyor?

[Sürtünme algılayıcısı](../web/friction.js) yalnızca ayakların kuvvetlerini, yüzey normallerini, teğetsel hızlarını ve tork sınırlama durumunu kullanır. Çözücüdeki yüzey takvimi, itki ve gerçek μ değerleri adım kararına girdi olarak verilmez. Deneyde μ bütün ayaklarda aynı anda değişir. Farklı ayakların farklı malzemelere basabildiği bir arazi haritası henüz yoktur.

- [Kuvvet oranı ölçümü](Tutunma.md) için aynı ayak en az 0,5 N yük ve 30 mm/s teğetsel hızla 10 ms boyunca sürtünme sınırında kalmalıdır. Tork sınırına takılan kuvvetler yeni katsayıyı doğrulayamaz.
- Oran toleransı 0,005’tir. Daha yüksek bir alt sınır veya daha düşük bir doygunluk oranı, eski tahmini geçersiz kılar. Çelişen eşzamanlı ayak ölçümleri pencereyi sıfırlar. Yeni oran, eski yüzeyde birikmiş süreyi kullanamaz.
- Yeni katsayı doğrulanınca [adım seçici](../web/online.js) artışta 3 mm, düşüşte 6 mm pay ayırır. Kayma ve IMU uyarılarının istediği payla bu payın büyüğünü kullanır. Ardışık hedefler en çok 3 mm değişir. Bu nedenle 6 mm pay, gerçek hedefin tek adımda 6 mm kısalacağı anlamına gelmez.
- Ölçüm sürmekte olan salınımın hedefini değiştirmez. Yeni katsayı bir sonraki kalkışta kullanılır. **Her adımda yeniden seç** kapalıysa hedef uzunluk sabit kalır. Uyum açıkken sürtünme ölçümü ve kaldırma zamanlaması çalışmayı sürdürür.

Bu on deneyde 20 değişimin tamamı doğrulandı. Gecikmeler 685–741 ms arasındaydı. 10 ms, yeterli kuvvet ve hız oluştuktan sonra gereken kesintisiz ölçüm süresidir. Bir ayak yeterince kaymazsa algılama daha uzun sürebilir veya hiç gerçekleşmeyebilir.

## Darbe ve motor takibi

İlk yanal itki sırasında devrilme yönündeki açısal hız iki ayağın yay ve sönüm kuvvetini aynı anda sıfıra indirebildi. Önceki denetleyicide kısa destek kaybı iki IMU örneği arasına sığdı. [Duruş planı](../web/traction.js) ilk güvenilir ölçümden sonra arka bacak arızasında dar duruşu hazırlıyor. Ön bacak arızasında ek kaydırma için ilk tahminin 0,50’den küçük olması gerekiyor. Ağırlık kaydırma kapalıysa bu düzenlemeler uygulanmıyor.

İki ön desteğin alçakta olanı da tek arka destekten yüksekse arka ayağın içe kaydırması 25 mm’den en çok 75 mm’ye çıkıyor. Geçiş 0–8 mm kot farkında yumuşak biçimde artıyor. Karar başlangıçtaki nominal ayak izlerine dayanıyor. Üçüncü destek çukurdaysa yanal hareket o yönde sınırlanıyor. Hedef hızlar bu konum fonksiyonlarının türevlerinden geliyor. Yürüyüş sırasında yeni bir μ ölçüldüğünde ayak izleri yana taşınmıyor.

Dar duruşta ikinci ayağın en yüksek noktası, tutunma yeterliyse 90 ms’lik salınımın %46’sına, aksi durumda %40’ına denk geliyor. Dar duruşta ön bacak arızası varsa ikinci ayağın yatay hareketi salınımın %88’i yerine %96’sında tamamlanıyor. Böylece yük iznini erkene çekmeden yatay hareket için 7,2 ms daha ayrılıyor.

[Servo](../web/servo.js) son iki hedef hızından yavaşlamayı hesaplıyor. Hareketli hedef önde ve yavaşlıyorsa mafsalın birikmiş hatayı kapatmak için istediği ek hızı azaltıyor. Geniş üç ayak duruşunda bu düzeltmenin etkisi yarıya iniyor. Motor sınırları iki sürümde de 600°/s, 24.000°/s² ve 1,2 N·m.

## Karşılaştırma

Bir koşunun aşağıdaki tabloda başarılı sayılması için üç çevrimin her birinde ileri hareket ve üç doğrulanmış adım gerekiyor. Ayrıca geçişten sonra her çözücü adımında en az iki ayak yük taşımalı. İleri salınım izni için aranan 0,5 N destek eşiği ayrı bir kontroldür. Yürüyüş sırasındaki temas sayısı sıfırdan büyük normal kuvvetleri sayar.

| Deney | Başarı v0.11 → v0.12 | Ortalama net X (mm) | Ortalama tepe hatası (°) | En büyük hata (°) |
| --- | ---: | ---: | ---: | ---: |
| [Yüzey değişimi](../examples/adaptive-surface.csv) | 3/10 → 10/10 | 86,62 → 93,62 | 3,73 → 4,43 | 14,73 → 5,41 |
| [Dört darbe yönü](../examples/adaptive-directions.csv) | 6/8 → 8/8 | 115,69 → 116,33 | 5,72 → 5,47 | 5,87 → 5,61 |
| [Kaygan zemin, μ = 0,25](../examples/adaptive-slick.csv) | 16/16 → 16/16 | 93,28 → 92,58 | 8,73 → 6,66 | 14,73 → 11,77 |
| [Normal zemin, μ = 0,65](../examples/adaptive-normal.csv) | 16/16 → 16/16 | 64,67 → 71,15 | 2,68 → 4,13 | 5,16 → 5,28 |

**Sonuçları yorumlarken** her koşuda bütün etkin motorların hedef ve gerçekleşen açıları arasındaki en büyük mutlak fark alındı. Ortalama, başarılı ve başarısız koşuları birlikte kapsıyor. Önceki denetleyici değişken zeminde beş koşuda yalnızca yedi adım atabildi. Engellenen hareketlerde küçük açı hatası, ayağın öne gidebildiğini göstermiyor. Yeni denetleyicinin normal zeminde ortalama tepe hatası ve gövde eğimi arttı. Bu grupta ortalama tepe eğimi 2,29°’den 2,66°’ye çıktı.

- Sabit sürtünmeyle düz yüzeyde, enine tümsekte, dalgalı yüzeyde ve çapraz sırtta dört tekil bacak arızası sırayla denendi. İtki +X yönündeydi. Kaygan zemindeki 16 karşılaştırmanın her birinde tepe takip hatası azaldı. Kayma bazı izlerde arttı. Örneğin dalgalı yüzeyde sağ arka bacak arızasında takip hatası 14,73°’den 4,82°’ye inerken kayma yolu 26,97 mm’den 31,77 mm’ye çıktı.
- Yön deneyleri enine tümsekte sağ arka bacak arızasıyla ±X ve ±Z yönlerini, 0,25 ve 0,35 katsayılarını kapsıyor. +Z yönünde önceki denetleyicide ölçülen 1,448 ve 1,538 ms tek destek süreleri iki koşuda da sıfıra indi. Bu sekiz koşuda ayakların ortalama toplam doğrulanmış kayma yolu 11,59 mm’den 9,59 mm’ye düştü.
- Yüzey deneylerinde sağ arka bacak devre dışı. Dört arazide de +X, tümsekte ayrıca +Z itkisi uygulandı. Her birinde 0,25 → 0,65 → 0,25 ve ters sıra denendi. v0.11 karşılaştırması için önceki denetleyiciye yeni temas modelinde aynı yüzey geçmişi uygulandı.
- Tüm koşul çiftlerinde [aynı profil](../examples/arc-4.json), 1 kg gövde, 4 s çevrim, 200 Hz IMU, gürültü çarpanı 1, tohum 42 ve 0,24 N·s itki kullanıldı. Darbe ilk yürüyüş çevriminin %27’sinde geldi. Düz zeminde yükseklik sıfır, diğerlerinde genlik ayarı 12 mm’dir. Adım sınırı 30 mm’dir.

## Tekrar çalıştırma

Depo kökünde Node.js ile aşağıdaki komutları çalıştır. Her satır ayrı bir simülasyondur. Aynı deneyin ilk satırında `adaptive=0`, ikinci satırında `adaptive=1` bulunur. Deney dizileri arasında ortak koşullar vardır.

```sh
node tools/adaptive_compare.js surface > surface.csv
node tools/adaptive_compare.js directions > directions.csv
node tools/adaptive_compare.js slick > slick.csv
node tools/adaptive_compare.js normal > normal.csv
node tests/adaptive-matrix.test.js
```

`walked` dokuz adım ve üç pozitif çevrim için 1 olur. Tablodaki başarıyı bulmak için ayrıca `walk_min_contacts >= 2` koşulunu uygula. `under_two_ms` yürüyüş boyunca iki destekten azıyla geçen toplam süredir. `entry_delay_ms` ve `return_delay_ms` yeni katsayının doğrulanma gecikmeleridir. Önceki denetleyici değişim bildirimi üretmediğinden bu alanlar onda boştur. [Tarayıcı CSV sütunları ve testler](Testler.md) daha ayrıntılı inceleme sağlar.

## Sınırlar

Bu sonuçlar tek bir robot geometrisinin simülasyonuna aittir. Gövdenin yönü sabit, temas modeli yay ve sönümleyici içeriyor. Kuvvet ve hız ölçümleri çözücüden geliyor. IMU gürültülüdür. Fiziksel sensör hataları, servo boşluğu, gövdeyle bacak çarpışmaları ve gerçek malzeme geçişleri bu deneyle doğrulanmadı. Duruş ayarları bu senaryolarda geliştirildi. Farklı darbe anları ve kuvvetlerinde aynı temas sayısı garanti edilemez.
