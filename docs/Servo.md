# ARC-4 • Servo sınırları, gecikme ve enerji

**Bir ayağa verilen komutla ayağın gerçekten ulaştığı yer arasındaki fark yürüyüşü nasıl etkiliyor?** Bu deney, [v0.7 üç ayaklı yürüyüşünü](UcAyak.md) hız ve ivmesi sınırlı eklemlerde sınar. Model, belirli bir motor üzerinde kalibre edilmemiştir.

Bu sayfadaki v0.8 koşularında sanal IMU ve otomatik adım kapalıdır. Aynı motor modeliyle gürültülü sensör ölçümünü kullanmak için [v0.9 deneyini](IMU.md) aç.

## Deneyi tekrarla

1. [ThemyArc.html](../ThemyArc.html) dosyasını tarayıcıda aç. İlk ekrandan **ARC-4 servo ve enerji deneyi** seçeneğine gir. Varsayılan deney bir çevrimdir. Tablolar için **Geçişten sonraki yürüyüş → 3 çevrim** seç.
2. **Arıza anı** düğmesiyle 1,000 saniyeye git. Kırmızı çarpı sol ön ayağın desteğini kaybettiğini gösterir. Sağlam bacaklar henüz eski komutları izler. **Algılama** ile 1,020 saniyeye geç. Yeni plan o anda başlar.
3. **En yüksek güç** düğmesiyle deneydeki en yüksek anlık elektrik talebine git. **Servo takibi ve enerji** panelinde açı hatası, hız, güç ve biriken enerji arasında geçiş yap. Sabit özet tüm koşuya, düğmelerdeki değerler seçili ana aittir.
4. **Adım planını karşılaştır** önceki sonucu saklar ve aynı servo sınırlarıyla diğer planı çalıştırır. İki koşunun süresi farklıysa elektrik tüketimlerinden tasarruf yüzdesi çıkarma. Erken duran bir koşu daha kısa süre çalışır.
5. Gecikmenin etkisini tek başına ölçmek için uyarlamayı açık tut, **Referans al** düğmesine bas ve yalnız arıza algılama süresini değiştir. **Servo sınırları ve gecikme** kapatıldığında v0.7'nin anlık takip varsayımı kullanılır.

## İki plan arasındaki fark

| Özellik | Özgün komutlar | Servoya uyarlanmış komutlar |
| --- | ---: | ---: |
| İlk basış oranı | %60 | %84 |
| İlk adım ve kaldırma | 60 ve 30 mm | 24 ve 12 mm |
| Arıza sonrası adım ve kaldırma | 40 ve 9 mm | 24 ve 8 mm |
| Salınım | 65 ms | 90 ms |
| Yatay adımın hızlı bölümü | Salınımın %24–76'sı | Salınımın %16–84'ü |

Tablo [ARC-4 başlangıç profili](../examples/arc-4.json) içindir. Uyarlama, ilk adımdan itibaren basış oranını en az %84 tutar. Adım boyunu seçilen sınırla (varsayılan 24 mm), kaldırmayı 12 mm ile sınırlar. Bu seçim arıza anını ve arızalı ayağın kimliğini kullanmaz. 3B modeldeki kayıtlı ayarlar değişmez. Karşılaştırma ilk yürüyüşü ve toparlanmayı birlikte sınar.

Algılamadan sonra uyarlanmış planda gövde ilk 80 ms içinde 20 mm alçalacak şekilde ayaklar çekilir. Yatay aktarıma 10 ms sonra başlanır. Sonraki 320 ms'de alçalma hedefi 10 mm'ye döner. Böylece ayaklar yer değiştirirken temas yükü azalır. Bu yöntem geçiş sırasında bütün ayakların kısa süre yüksüz kalmasına yol açabilir. Çok kısa çevrimlerde süreler geçişe sığacak şekilde kısalır. Salınım en fazla çevrimin sekizde biridir.

## Motor ve algılama modeli

