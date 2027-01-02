# ThemyArc 0.15 • Hareket ve zemin kuvvetleri

**3B model** sekmesinde bacakların gövdeye göre yolunu seçersin. **Fizik** sekmesinde zemin kuvvetlerinin gövdeyi ne kadar hareket ettirdiğini görebilirsin. Gövde ileri ve yukarı hareket eder. **Eğim** deneyinde buna öne ve arkaya dönüş eklenir. [Engebe deneyinde](Engebe.md) gövde ayrıca yana kayar, sağa ve sola yatar. Eğimde hedef zemine paralel kalmak, engebede ise gövdeyi yatay tutmaktır. [Arıza deneyinde](Ariza.md) tek ayağın desteği kesildiğinde diğer ayakların yeni bir sıraya geçmesini sınayabilirsin. Altı deneyde de bacaklar kütlesiz kabul edilir.

ARC-4’te [üç ayakla yürüyüş](UcAyak.md) gövdeyi sağlam ayaklara doğru kaydırır. Sarı işaret gövdenin hesaplanan konumunu, iki yatay hedef ise ayak planından beklenen kaydırmayı gösterir. Ağırlık merkezi gövdenin geometrik merkezindedir.

**ARC-4 servo ve enerji deneyi** ile [eklem hızı ve ivmesi sınırlı modeli](Servo.md) açabilirsin. Arıza anında destek kesilir. Bildirim gecikmesi geçtikten sonra denetleyici kalan ayaklar için yeni komutlar üretir. Temas kuvvetleri gerçekleşen eklem konumlarından hesaplanır.

**ARC-4 IMU ve otomatik adım** ile [gürültülü ölçüm, denge ve adım seçimini](IMU.md) dene. Bu kısayol enine tümseği, sağ arka ayağın kaybını ve üç çevrimi seçer. Geçişten sonraki mesafe, arızadan sonraki toplam yer değiştirmeden ayrı gösterilir.

**ARC-4 darbe ve kayma deneyi** ile [her adımda araziyi değerlendirmeyi, kaymayı ve gövdenin toparlanmasını](Toparlanma.md) incele. Denge tepkisini ve adım seçimini ayrı ayrı karşılaştırabilirsin. Aynı deneyde hem gövdenin dengelenme süresini hem de gerçekten tamamlanan adımları kontrol et.

**ARC-4 kaygan zeminde yürüyüş** ile [sürtünme tahmini ve yük aktarımını](Tutunma.md) incele. Bir adımın hızlı ileri salınımına izin verilmesi ve o adımın fiziksel olarak tamamlanması ayrı ölçülür.

**ARC-4 ayak teması ve kurtarma** ile [her ayaktaki sürtünmeyi, araziye uyarlanmış motor komutlarını ve ani yük kaybını](AyakTemasi.md) incele. Kesikli halka önceki zemin seviyesini, turuncu halka alçalan yüzeyi gösterir. Aynı düşüşü kurtarma açık ve kapalıyken karşılaştır.

**ARC-4 değişen zeminde yürüyüş** ile [yeni sürtünme ölçümünü, motor takibini ve yanal desteği](DegisenZemin.md) incele. **Yürüyüş sırasında sürtünme** ayarı, yüzeyin katsayısını ilk çevrimin ortasında değiştirir. İkinci çevrim varsa bir çevrim sonra ilk yüzeye dönülür. Karşılaştırma düğmesi deney koşullarını korur.

**ARC-4 engel ve enerji deneyi** ile [ayağın hangi yoldan geçeceğini ve adım uzunluğunun enerjiye etkisini](BasisPlani.md) incele. Turuncu daireler dünya koordinatlarında sabittir. Model, ayak ucunun engel sınırını geçip geçmediğini ardışık fizik konumları arasında da kontrol eder. Kesişmede deney durur. Engelin gövdeye veya bacağa uygulayacağı kuvvet hesaplanmaz.

**ARC-4 30 mm tümsek · dengeli yerleşim** ile [araziye göre dengeli ayak yerleşimi](AraziYerlesimi.md) deneyini başlat. Öngörülü destek aktarımının ek sınırı azaltılır, yüksek kotta daha yumuşak yük aktarımı uygulanır ve engel içermeyen açık yüksek sırt parkurunda her ayağın izinli X/Z basış ofseti ayrı seçilir. Geometri, temas ölçümü, motor sınırları ve adım doğrulayıcısı fizik çözücüsünde korunur.

**ARC-4 25 mm tümsek · yeniden planla** ile [yüksek engelde öngörülü yeniden planlama](YenidenPlanlama.md) deneyini başlat. Yüksek kotlu aynı sıra desteklerine göre gövde konumunun aktarımı genişler; riskli kalkışlarda salınım tepe fazı ve aday ileri adım boyu sınırlandırılmış biçimde değiştirilir. Toplam salınım süresi ve fiziksel temas doğrulaması aynı kalır.

