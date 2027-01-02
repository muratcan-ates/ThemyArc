# ThemyArc 0.23.0

**Tek bir bacak geometrisini 1, 2, 4 ve 8 bacaklı robot düzenlerinde karşılaştıran çevrimdışı hareket laboratuvarı.** Çalışma adı Themyscira ve okçunun yayı ile ayağın salınım eğrisi arasındaki benzerlikten geliyor.

[Tek dosyalık demoyu indir](https://github.com/muratcan-ates/ThemyArc/raw/refs/heads/main/ThemyArc.html) · [Kaynak kodu ve Unity projesini indir](https://github.com/muratcan-ates/ThemyArc/archive/refs/heads/main.zip) · [Maket kılavuzunu aç](docs/ThemyArc-01.pdf)

İndirdiğin `ThemyArc.html` dosyasını tarayıcıda aç. Sunucu ve internet bağlantısı gerekmez. GitHub kod görünümündeysen [dosya sayfasındaki](ThemyArc.html) **Download raw file** düğmesini kullan.

## ARC-4 30 mm tümsekte doğrulanmış geçiş

**ARC-4 30 mm tümsek · geçiş deneyi** ile 30 çevrimi başlat. Duraklamada ön basış hedefleri geriye, sağlam arka ayak ileriye uyarlanır; en çok 6 mm ek öngörülü ağırlık merkezi kaydırması uygulanır. Yalnız gövde ilerlemesini değil, gerçek yük taşıyan sağlam ayakların tümsek tepesini ve iniş sınırını geçişini de izle. Panelden v0.22 denetleyicisiyle aynı koşulu karşılaştır.

25/30 mm tümsek ve sağ/sol arka arıza ile dört deneyde **90/90 gerçek adım ve 0 ms destek kaybı**; hepsinde sağlam arka ayak 120 mm tepeyi aşmıştır. Tam geçişi kanıtlamak için gövde ve üç sağlam ayağın 249,811 mm iniş sınırının ötesinde kalması, her ayağın en az bir gerçek yük taşıyan teması ve kesintisiz bir tam çevrim gerekir. **Dört deneyin üçünde tam geçiş doğrulandı**; sol arka arıza, 25 mm tümsek koşulunda arka ayak çıkışa 2,444 mm kala bitirir. Ön arıza ve yüksek dalgalı zemin sınırlamaları sürer. Simülasyon gerçek donanım kanıtı değildir.

Güncel açık kontrolcüyle 17 önceki başarılı uzun senaryoda toplam 1.530/1.530 fiziksel adım ve sıfır destek kaybı doğrulandı. 13 hedef dışı başarılı senaryonun eski fizik ölçümleri değişmedi; iki bilinen ön arıza başarısızlığı da değişmedi.

[Teknik model, ölçümler ve yeniden üretim](docs/TumsekGecisi.md)

## ARC-4 30 mm tümsekte ölçülen ilerleme

**ARC-4 30 mm tümsek · ilerleme deneyi** ile 30 çevrimi başlat. Aynı fizik fazında ölçülen gövde ilerlemesi ve sağlıklı arka ayağın yokuş eğimi, açık yüksek tümsekte sınırlı bir X hedefi genişletmesine izin verir. Çevrimlerin gerçek net ilerlemesini, duraklama olaylarını ve yüklü arka ayağın dünya konumunu ayrı izle; v0.21 ile aynı koşulda karşılaştır.

25/30 mm tümsek ve sağ/sol arka arıza ile dört 90-adım deneyinde net mesafe **%6,37–%7,07 arttı**, destek kaybı 0 ms ve tepe eğimi değişmedi. Toplam batarya çekişi %2,19–%2,34 arttı, metre başına çekiş iyileşti. Önceki 17 uzun senaryo toplam 1.530 doğrulanmış adım ve sıfır destek kaybını korudu. Ancak yüksek tümsekte sağlıklı arka ayak 120 mm tepeye ulaşamadı; son çevrimler hâlâ duraklıyor. Ön bacak arızasında yüksek dalgalı arazi destek kayıpları da çözülmedi; bunları iki eşlenik başarısız deney olarak raporluyoruz. Simülasyon sonuçları gerçek donanım kanıtı değildir.

[Teknik model ve ölçümler](docs/Ilerleme.md) · [Yüksek arazi CSV](examples/mobility-plan-exploratory.csv) · [Arka arıza CSV](examples/mobility-plan-fault.csv) · [Ön arıza sınırları](examples/mobility-plan-front.csv)

## ARC-4 25 mm dalgalı zeminde iniş/kalkış dengesi

**ARC-4 25 mm dalgalı zemin · iniş dengesi** ile üç sağlam bacak üzerinden 30 çevrimlik deneyi aç. Geometriye bağlı iniş yastıklaması ve yüksek tümsekte ek erken kaldırma tepesi, mevcut ayak açıklığı ve temas izinlerini korur. Panelde fizik alt adımlarından ölçülen kesinti sayısı, en uzun kesinti ve sıfır temas süresi gelir; v0.20 ile aynı koşulda kıyaslanabilir.

25 mm dalgalı zeminde (sağ arka arıza, tohum 99) **90/90 fiziksel adım ve 0 ms destek kaybı**; önceki sürümde 67,809 ms destek kaybı ve 44,403 ms sıfır temas vardı. Net hareket yaklaşık 39 mm, tepe eğimi 1,914° → 2,879°. Sol arka arızada 25 ve 30 mm tümsek deneyleri de 90/90, 0 ms. 17 uzun senaryonun tamamında toplam 1.530 adım ve sıfır destek kaybı; ön bacak arızalarında yüksek dalgada kesintiler hâlâ var. Simülasyon, gerçek robot veya parkurun tamamını aşma kanıtı değildir.

[Teknik model ve deneyler](docs/InisDengesi.md) · [Dalgalı zemin CSV](examples/stability-plan-ripple.csv) · [Arıza CSV](examples/stability-plan-fault.csv)

## ARC-4 30 mm tümsekte dengeli ayak yerleşimi

**ARC-4 30 mm tümsek · dengeli yerleşim** ile 30 çevrimlik üç ayaklı deneyi aç. Yeni denetleyici yüksek kot farkında daha ölçülü gövde aktarımı yapar ve açık yüksek enine/çapraz sırt parkurunda her ayağın X/Z hedefini ölçülen eğime göre ayrı seçer. Fiziksel destek izni, motor sınırları ve gerçek adım doğrulaması korunur. Panelden v0.19 denetleyicisini aynı genişletilmiş zemin aralığında tekrar deneyebilirsin.

30 mm tümsekte **90/90 gerçek adım, 0 ms destek kaybı**; tepe gövde eğimi 4,024° → 2,707°, net yürüyüş 150,302 → 164,357 mm. 25 mm tümsekte sıfır destek kaybı korunurken net hareket %10,1 artıyor. Yüksek dalgalı zemin için yeni X/Z taraması etkin değil; saha güvenilirliği ayrıca sınanmalıdır.

[Teknik model, eşlenik deney sonuçları ve sınırlar](docs/AraziYerlesimi.md) · [Nominal arazi CSV](examples/terrain-plan-terrain.csv) · [Stres CSV](examples/terrain-plan-stress.csv) · [Yüksek arazi CSV](examples/terrain-plan-exploratory.csv)

## ARC-4 25 mm tümsekte öngörülü yeniden planlama

**ARC-4 25 mm tümsek · yeniden planla** kısayoluyla 30 çevrimlik üç ayaklı deneyi aç. Yeni denetleyici ölçülen destek geometrisine göre öngörülü ağırlık aktarımını genişletir, riskli salınımın tepesini erkene alır ve mevcut basış planlayıcısından daha kısa ileri hedef ister.

25 mm tümsekte v0.18'de eksik kalan fiziksel adım tamamlanıyor: **90/90 gerçek adım, 0 ms iki ayaktan az destek süresi**. Adımlar fizik alt adımlarında gerçek izin, yüksüz açıklık ve yeniden yüklenmeyle doğrulanıyor. Eski denetleyicinin aynı koşullardaki sonucunu panelden karşılaştırabilirsin.

[Teknik model ve deneyler](docs/YenidenPlanlama.md) · [Nominal arazi CSV](examples/replan-terrain.csv) · [Stres CSV](examples/replan-stress.csv) · [Yüksek arazi CSV](examples/replan-exploratory.csv)

## ARC-4 yüksek tümsekte ayaklarını zeminden güvenle ayırabilir mi?

**ARC-4 yüksek tümsek · 90 adım** deneyini aç. Sağ arka bacak devre dışıyken kalan üç ayak 18 mm enine tümsekte yürür. Denetleyici araziyi, iki sağlam desteği, gövde hareketini ve önceki gerçek ayak açıklığını değerlendirerek kalkışın ilk bölümündeki yüksekliği uyarlıyor.

1. **Engebede adım planlama** panelinden gerçek 90 adımı, ikiden az destekle geçen süreyi ve minimum tepe açıklığını incele.
2. Bir adımı seçerek fiziğin ölçtüğü açıklığın en büyük olduğu ana en yakın kayıt karesini aç.
3. **v0.17 hareketiyle karşılaştır** ile uyarlamayı kapat. İki sonuçta da adımlar doğrudan fizik alt adımlarından doğrulanır.

v0.17'nin 18 mm tümsekte raporladığı 89 adımın nedeni seyrek örneklemeydi. Alt adım kanıtları aynı fizik yörüngesinde 90 adımı doğruladı. Beşinci adımda tepe açıklığı 1,040 mm idi ve 1 mm eşiğini yalnız yaklaşık 4,4 ms geçti.

**18 mm tümsekte en küçük fiziksel tepe açıklığı 1,040 → 1,529 mm (%46,96 artış)** ve 90/90 adım, 0 ms destek kaybı ölçüldü. Dört nominal ve dört stres koşusunun tamamı 90/90 adımla kayıpsız bitti. 18 mm koşuda net ilerleme %1,75, dalgalı 12 mm koşuda %3,32 azaldı. v0.18'in tarihsel 22/25 mm tümsek keşif deneylerinde destek kaybı arttı ve bir adım eksik kaldı; 18 mm dalgalı keşif koşulunda da destek kaybı sürdü. Bu üç sorun v0.19'un isteğe bağlı yeniden planlamasında giderildi.

[Model, doğrulama ve sınırlar](docs/AyakAcikligi.md) · [Nominal arazi](examples/clearance-terrain.csv) · [Stres](examples/clearance-stress.csv) · [Keşif koşulları](examples/clearance-exploratory.csv)

## ARC-4 öngörülü dengeyle 90 adımı tamamlayabilir mi?

**ARC-4 öngörülü denge · 90 adım** deneyini aç. Sağ arka bacak arızalıyken kalan üç ayakla yürüyüş başlar. Denetleyici kalkış öncesinde kalan iki desteğin yük rezervini öngörür. Gövdeyi dinamik olarak X/Z yönlerinde kaydırır ve uygun geometride salınan ayağın kaldırma yüksekliğini ayarlar.

1. **Öngörülü denge** panelinde 30 çevrimin gerçek destek sayısını, toplam destek kaybı süresini ve tamamlanan adımları izle.
2. **En düşük tahmine git** ile öngörülen kritik ana git. Anlık ağırlık kaydırma hedefini, ölçülen ve öngörülen normal yükü incele.
3. **Öngörü kapalıyken karşılaştır** ile aynı koşulda v0.16 denetleyicisini yeniden çalıştır.

Enine tümsekte 90/90 adım tamamlandı ve ikiden az destekle geçen süre **64,218 ms'den 0 ms'ye** düştü. Net ilerleme 705,4 mm'den 724,7 mm'ye çıktı. Düz, dalgalı ve çapraz sırt arazilerinde de 90/90 adım ve sıfır destek kaybı ölçüldü. Sekiz nominal ve stres koşusunun tümünde destek kaybı sıfırlandı veya sıfır kaldı. Tarihsel v0.17 kaydında 18 mm tümsekte 89 adım raporlandı; v0.18 alt adım doğrulaması gerçek sayının 90 olduğunu gösterdi. Fiziksel donanım üzerinde doğrulama henüz yapılmadı.

[Öngörü modeli, sonuçlar ve sınırlamalar](docs/DengeOngorusu.md) · [Nominal sonuçlar](examples/predictive-terrain.csv) · [Stres sonuçları](examples/predictive-stress.csv)

## ARC-4 sıcak motor ve az şarjla ne kadar yürüyebilir?

**ARC-4 tork ve menzil deneyi** ile başla. Sağ arka bacak devre dışıdır. Isı ve yük altında gerilim, her eklemin izin verilen torkunu etkiler. Bataryanın iç kaybı da tüketim hesabına girer.

1. **80 °C ile başlat** seçeneğini aç. Motor ısındığında azalan torku ve yürüyüşü izle. Isıl sınırlamayı açıp kapatarak aynı koşulu tekrarla.
2. **36 J ile doğrula** ile pil tükenene kadar yürü. Üçüncü çevrimde sabitlenen iki menzil tahmini ve simülasyonda ölçülen net mesafeyi incele.
3. **30 çevrim** ile uzun deneyi başlat. Başlangıçtan bitişe motor, gövde ve batarya aynı durum üzerinden ilerler. Hesaplama kısa deneyden daha uzun sürer.

Düz zemindeki 30 çevrimlik deneyde **90 adım ve yaklaşık 691 mm net ilerleme** ölçüldü. Yürüyüş boyunca en az iki ayak destek sağladı. Tümsek denemesinde kısa tek destek anları görüldü. Menzil hesabında geçerli tamamlanmış çevrimler ve önceki adımların enerji profili kullanılır.

[Model, sonuçlar ve tekrar komutları](docs/Menzil.md) · [Uzun yürüyüşler](examples/endurance-walk.csv) · [Pil bitişi](examples/endurance-range.csv) · [Isı ve gerilim](examples/endurance-load.csv)

## ARC-4 ne zaman hızlanıyor, ne zaman dengeye geçiyor?

**ARC-4 akıllı sürüş ve batarya** deneyini aç. Sağ arka bacak devre dışı. İki engelli parkurda kalan üç ayağın dokuz kalkış kararını **Sürüş ve batarya** panelinde izleyebilirsin.

1. **En büyük hataya git** ile sağ ön dizin hedefi izlemekte zorlandığı anı aç. Ardından 7. adımı seç. Otomatik sürüş bir önceki salınımın tepe hatasını hatırlayıp dengeye geçer.
2. **Standart frenlemeyle karşılaştır** düğmesine bas. Otomatik sürüşte en büyük servo hatası standart frenlemede 6,55°, uyarlamalı frenlemede 3,38°. Her iki koşuda dokuz adım tamamlanıyor.
3. **Şarj eşiği** ile %20,04 dolu bataryayı dene. Beşinci adımda şarj %20’nin altına düşünce robot enerjiye öncelik veriyor. **Sıcak motor** seçeneği 55 °C’den başlıyor. **Son 18 J** ile batarya bitince ne olduğunu görebilirsin.

**Hız** önceliğinde ek frenleme, iki engelli deneyin tepe hatasını **6,72°’den 3,46°’ye** düşürdü. Net ilerleme 106,51 mm’den 106,47 mm’ye değişti. En dar açıklık 2,68 mm kaldı. Açık yolda yapılan 32 karşılaştırmada ek frenleme hareketi değiştirmedi.

[Sürüş kararları ve enerji hesabı](docs/Surus.md) · [Batarya ve frenleme sonuçları](examples/power-demo.csv)

## ARC-4 üç ayakla yürürken iki engelin arasından geçebilir mi?

**ARC-4 engel ve enerji deneyi** ile başla. Sağ arka bacak devre dışıyken robot her adım öncesinde zemini ve öndeki engelleri tarar. Yeni **Basış planı ve enerji** paneli planlanan yolu ve simülasyonda gerçekleşen ayak izini üstten gösterir.

1. **4.** ve **6.** adımları seç. Sol ön ve sağ ön ayak hedeflerinin sola kaydığını göreceksin. **En yakın ana git** ile en dar aralığı incele. İki engelli örnekte robot 9 adımı 2,68 mm açıklıkla tamamlıyor.
2. **Kaçınma kapalıyken dene** ile aynı parkuru tekrarla. Ayak 7,071 saniyede engel bölgesine giriyor. Kaçınmayı açıp **Kapalı geçit** seçersen uygun yol bulunamadığı için üçüncü kalkıştan önce deney duruyor.
3. **İki engel** seçeneğine dön. **Enerji seçimi kapalıyken dene** ile ilerlemeyi, metre başına tüketimi ve servo hatasını karşılaştır.

32 açık yol karşılaştırmasında enerji seçimi metre başına ortalama tüketimi **271,42 J’den 264,93 J’ye** düşürdü. Aynı sürede ortalama ilerleme 80,78 mm’den 83,11 mm’ye çıktı. Koşu başına toplam tüketim de 25,87 J’den 25,89 J’ye yükseldi. Bu sonuçlar tek bir robot geometrisine ve simüle edilmiş engellere ait.

[Basış planı, ölçümler ve deneylerin tekrarı](docs/BasisPlani.md) · [Hazır parkur kayıtları](examples/route-demo.csv)

## Bir ayağın altındaki zemin aniden alçalırsa ne olur?

**ARC-4 ayak teması ve kurtarma** deneyini aç. Sağ arka bacak devre dışı kaldıktan sonra diğer üç ayak farklı sürtünmelerde yürür. 4,820 s anında sol ön ayağın altı 9 mm alçalır.

1. **Ayak teması ve kurtarma** panelinde **Temas kaybı** ile o ana git. Üç sağlam ayakta ölçülen sürtünme katsayıları sırasıyla 0,65, 0,25 ve 0,45. Sol ön ayakta yük 0 N’a düşer.
2. **Arama başladı**, **İlk yük** ve **Yük doğrulandı** düğmeleriyle ayağın ileri ve aşağı hareketini izle. Yük en az 20 ms boyunca 0,5 N veya üzerinde kalınca temas doğrulanır.
3. **Kurtarma kapalıyken dene** ile aynı olayı tekrarla. Bu örnekte doğrulama süresi kurtarma kapalıyken 49,52 ms, açıkken 37,14 ms.
4. Düşüşü sıfırla. **Yürüyüş sırasında sürtünme** menüsünden ikinci yüzeyi seç ve tek bir ayağa uygula. Gerçek yüzey değeri ile ayağın kuvvetten öğrendiği tahmini karşılaştır.

**25 eşleştirilmiş düşüş deneyinde** kurtarma adımı ortalama yük doğrulama süresini 67,88 ms’den 43,00 ms’ye indirdi. Kurtarma açıkken 25 koşunun hepsinde dokuz adım tamamlandı ve en az iki destek korundu. Ayrı bir grupta v0.12 ile aynı 50 koşuda motorların ortalama tepe takip hatası 5,21°’den 3,87°’ye, ortalama ilerleme 89,73 mm’den 88,52 mm’ye indi. Deneyler simülasyonda yapıldı.

[Yöntem, sonuçlar ve sınırlar](docs/AyakTemasi.md) · [Karma zeminler](examples/contact-mixed.csv) · [Kurtarma açık ve kapalı](examples/contact-rescue.csv) · [Farklı düşüşler](examples/contact-variation.csv)

## ARC-4 yürürken sürtünme değişirse ne olur?

**ARC-4 değişen zeminde yürüyüş → Oynat** ile başla. Sağ arka bacak devre dışı kalır. Üç ayakla yürüyüş başladıktan sonra gövde sağa doğru bir darbe alır. Ardından sürtünme 0,25’ten 0,65’e çıkar ve yeniden 0,25’e döner.

1. **Tutunma ve yük aktarımı** panelinde **Giriş** düğmesine bas. Kesikli çizgi yeni yüzeyi gösterirken düz çizgi henüz eski tahmini gösterir.
2. **Doğrulama** ile ölçümün yeterli olduğu ana git. Dördüncü ve yedinci adımları seçerek denetleyicinin yeni ölçümü nasıl kullandığını incele.
3. **v0.11 ile karşılaştır** ile aynı yüzey ve darbede eski denetleyiciyi çalıştır. İkiden az ayağın yük taşıdığı süreyi, ilerlemeyi ve takip hatasını karşılaştır.

Sağ arka bacak arızasıyla **10 değişken yüzey deneyi** yaptık. Her çevrimde ilerleme, toplam dokuz doğrulanmış adım ve yürüyüş boyunca en az iki temas koşullarını v0.11’de 3, v0.12’de 10 deney sağladı. En büyük servo hatası 14,73°’den 5,41°’ye indi. Aynı grupta koşu başına tepe hatalarının ortalaması 3,73°’den 4,43°’ye yükseldi.

Sabit kaygan zeminde 16 koşunun tamamında motor takip hatası azaldı. Ortalama tepe hatası 8,73°’den 6,66°’ye indi. Normal zeminde ise 2,68°’den 4,13°’ye yükseldi. Bu sonuçlar simülasyona aittir.

[Yöntem, sonuçlar ve sınırlar](docs/DegisenZemin.md) · [Yüzey geçişleri](examples/adaptive-surface.csv) · [Darbe yönleri](examples/adaptive-directions.csv) · [Kaygan zemin](examples/adaptive-slick.csv) · [Normal zemin](examples/adaptive-normal.csv)

## ARC-4 kaygan tümsekte ilerleyebiliyor mu?

**ARC-4 kaygan zeminde yürüyüş → Oynat** ile başla. Sağ arka ayak devre dışı kalır. Robot enine tümsekte üç ayakla yürürken ileri doğru 0,24 N·s itki alır. Sürtünme katsayısı 0,25’tir.

1. **Tutunma ve yük aktarımı → İlk tahmine git** ile temas kuvvetlerinden elde edilen sürtünme tahminini incele. Yeterli ölçüm birikene kadar panel yalnızca alt sınırı gösterir.
2. Üçüncü adımı seç. Sağ ön ayağın dik yükünün sıfırlandığı ve diğer iki ayağın yükü taşıdığı anı gör. Bekleme süresi her kalkışta yeniden ölçülür.
3. **v0.10 ile karşılaştır** ile aynı zeminde önceki planı dene. Her iki koşuda da gürültülü IMU, adım seçimi ve ek sönüm açıktır.

| Sağ 2 arızası, üç çevrim | v0.10 | v0.11 |
| --- | ---: | ---: |
| Doğrulanan adım | 6/9 | **9/9** |
| Geçişten sonra net ilerleme | −3,70 mm | **+137,30 mm** |
| Ayakların toplam doğrulanmış kayma yolu | 32,90 mm | 21,49 mm |
| Darbeden sonra gövdenin toparlanma süresi | 205 ms | 140 ms |
| En büyük servo takip hatası | 2,03° | 5,35° |

Bu örnekte robot her çevrimde ilerledi. Motorların hedef açıdan sapması arttı. Ölçümler tarayıcı simülasyonuna aittir. Deney, sürtünmenin koşu boyunca sabit kaldığını varsayar.

[Yöntem ve sonuçlar](docs/Tutunma.md) · [Dört darbe yönü](examples/traction-directions.csv) · [Düşük sürtünme](examples/traction-slick.csv) · [Normal sürtünme](examples/traction-normal.csv)

## ARC-4 üç ayakla yürürken darbe alırsa ne olur?

İlk ekranda **ARC-4 darbe ve kayma deneyi → Oynat** yolunu izle. Sağ arka ayak devre dışı kalır. Robot enine tümsekte üç ayakla yürürken 4,10 s anında ileri doğru 0,24 N·s itki alır.

1. **Darbe** düğmesiyle mor okun gösterdiği ana git. **Toparlanma** düğmesi gövdenin tekrar dengelendiği ana götürür. **Ek sönümü karşılaştır** ile bu süreyi aynı adım planlama yöntemiyle ölç. İlk örnekte süre 470 ms’den **240 ms’ye** indi.
2. **Adım planı ve toparlanma** panelinde ikinci adımı seç. IMU uyarısının ardından adım hedefi 27 mm’den 24 mm’ye düşer. Dokuz hedefin her birine tıklayıp o andaki arazi önerisini görebilirsin.
3. **Kaygan zemini dene** ve **İlk kaymaya git**. Kayan ayağı çift halka gösterir. Panelin altında doğrulanmış adım sayısını ve net ilerlemeyi kontrol et.

| Dört zemin × dört arıza, aynı ileri darbe | Koşu başında seçim | Her adımda seçim | Her adımda seçim ve ek sönüm |
| --- | ---: | ---: | ---: |
| Ortalama toparlanma süresi | 495 ms | 486 ms | **338 ms** |
| Geçişten sonra ortalama net ilerleme | 70,85 mm | 68,16 mm | 68,42 mm |
| Dokuz adım ve her çevrimde ilerleme | 16/16 | 16/16 | 16/16 |

Ek sönüm 16 eşleşmenin 15’inde toparlanmayı hızlandırdı. Tepe eğimi düşürmedi. Düşük sürtünmede yeniden planlama, doğrulanan kayma mesafesini ortalama %47 azalttı. Ancak sekiz kaygan zemin örneğinin tamamında net hareket geriye doğru oldu. Bu deneyler tarayıcıdaki fizik modeliyle sınırlı.

[Yöntem ve ölçüm sınırları](docs/Toparlanma.md) · [48 karşılaştırma](examples/resilience-4.csv) · [16 darbesiz koşu](examples/resilience-quiet.csv) · [20 zamanlama denemesi](examples/resilience-timing.csv) · [24 sürtünme ve yön denemesi](examples/resilience-stress.csv)

## Bir bacak devre dışıyken IMU dengeyi nasıl etkiliyor?

İlk ekrandaki **ARC-4 IMU ve otomatik adım → Oynat** yolunu izle. Sağ arka ayak birinci saniyede yükünü kaybeder. Deney, 12 mm yüksekliğindeki enine tümsekte üç çevrim sürer. **IMU ve denge** panelinde **Açı hatalarını göster** seçeneğini aç. İvmeölçer ve jiroskobu birleştiren filtre bu koşuda açı hatasını (RMSE) 0,087°’den 0,017°’ye indirdi.

- **Otomatik adımı karşılaştır** ile aynı denetleyiciyi iki farklı adım boyunda izle. Geçişten sonraki net ilerleme, elle ayarlanan 24 mm adımda **2,90 mm**, araziden seçilen 30 mm adımda **38,43 mm** oldu. Adım boyu koşu başında seçilir.
- **Geri beslemeyi karşılaştır** ile aynı adımda yalnız denge kontrolünü değiştir. Kapalıyken sensör ölçmeye devam eder. **Sanal IMU** seçeneğini kapatmak, önceki sürümün gerçek gövde açısına dayanan hesabına döner.

| Otomatik adım, dört zemin × dört arıza | Geri besleme kapalı | Geri besleme açık |
| --- | ---: | ---: |
| Dokuz adım attı ve her çevrimde ilerledi | 16/16 | 16/16 |
| Geçişten sonra sürekli en az iki ayak yükteydi | 6/16 | 16/16 |
| Arızadan itibaren en büyük eğilme, koşu ortalaması | 9,11° | 8,32° |
| Geçişten sonra net ilerleme, koşu ortalaması | 74,39 mm | 68,72 mm |

Geri besleme, geçiş dahil en büyük eğilmeyi 16 koşuda da azalttı. Yalnız geçişten sonraki yürüyüşe bakıldığında iki koşuda tepe eğim arttı. Geçişte bütün ayakların yüksüz kaldığı süre 22–76 ms oldu. Deney tarayıcıdaki simülasyona aittir. Sanal ivmeölçer yalnızca yerçekimi yönünü kullanır. Donanım doğrulaması yapılmadı.

[Model ve sonuçlar](docs/IMU.md) · [48 karşılaştırma koşusu](examples/feedback-4.csv) · [36 mm sabit adım](examples/feedback-long.csv) · [18 gürültü deneyi](examples/feedback-noise.csv)

## ARC-4 motor sınırlarıyla yürüyebiliyor mu?

**ARC-4 servo ve enerji deneyi → Oynat** ile başla. İlk saniyede sol ön bacak yük taşımayı bırakır. **Arıza anı** ve **Algılama** düğmeleri arasındaki 20 ms boyunca kalan ayaklar ilk komutlarını izler. Algılamadan sonra üç ayaklı yürüyüşe geçiş başlar.

**Servo takibi ve enerji** panelinden hız, açı hatası, güç veya birikimli tüketimi seç. **Adım planını karşılaştır** düğmesi aynı motor sınırlarıyla bir kez de özgün adımları dener. Uyarlama ilk adımdan itibaren basış süresini uzatır ve adımı kısaltır. İlk ayarlar 600°/s hız, 24.000°/s² ivme ve 1,2 N·m tork sınırıdır.

| 4 zemin × 4 arıza, üç çevrim | Özgün komutlar | Uyarlanmış komutlar, 24 mm |
| --- | ---: | ---: |
| Süreyi tamamladı | 8/16 | 16/16 |
| Dokuz adım attı ve her çevrimde ilerledi | 8/16 | 15/16 |
| Herhangi bir eklemde en büyük takip hatası | 35,31° | 5,66° |

**Tek istisnayı tekrarla.** Enine tümseği, sağ arka ayağı (**Sağ 2**) ve üç çevrimi seç. 24 mm sınırında gövde geçişten sonra 2,29 mm geriye kaydı. **Adım boyu sınırı** 30 mm olduğunda üç çevrimde toplam 32,05 mm ilerledi. Her iki koşuda da dokuz adım doğrulandı.

Uyarlanmış planda geçiş sırasında tüm ayaklar toplam 23–66 ms yüksüz kaldı. Geçişten sonra her koşuda en az iki ayak yük taşıdı. Tüketim varsayımsal bir motor modeliyle hesaplanır. Donanım testi yapılmadı.

[Servo modeli ve deney yöntemi](docs/Servo.md) · [32 koşu](examples/drive-4.csv) · [Gecikme taraması](examples/drive-delay.csv) · [Tümsekte adım boyu](examples/drive-ridge.csv)

## ARC-4 tek bacağını kaybedince nasıl ilerliyor?

Bu bölümdeki v0.7 deneyi servo hız ve ivme sınırlarını kapalı tutar.

İlk ekranda **ARC-4 ile üç ayaklı yürüyüş → Oynat** yolunu izle. Sol ön bacak birinci saniyede devre dışı kalır. Robot gövdesini sağlam ayaklara doğru kaydırır ve ayaklarını sırayla kaldırır. Sarı işaret gövdenin ağırlık merkezini, kırmızı çarpı arızalı bacağın bağlantısını gösterir.

1. **Geçiş sonu** ile üç ayağın taşıdığı gövdeyi üstten incele. **İlk adım** ile ilk ayağın havada olduğu ana git. Destek üçgeni iki ayak arasındaki çizgiye dönüşür.
2. **Geçişten sonraki yürüyüş** ayarını **3 çevrim** yap. Özet, geçişten sonraki net ilerlemeyi ve yük ölçümüyle doğrulanan adım sayısını gösterir.
3. **Kaydırma etkisini karşılaştır** ile aynı adım planında yatay kaydırmayı kapat. Önceki koşu grafikte turuncu çizgiyle kalır.

| Dört zemin × dört arızalı bacak seçimi, arıza 1. saniyede | Kaydırma açık | Kaydırma kapalı |
| --- | ---: | ---: |
| Üç çevrimi dokuz adımla tamamlayan koşu | 16/16 | 0/16 |
| Geçişten sonraki 12 saniyede net ilerleme | 94,72–133,56 mm | Geçiş tamamlanamadı |
| Arızadan itibaren en büyük eğilme | 14,09° | 45° durma sınırı |

Sonuçlar tarayıcıdaki fizik modeli için geçerli. Kaydırmanın açık olduğu 16 koşunun 14’ünde en az bir eklem tork sınırına ulaştı. Motor hızı ve ivmesi sınırlanmadı. Gerçek robotta doğrulama gerekiyor.

[Üç ayakla yürüyüş ve ölçüm yöntemi](docs/UcAyak.md) · [32 karşılaştırmalı koşu](examples/tripod-4.csv) · [Arıza zamanlaması](examples/tripod-timing.csv)

## ARC-8 tek bacak kaybıyla yürüyebilir mi?

İlk ekranda **Bacak arızasını dene → Oynat** yolunu izle. Başlangıçta sekiz bacaklı robotun sol ön ayağı birinci saniyede yük taşımayı bırakır. Kırmızı çarpı bağlantı yerini gösterir. **Arıza anı** ve **Geçiş sonu** ile kritik kareleri incele. **Ayakların yük durumu** şeridinde bir ana dokunarak hangi ayakların gövdeyi taşıdığını görebilirsin.

**İki yürüyüşü karşılaştır** düğmesi mevcut sonucu saklar ve adımları yeniden planlama ayarını değiştirir. Diğer ayarlar aynı kalır. Dört zeminde, sekiz bacağın her birini ayrı ayrı devre dışı bıraktığımızda şu sonuçları aldık.

| ARC-8, arızadan sonraki 6 saniye | Eski adım sırası | Yeni adım sırası |
| --- | ---: | ---: |
| Süreyi tamamlayan koşu | 32/32 | 32/32 |
| Koşu başına ortalama en büyük eğilme | 12,30° | 1,46° |
| Ortalama ilerleme | 141,59 mm | 89,80 mm |

Yeni sıra her karşılaştırmada gövdenin eğilmesini azalttı. Robot aynı sürede daha kısa yol aldı. Bu deneyde **ARC-4** için v0.6’daki iki adım düzeni korunuyor. İkisi de 45° sınırına ulaştı. v0.7’deki üç ayak deneyinin sonuçları yukarıda.

[96 koşunun sonuçları](examples/fault-matrix.csv) · [Arıza modeli ve ölçüm yöntemi](docs/Ariza.md) · [Deneyleri yeniden çalıştır](tools/fault_compare.js)

## Engebede her ayak farklı bir yükseklikte

İlk ekrandaki **Engebeli zeminde dene** düğmesine bas. Sekiz bacaklı modelde **Oynat** ile başla. Turuncu bacak seçili ayağı gösterir. **Ön** görünümü sağa ve sola yatmayı, **Yan** görünümü öne ve arkaya dönmeyi gösterir.

1. **Ayak yüksekliği ayarı** bölümünde bir ayak seç. Grafikte o ayağın programlanan adıma eklediği düşey düzeltmeyi izle. Artı değer ayağı kaldırır, eksi değer aşağı uzatır.
2. **Ayak uyumunu karşılaştır** düğmesine bas. Uygulama ilk sonucu referans alır ve yalnızca ayakların araziyi izleme ayarını değiştirir. **En büyük eğilme** düğmesi gövdenin yataydan en fazla saptığı anı açar.
3. **Sıfırla → Dengelemeyi karşılaştır** ile ayak uyumunu açık tutarak yalnızca yük paylaşımının etkisini gör. Ardından **Arazi tipi** menüsünden başka bir yüzey seç.

| 12 mm dalgalı zemin, dengeleme açık | Ayak uyumu kapalı | Ayak uyumu açık |
| --- | ---: | ---: |
| En büyük gövde eğilmesi | 1,266° | 0,040° |
| İleri yönde yer değişimi | 105,84 mm | 112,77 mm |
| Sola kayma | 4,22 mm | 0,18 mm |
| En yüksek dikey kuvvet | 22,56 N | 13,24 N |

Bu tek çevrimlik simülasyonda ayak uyumu en büyük eğilmeyi %96,8 azalttı. Sonuç, seçilen profile ve yüzeye bağlıdır. Model araziyi tam olarak bilir. Her ayağın yüksekliğini bağımsız ayarlar. Yatay adım yolu önceden belirlenir.

[16 koşunun sonuçları](examples/terrain-8.csv) · [Arazi modeli ve sınırları](docs/Engebe.md) · [Ölçümleri yeniden üret](tools/terrain_compare.js)

## Eğimde denge

**Fizik → Eğim → Dengelemeyi karşılaştır** yolunu izle. Başlangıçta dengeleme açıktır. Düğme bu sonucu referans alır ve dengelemeyi kapatır. **En büyük sapma** düğmesi, gövdenin zeminle paralelliğini en çok kaybettiği anı gösterir. Zaman grafiğinde iki koşuyu birlikte görebilirsin.

| Sekiz bacak, 6° yokuş, 4 saniye | Dengeleme kapalı | Dengeleme açık |
| --- | ---: | ---: |
| En büyük açı sapması | 0,246° | 0,079° |
| Yatay ilerleme | 94,87 mm | 94,94 mm |
| En yüksek dikey kuvvet | 13,42 N | 13,47 N |

Bu koşuda en büyük sapma %67,9 azalırken ilerleme yalnızca 0,07 mm değişti. Eğim kaydırıcısını sola çekerek yokuş aşağı yürümeyi dene. Tek veya iki bacağı seçersen açısal sapma 45° sınırına ulaşınca deney durabilir.

## Bacak itişi

**Fizik → Bacak itişi → Sıfırla** ile sekiz bacaklı başlangıç profilinde 30 mm sıkışma, 1 J iş bütçesi ve 45° hedef açısı kullan. **Oynat** düğmesine bas. Grafikte **İtiş ve ilk temasa yakınlaş** seçeneği, bacakların açılmasını ve ilk teması daha ayrıntılı gösterir.

| An | Süre | Yatay konum |
| --- | ---: | ---: |
| İtiş başlangıcı | 0 ms | 0 cm |
| Kalkış | 71,42 ms | 3,00 cm |
| İlk temas | 242,69 ms | 17,39 cm |

Gövdeyi yükseltmek için 0,2943 J harcanır. Kalkışta kalan 0,7057 J ile gövde havada **14,39 cm** ilerler. İtiş sırasında aldığı 3 cm bu mesafeye eklenince ilk temas konumu bulunur. **İdeal kalkış** aynı 1 J değerinin tamamını hareket enerjisi olarak kullanır ve **20,39 cm** uçuş mesafesi verir.

**Referans al** düğmesine basıp sürtünme katsayısını 0,10 yap. İtiş yönü dikleşir, kalkış açısı 81,89° ve uçuş mesafesi 4,02 cm olur. Ardından **Düşük tork sınırı** koşulunu dene. Kalkış gerçekleşmediğinde uygulama gerekçesini gösterir.

## Yürüyüş ve ideal kalkış

**3B model** sekmesinde bacak sayısını ve yürüyüşü seç. **Fizik** sekmesi bu geometrinin ve zamanlamanın gövde hareketine etkisini hesaplar. İlk deneme için sekiz bacaklı başlangıç ayarlarını kullan.

1. **Fizik → Yürüyüş → Oynat** yolunu izle. Varsayılan 1 kg kütlede bir çevrim 4 saniye sürer ve gövde 108,15 mm ilerler. Yeşil oklar zemin kuvvetini gösterir. Kırmızı ayak bir eklemde tork sınırına ulaşıldığını belirtir.
2. **Referans al** düğmesine basıp **Sürtünmesiz** koşulunu seç. Yatay kuvvet ve ilerleme sıfıra iner. Grafikte önceki sonuç turuncu kesikli çizgidir. Aynı koşulda yalnız tek değeri değiştirmek için kaydırıcıyı kullan.
3. **Başlangıç** koşuluna dön ve **İdeal kalkış** kipine geç. 1 J ve 45° ile ilk temas 203,9 ms’de, en yüksek dikey kuvvet 209,4 ms’de görülür. **İlk temas** ve **En yüksek kuvvet** düğmeleri seni bu iki ana götürür.
4. **Nitro** sekmesinde gücü veya açıyı değiştirip **İnişi simüle et** ya da **Bacak itişini dene** düğmesine bas. Kısa salımın enerjisi, kütlesi ve açısı seçtiğin deneye geçer. Zemin, yer çekimi ve tork sınırı fizik sekmesindeki değerlerde kalır.
5. **Fizik CSV’si** seçeneğiyle zaman, gövde konumu, hız, toplam kuvvet ve her bacağın yükünü kaydet. Geçersiz konumda ya da desteğin aşırı sıkıştığı bir yürüyüşte hesap gerekçesiyle durur.

[Hesapların açıklaması, varsayımlar ve örnek ölçümler](docs/Fizik.md) · [Doğrulama komutları](docs/Testler.md)

## Sekiz bacakla yürüyüş

1. **3B model** sekmesinde **Oynat** düğmesine bas. Kamera için modeli sürükle. Zaman çizelgesindeki bir satıra tıklayarak o bacağı turuncu renkle izle.
2. **İki grup** ve **Dalga** arasında geçiş yap. Aynı ölçülerde hangi ayakların birlikte bastığına bak. Zemindeki beyaz artı, varsayılan kütle merkezinin izdüşümüdür. Yeşil alan merkezi içerir. Turuncu renk sınırı veya dışarıda kalan merkezi gösterir.
3. **Aynı ölçülerde iki yürüyüş** bölümünde **Dalga** altındaki kritik anı aç. Varsayılan %60 basışta merkezin alan dışında kaldığı bir anı göreceksin.
4. **Tek tek kaldır** düğmesiyle Dalga yürüyüşünde basış oranını %87,5 yap. Her adımda bir bacak salınıma geçer, yedisi basar. Dört bacakta bu ayar %75 olur.
5. **Destek CSV’si** iki yürüyüş için 200'er anı dışa aktarır. Üstteki **CSV indir** ise seçili yürüyüşte her bacak için 401 konum ve açı verir.

| Sekiz bacak, merkez (0, 0) | En az temas | Merkez alan içinde | En düşük kenar marjı |
| --- | ---: | ---: | ---: |
| İki grup, %60 basış | 4 | 200/200 | 85,98 mm |
| Dalga, %60 basış | 4 | 76/200 | −92,64 mm |
| Dalga, %87,5 basış | 7 | 200/200 | 101,00 mm |

Bu değerler başlangıç ölçülerindeki 200 örneğe aittir. İki düzende de en az dört ayak basarken temas noktalarının dağılımı değişir. Noktaların çevrelediği alan, dinamik dengeyi tek başına göstermez.

## Nitro • Güç tavanı menzili nasıl değiştirir?

**Nitro** sekmesinde **Güç sınırlıyken hangi salım daha uzağa ulaşır?** bölümüne in ve **Oynat** düğmesine bas. Başlangıçta her iki denemede 1 kg kütle, 1,8 J kullanılabilir enerji ve 45° açı var.

- **10 W** sınırında 100 ms içinde en fazla 1 J aktarılır. İdeal menzil 20,39 cm olur. 400 ms içinde 1,8 J aktarılabilir ve menzil 36,70 cm’ye çıkar.
- **18 W** sınırında iki süre de 1,8 J için yeterlidir. İki yörünge çakışır. Zaman çubuğu ile kalkış ve iniş anlarını karşılaştır.

## Kayıt ve profil alışverişi

- **Video ölçümü → Örneği yükle → Modele aktar** seçeneği, 30 kare/sn hız ve 10, 28, 40 numaralı kareler için 1 saniye çevrim ve %60 basış verir. Bu örnek sentetiktir. Yerel videolar cihazdan ayrılmaz. Kare hızı değişince videoda işaretlenen kareler temizlenir, elle yazılanlar korunur.
- **Unity için JSON** ile kaydet. **JSON aç** ile dosyayı geri yükle veya [dört](examples/arc-4-wave.json) ve [sekiz](examples/arc-8-wave.json) bacaklı Dalga örneklerini dene. Eski profiller geçerlidir. Kamera, merkez konumu ve Nitro ayarları yürüyüş profiline dahil değildir.
- **Tek bacak** sekmesi kendi ayarları ve 4 saniyelik çevrimi olan bağımsız bir hesaplayıcıdır. **Araştırma** sekmesinde kaynaklar ve deney sınırları bulunur.

## Unity 6

Unity Hub ile [Unity](Unity) klasörünü proje olarak aç. Proje Built-in 3D için hazırlandı. Hedef sürüm 6000.0.65f1. Standart Unity modüllerini kullanır. İlk açılışta düzenleyici olağan ayar ve önbellek dosyalarını üretir.

- **Tools → ThemyArc → Demo Sahnesi Oluştur** yeni sahnede kamera, ışık ve denetleyici oluşturur. **Play** düğmesine basıp **Game** görünümüne geç. Varsayılan Unity sahnesi dört bacakla, web arayüzü sekiz bacakla başlar.
- **Tools → ThemyArc → JSON ile Demo Oluştur** menüsünden tarayıcıdan indirdiğin profili veya [sekiz bacaklı Dalga örneğini](examples/arc-8-wave.json) seç. Play'e bas. Dört ve sekiz bacakta panelin altından yürüyüş düzenini değiştirebilirsin. Diğer örnekler [examples](examples) klasöründe. Menü mevcut sahneyi kapatmadan önce kaydetme fırsatı verir. Oluşturulan sahneyi saklamak için ayrıca kaydet.
- **Game → Statik yük** panelinden gövde kütlesi ve tork sınırını değiştir. Ağırlık, o anda basan ayaklara eşit dağıtılır. Panel en yüklü bacağı ve bu bacağın kalça ile diz momentlerini gösterir. Zamana bağlı yürüyüş ve iniş deneyleri tarayıcıdaki **Fizik** sekmesindedir.
- **Tools → ThemyArc → Kinematiği Doğrula** varsayılan hareketi tarar. Sonucu Console penceresinde izle.
- Basit yandan görünüş için boş bir sahnede boş bir GameObject oluştur. Üzerine ThemyArcLeg ekle. Scene görünümünde 2D ve Gizmos’u aç, nesneyi seçip F tuşuna bas ve yaklaştır. Inspector’da Phase değerini sürükle.

## Parça üretimi

[Beş sayfalık kılavuz](docs/ThemyArc-01.pdf) yürüyüş gözlemini, pim denemesini, motor hesabı örneğini ve kesim şablonunu içerir. Son sayfayı A4'e %100 ölçekte yazdır. 50 mm çizgiyi cetvelle kontrol et. İlk maket iki şerit ve iki kâğıt perçiniyle çalışır.

3B baskı için önce [delik numunesini](CAD/Numune.stl) dene. Uygun çapı seçtikten sonra [CAD](CAD) klasöründen yalnızca bir kol çeşidini iki kez bas. Kolun dış ölçüleri 118 × 18 × 4 mm, eksen aralığı 100 mm. Modelin geometrisi elle hareket ettirilen deney için hazırlandı. Parçaları yük taşıma, yaylı fırlatma, insana bağlama veya motorlu kullanım için doğrulamadık.

## Modelin sınırı

**3B model** gövdeyi sabit tutar ve erişim ile destek alanını inceler. **Fizik** gövdenin ileri ve yukarı hareketini hesaplar. **Eğim** deneyinde gövde öne ve arkaya da döner. **Engebe** ve **Arıza** deneylerinde yana kayma ve sağa veya sola yatma da hesaplanır. İleri yön sabittir. Bacak kütlesi, gerçek motor dinamiği ve malzeme dayanımı kapsam dışındadır. Simülasyondaki denge, fiziksel robotta doğrulanmadı.

**Nitro** güç ve süre sınırlarından aktarılabilir enerjiyi hesaplar. **Bacak itişi** hazır sıkışmış bacaklarla başlar. Ayaklar itiş boyunca yerde sabit kalır ve yükü eşit paylaşır. Motorun anlık gücü ve bacakları sıkıştırma süreci modellenmez. İki sıçrama deneyi de ilk temastan sonraki 1,2 saniyeyi inceler. Katsayılar varsayımsaldır. Proje motor komutu üretmez, insan kullanımına yönelik bir protez veya dış iskelet sunmaz.

## Kaynaklar ve doğrulama

- [Yürüyüş ve enerji modeli, araştırma kaynakları](docs/Arastirma.md)
- [Tekrar üretme ve test komutları](docs/Testler.md)
- [Unity kinematik çözücüsü](Unity/Assets/ThemyArc/ThemyArcKinematics.cs) ve [tarayıcı çözücüsü](web/motion.js)
- [C# test projesi](tests/dotnet/README.md)

## Bir sonraki deney

Tek bacakta aynı dört ayak hedefini kâğıt makette, yandan çizimde ve Unity sahnesinde karşılaştır. Ardından gövde kütlesini, eklem sınırlarını ve taban temasını ölçerek varsayılan katsayılarla karşılaştır. Bu veriler olmadan motor seçimi veya fiziksel sıçrama hedefi belirlenemez.