- [Takipçi](../web/servo.js) her bacağın yatay dönüş, kalça ve diz açılarını bağımsız izler. İlk poz hedefe eşit, açısal hız sıfırdır. Hedef hızına önceki konum hatasından hesaplanan düzeltme eklenir. Ardından hız ve bir zaman adımındaki hız değişimi sınırlanır. İvme sınırı hedefe yaklaşırken fren mesafesini de belirler.
- Varsayılan sınırlar **600°/s** ve **24.000°/s²**. Bunlar değiştirilebilir deney değerleridir. İlk aşamada izlenen yol komut açılarından, ayağın gerçek konumu ileri kinematikten, yerel hızı ise eklem hızlarının geometrik dönüşümünden gelir. [Temas hesabı](../web/rough.js), eklem momentleri, destek üçgeni ve görüntü aynı gerçekleşen pozu kullanır. Önceki anlık düşey hız müdahalesi servo açıkken uygulanmaz.
- Arıza anında bacak kuvveti, torku ve motor tüketimi sıfırlanır. Bildirim gecikmesi 0–200 ms arasında değişebilir. Algılama gerçekleşene kadar sağlam ayaklar ilk yürüyüşe devam eder. Yalnızca arıza sinyali gecikir. Arazi ve gövde ölçümlerinde gürültü veya gecikme yoktur.
- [Yürüyüş planı](../web/tripod.js) sağlam bacakların sırasını yarım çevrimde değiştirir. Arızadan sonraki planlanan gözlem süresi bildirim gecikmesi kadar uzar. Böylece tamamlanan yürüyüş çevrimlerinin süresi aynı kalır.

## Enerji nasıl hesaplanıyor?

Her etkin eksende dış yük momenti tork sınırından sonra alınır. Motorun mekanik gücü **−τ_dış × ω** olarak hesaplanır. Pozitif ve negatif bileşenler eksen bazında ayrılır. Frenleme enerjisi geri kazanılmaz.

[Elektrik modeli](../web/energy.js) her etkin motor için 0,12 W boşta güç, 2 W/(N·m)² yük kaybı ve pozitif işte %75 verim varsayar. Bir motor için tahmini güç **0,12 + 2τ² + max(0, −τω) / 0,75** watt olur. [Toplam tüketim](../web/drive.js) her çözücü adımının başındaki gücün adım süresiyle çarpılıp biriktirilmesiyle bulunur. Yüksüz bacakta boşta tüketim sürer. Arızalı bacak tamamen kapalı sayılır.

Bacaklar kütlesiz kabul edildiği için rotor ve uzuv ataleti, dişli sürtünmesi, yükle azalan motor hızı, sıcaklık ve besleme gerilimi modellenmez. Elektronik kartların tüketimi de dahil değildir. Sonuçlar batarya süresi veya donanım yeterliliği hesabında tek başına kullanılmamalıdır. Yeni fizik deneyi tarayıcı ve Node.js içindir. Unity ve gerçek donanım üzerinde doğrulanmadı.

## Ölçüm yöntemi

**Yürüdü** sayılmak için üç tam çevrimin her birinde üç sağlam ayak da yükten çıkmalı, en az 1 mm yerden ayrılmalı ve sonraki salınımdan önce yeniden yük almalıdır. Ayrıca gövdenin her çevrimde ileri yönde net hareket etmesi gerekir. Süreyi tamamlayan, adım atan fakat geriye kayan koşular da kaydedilir.

[Karşılaştırma](../examples/drive-4.csv) dört zemin, dört farklı arıza ve iki planı kapsar. Düz zeminde engebe sıfır, diğerlerinde 12 mm'dir. Başlangıç kütlesi 1 kg, sürtünme katsayısı 0,65 ve eklem tork sınırı 1,2 N·m'dir. İlk saniyede bir bacak kaybedilir. 20 ms gecikmede geçiş 3,02 saniyede, üç çevrim 15,02 saniyede biter.

| Zemin | Özgün, yürüdü | Uyarlanmış, yürüdü | Uyarlanmış planda geçiş sonrası net ilerleme |
| --- | ---: | ---: | ---: |
| Dalgalı | 2/4 | 4/4 | 38,07–69,40 mm |
| Düz | 2/4 | 4/4 | 43,88–50,77 mm |
| Enine tümsek | 2/4 | 3/4 | −2,29–71,40 mm |
| Çapraz sırt | 2/4 | 4/4 | 27,36–56,37 mm |