**ARC-4 yüksek tümsek · 90 adım** ile [araziye uyarlanan ayak açıklığı](AyakAcikligi.md) deneyini başlat. İki destek noktasının geometrisi, yaklaşık düşey hareket, yerel yükseklik örnekleri ve önceki ölçülen açıklık, sınırlı bir erken kaldırma yayı üretir. Ayak hareketi gerçek servo ve temas çözücüsünden geçer. Öngörülü denge deneylerinde adımlar artık fizik alt adımlarındaki ayrılma ve yeniden yüklenme kanıtlarıyla doğrulanır.

**ARC-4 öngörülü denge · 90 adım** ile [öngörüye dayalı yük aktarımını](DengeOngorusu.md) incele. Destek ayaklarının ölçülen normal yükü ve geometrisi ile gövde hızı, yaklaşan destek kaybı için bir rezerv tahmini üretir. Sınırlandırılmış X/Z ağırlık aktarımı ve önceden ayarlanan salınım yüksekliği mevcut fiziğe ayak hedefleri üzerinden etki eder. Çevrim başına destek kaybı süresi her fizik alt adımında birikir. 30 çevrimlik kapalı/açık karşılaştırmada sadece öngörü seçeneği değişir.

**ARC-4 tork ve menzil deneyi** ile [ısıl tork düşüşü, yük altında gerilim ve menzil doğrulamasını](Menzil.md) incele. Üç ila otuz çevrim boyunca aynı fiziksel durumu ilerletebilirsin. Sonuç kartları deneyin tamamını, grafikteki imleç ve canlı değerler seçili anı gösterir. Pilin tükendiği anda ölçülen net mesafe ile önceden sabitlenen tahmini karşılaştır.

**ARC-4 akıllı sürüş ve batarya** ile [hız, denge ve enerji kararlarını](Surus.md) incele. Turuncu çizgi en yüksek servo hatasını, beyaz çizgi seçili zamanı gösterir. Ekrandaki son şarj ve en yüksek sıcaklık tüm koşuyu özetler. Grafiğin altındaki değerler seçili ana aittir.

## Başlangıç koşulları

**3B model → JSON aç** ile [sekiz bacaklı profili](../examples/arc-8.json) yükle. İki grup, %60 basış, 4 saniyelik çevrim ve 160 mm kalça yüksekliği kullanılır. **Fizik** sekmesinde **Başlangıç** koşulunu seç.

1. **Yürüyüş** sonucunu **Referans al** ile sakla. Sürtünme katsayısını elle 0 yap. Ayaklar hareket ederken durgun gövdeye yatay kuvvet iletilemediği için ilerleme sıfıra iner. **Düşük sürtünme** seçeneğinde katsayı 0,02’dir.
2. **Başlangıç** koşuluna dön. **İdeal kalkış** için 1 J ve 45° kullan. **İlk temas** 203,9 ms’de, **En yüksek kuvvet** 209,4 ms’de gerçekleşir. Sürtünmeyi tekrar 0 yap. İlk temas mesafesi korunur, gövde inişten sonra da 1 m/s yatay hızla ilerler.

| Deney | Sürtünme | İlk temasa kadar | Son yatay konum | Dikey kuvvet tepesi |
| --- | ---: | ---: | ---: | ---: |
| Yürüyüş | 0,65 | — | 108,15 mm | 13,49 N |
| Yürüyüş | 0 | — | 0 mm | 13,49 N |
| İdeal kalkış | 0,65 | 20,39 cm | 21,26 cm | 94,39 N |
| İdeal kalkış | 0 | 20,39 cm | 140,39 cm | 106,98 N |
| Bacak itişi | 0,65 | 17,39 cm | 18,08 cm | 83,92 N |
| Bacak itişi | 0,10 | 4,45 cm | 4,57 cm | 120,07 N |

Son konum, iniş deneyinde ilk temastan 1,2 saniye sonraki konumdur. Sürtünme katsayısı tork talebini de değiştirir. Dolayısıyla tork sınırlaması devreye girdiğinde dikey kuvvet tepesi değişebilir.

## Hesabın temeli

Başlangıçta kütle 1 kg, yer çekimi 9,81 m/s², eklem sınırı 1,2 N·m’dir. Her ayağın yay sertliği 1.800 N/m, sönümü 12 N·s/m’dir. Hesapta uzunluklar metre, hızlar m/s, zaman saniyedir.