Uyarlama açıkken 16 koşu da süreyi tamamladı. Geçiş sırasında hiçbir ayağın yük taşımadığı toplam süre koşu başına 22,87–65,55 ms arasında değişti. Sonraki 12 saniyede en az iki ayak yükte kaldı. Geçiş dahil en yüksek eğilme 9,24°, geçişten sonra 2,32° oldu. Tüm koşularda en az bir eklem 1,2 N·m tork sınırına ulaştı. En büyük takip hatası özgün komutlarda 35,31°, uyarlanmış komutlarda 5,66° idi.

Yalnızca iki planın da süreyi tamamladığı **sekiz eşleşmede** ortalama toplam tüketim 29,27 J'den 26,18 J'ye indi. Aynı koşullarda geçişten sonraki ortalama net ilerleme 116,07 mm'den 47,32 mm'ye indi. Daha az enerji harcayan robot aynı sürede daha az yol aldı. Bu sonuç, mesafe başına enerji veriminin arttığını göstermez.

[Tümsek deneyi](../examples/drive-ridge.csv) uyarlanmış plana 24 ve 30 mm adım boyu sınırları uygular. Sağ arka ayağın kaybında 24 mm ile dokuz adım sayılmasına rağmen gövde toplam 2,29 mm geriye kaydı. **Sağ 2 → Enine tümsek → 3 çevrim** ayarlarında sınırı 30 mm yapınca net ilerleme 32,05 mm oldu. Aynı tümsekte 30 mm ile dört arıza seçiminin dördünde de her çevrimde ilerleme doğrulandı. Net ilerleme 32,05–84,40 mm arasındaydı. Bu ayar sorun görüldükten sonra denendi. Diğer yüzeyler ve arıza anları için tek bir en iyi değer çıkarılamaz.

[Gecikme taraması](../examples/drive-delay.csv) dalgalı zeminde dört bacağın her birini 0, 20, 60, 120 ve 200 ms bildirim gecikmesiyle dener. 20 ms satırları ilk karşılaştırmada da yer alır. Bu noktalar arasındaki tüm gecikmeler için bir eşik çıkarılamaz.

| Bildirim gecikmesi | Üç çevrimde ilerleyen | Arızadan sonraki en yüksek eğilme |
| --- | ---: | ---: |
| 0 ms | 4/4 | 4,52° |
| 20 ms | 4/4 | 9,24° |
| 60 ms | 4/4 | 13,64° |
| 120 ms | 3/4 | 45° durma sınırı |
| 200 ms | 2/4 | 45° durma sınırı |

120 ms gecikmede sol ön, 200 ms gecikmede sol ön ve sol arka ayak kayıplarında deney erken durdu. Her iki taramada da arıza ilk çevrimin %25'inde oluşur. Sonuçlar farklı yürüyüş fazları, yüzeyler ve motorlar için genellenemez.

## Yeniden üretim

Depo kökünde Node.js 18 veya üzeriyle çalıştır.

~~~sh
node tests/servo.test.js
node tests/energy.test.js
node tests/drive.test.js
node tools/drive_compare.js > servo.csv
node tools/drive_compare.js --delay > gecikme.csv
node tools/drive_compare.js --ridge > tumsek.csv
~~~

- `initial_travel_mm` deneyin başlangıcındaki adım boyunu, `servo_paced` uyarlama seçimini, `completed` planlanan süreyi tamamlamayı, `walked` yukarıdaki yürüyüş koşulunu gösterir. `steps` tamamlanan çevrimlerde doğrulanan toplam adımdır.
- `post_*` arızadan son kareye, `walk_*` geçiş sonundan son kareye kadar olan ölçümlerdir. `*_unloaded_ms` hiçbir ayağın düşey yük taşımadığı süreyi verir. `walk_x_mm` ileri eksende net harekettir.
- `electric_j` başlangıçtan itibaren tahmini tüketimdir. `walk_electric_j` yalnızca geçiş sonrasını kapsar. Ulaşılamayan evreler boş bırakılır. [Kare bazlı dışa aktarım](Testler.md#servo-sütunları) motorların tek tek incelenmesini sağlar.