- **Yürüyüşte** gövde durgun ve yaylar yüksüz başlar. Ayaklar programlanan yolu izler. Zemine gömülme miktarı sıkışmayı verir. İlk kuvvet tepesi, örnekte 20 ms’de gövde zemine otururken oluşur. [Çözücü](../web/walk.js) bir çevrim boyunca en çok 1 ms’lik sabit adımlarla önce hızı, ardından konumu günceller.
- **İdeal kalkışta** [Nitro’dan](Arastirma.md#nitro-deneyi) alınabilen net kalkış enerjisi ile ilk hız hesaplanır. $v_0=\sqrt{2E/m}$ bağıntısında enerji joule cinsindendir. İtiş adımı atlanır. Her iki uçuşta hava direnci sıfır kabul edilir. [İnişte](../web/landing.js) ayaklar aynı anda yere ulaşır, bacaklar düşeyde sıkışır. Temas adımı en çok 0,5 ms’dir.

Temas sırasında sıkışma $d$, düşey hız $v_y$ ve yatay hız $v_x$ olsun. Pozitif yönler yukarı ve ileridir. Önce her ayak için $F_y=\max(0,kd-cv_y)$ hesaplanır. Böylece zemin ayağı aşağı çekmez. Yatay tepki $-80v_x$ ile başlar ve büyüklüğü $\mu F_y$ ile sınırlanır. 80 N·s/m katsayısı düşük hızda sürtünmeyi yumuşatır. Havada iki kuvvet de sıfırdır.

[Eklem momenti](../web/loads.js) $\tau=J^T F$ ile bulunur. Burada $J$, eklem hareketini ayak hareketine bağlar. Bir eksende sınır aşılırsa o ayağın iki kuvveti de aynı oranda azaltılır. Gövde ivmeleri $a_x=\sum F_x/m$ ve $a_y=\sum F_y/m-g$ olur. Ekranda dikey kuvvet tüm ayakların toplamı, tork ise en yüksek mutlak eklem momentidir. Sınır sürelerinde eş zamanlı olaylar bir kez sayılır.

## Eğimde gövde açısı

**Eğim → Dengelemeyi karşılaştır** seçeneği mevcut sonucu referans alır ve yalnızca dengelemeyi değiştirir. Turuncu kesikli eğri ilk denemeyi, yeşil eğri güncel denemeyi gösterir. İki çevrim de tamamlandıysa ve diğer ayarlar aynı kaldıysa uygulama açısal sapmadaki değişimi hesaplar.

| +6° yokuş, sekiz bacak | En büyük mutlak sapma | Sapma zamanı | Yatay ilerleme |
| --- | ---: | ---: | ---: |
| Dengeleme kapalı | 0,2464° | 2,5608 s | 94,87 mm |
| Dengeleme açık | 0,0792° | 0,5300 s | 94,94 mm |

[Eğim çözücüsünde](../web/balance.js) zemin açısı $\alpha$, gövde açısı $\theta$ ve açı hatası $e=\theta-\alpha$ olur. Pozitif değerler burnu yukarı kaldırır. Gövde zemine paralel ve hareketsiz başlar. Yatay konum $x$, dünya yüksekliği $y$ ve zemine dik açıklık $h=y\cos\alpha-x\sin\alpha$ olarak hesaplanır. Yokuş aşağı kayarken $y$ negatif olabilir. Uzaklık grafiğinde ve anlık göstergede görünen değer $h$’dir.

Ayak hareketi önce gövdeyle döndürülür. Temas, zemine dik ve teğet doğrultularda hesaplanır. Ayak hızına gövde dönüşünün katkısı da girer. Gövdeyi 40 mm kalınlığında, bacak sayısına göre 50, 66, 124 veya 184 mm uzunluğunda homojen bir kutu kabul ediyoruz. Atalet momenti $I=m(L^2+0{,}04^2)/12$ için $L$ metre cinsindendir. Açısal ivme, ayak kuvvetlerinin gövde merkezine göre toplam momentinin $I$’ya bölümüdür.

**Dengeleyici** ön ve arka ayakların normal yüklerini yeniden paylaştırır. Her ayağın merkeze göre eğim boyunca konumunu 0,10 metreye bölüp sonucu −1 ile 1 arasında sınırlıyoruz. Buna $a_i$, normal yüklerle ağırlıklandırılmış ortalamasına $\bar a$ diyelim. Hata radyan cinsinden alınır. $u=220e$ değeri ±0,45 ile sınırlanır. Normal yükler $N'_i=N_i[1-u(a_i-\bar a)]$ olur. Böylece toplam normal yük, tork sınırı uygulanana kadar korunur. Havada dengeleyici moment üretmez. Bu katsayıları sayısal deney için seçtik.

Sürtünme ve eklem sınırları yeniden paylaştırılan kuvvetlere uygulanır. Eklem momentleri için kuvvetler gövde eksenlerine geri döndürülür. Açısal sapma 45°’ye ulaşırsa deney durur. Bu değer yazılımın durma eşiğidir. Model devrilme sonrasındaki çarpışmayı izlemez.

## Sıkışmadan kalkışa

**Bacak itişi → Sıfırla** ile 30 mm başlangıç sıkışması, 1 J iş bütçesi ve 45° hedef açısı seçilir. [İtiş çözücüsü](../web/push.js) bacaklar zaten sıkışmışken başlar. Ayaklar yerinde kalır. Gövde düz bir çizgi boyunca sabit ivmeyle hareket eder. Tüm bacaklar yükü eşit paylaşır. Bu deneyde gövdenin dönmediğini varsayıyoruz.

1. Sıkışma miktarı $d$ metre ise gövdeyi yükseltmek için $L=mgd$ kadar iş gerekir. Örnekte bu değer 0,2943 J’dür. Bütçe $E\le L$ ise kalkış gerçekleşmez. Kalan $K=E-L$ hareket enerjisinin üst sınırıdır.
2. Hedef açı $\beta$ için yatay ve dikey yer değişimlerinin oranı $r=\cot\beta$ alınır. Yatay hareket en çok 50 mm’dir. Tam bütçeyle yatay kuvvetin düşey kuvvete oranı $Kr/(K+L+Lr^2)$ olur. Bu oran sürtünme katsayısını aşarsa daha dik bir yol seçilir.
3. İtiş yolunda 201 konumda erişim, diz yüksekliği ve eklem momentleri kontrol edilir. Her eklem için ağırlığı taşıyan moment ile ivmeden gelen moment ayrı hesaplanır. İvme bileşenini 0 ile 1 arasında aynı katsayıyla çarparız. Tüm eklemlerin sınırına uyan en yüksek katsayı $\lambda$ seçilir. Uygun pozitif katsayı yoksa deney başlamaz. Bu yöntem seçilen yoldaki örnekleri denetler. Bütün olası yollar arasında en iyi sonucu aramaz.
4. Kalkıştaki hareket enerjisi $\lambda K$ olur. Örnekte bu değer 0,7057 J, kalkış süresi 71,42 ms ve itiş boyunca toplam dikey kuvvet 21,57 N’dur. Havada geçen 171,27 ms boyunca gövde 14,39 cm ilerler. İtişteki 3 cm de sayılınca ilk temas konumu 17,39 cm, zamanı 242,69 ms olur. En yüksek dikey yük 247,69 ms’de 83,92 N’a ulaşır.

Zaman grafiğindeki renkli aralıklar etkin deneyin evreleridir. **İtiş ve ilk temasa yakınlaş** seçeneği ilk temastan 50 ms sonrasına kadar olan bölümü gösterir. Zaman çubuğunda bu aralığın dışına çıkınca grafik yeniden tüm süreyi gösterir. Enerji grafiği anlık hareket enerjisini izler. Özet, kalkış anında kullanılan işin dağılımını verir.

Nitro’dan aktarılan büyüklükler kütle, açı ve kısa salımın enerjisidir. **Bacak itişi** bu enerjiyi iş bütçesi kabul eder. Salım süresi itiş süresini sabitlemez. Motorun anlık gücü, hız eğrisi, bacakları sıkıştırma işi ve diğer kayıplar bu deneyde ayrıca modellenmez.

## Sonuçları yorumlarken

Hedefe erişilemiyorsa, diz zeminin altına geçiyorsa veya gövde yere ulaşıyorsa deney durur. Yürüyüşte ek bir sayısal sınır vardır. Ayağın gömülmesi başlangıç kalça yüksekliğinin %20’sini aşarsa hesap kesilir. Örnek profilde **Düşük tork sınırı** seçildiğinde 32 mm eşiği yaklaşık 0,118 saniyede aşılır. Bu eşiği yazılım belirler. Erken duran koşunun sonuçları yalnızca hesaplanan süreyi kapsar.

Unity’de [Statik yük](../Unity/Assets/ThemyArc/ThemyArcLoads.cs) paneli ağırlığı basan ayaklara eşit paylaştırır ve gerekli momenti eklem sınırıyla karşılaştırır. Web’deki hareket ve iniş sırasında yük dağılımı zamanla değişir. Her iki yaklaşımda da gerçek motor hızı, akım, ısı ve malzeme dayanımı doğrulanmamıştır.

[Modern Robotics • Eklem momentleri](https://modernrobotics.northwestern.edu/nu-gm-book-resource/5-2-statics-of-open-chains/) · [Drake • Sürtünme modelleri](https://drake.mit.edu/doxygen_cxx/group__friction__model.html) · [Testleri çalıştırma](Testler.md)
