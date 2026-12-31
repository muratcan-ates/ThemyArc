# ThemyArc • Tasarım kararları

[Fizik sekmesinin denklemleri ve sınırları](Fizik.md) eğimli zeminde dengeyi, eş zamanlı bacak itişini ve iniş temasını açıklar. [Engebe deneyinde](Engebe.md) ayaklar yüksekliği bağımsız izler ve gövde iki eksende döner. Aşağıdaki geometrik karşılaştırmada gövde sabittir.

## Bir bacağı dört düzene taşımak

Tablodaki düzenler bu prototip için seçilmiş örneklerdir. Yürüyüşlerin doğadaki hareketi bire bir temsil ettiği varsayılmıyor.

| Düzen | Eksen sayısı | Zamanlama | Ölçülecek konu |
| --- | ---: | --- | --- |
| Sabit tek bacak | 2 | Tek ayak çevrimi | Erişim ve açı sınırları |
| İki ayaklı robot | 4 | Yarım çevrim kayma | Basış değişimi ve ileride bilek gereksinimi |
| Dört bacaklı örümcek biçimi | 12 | Çapraz çiftler veya dalga | İki noktalı destek süresi |
| Sekiz bacaklı düzen | 24 | İki dörtlü grup veya dalga | Destek alanı ve gövde merkezinin etkisi |

Yatay ve düşey hareket eksenleri +X ileri, +Y yukarı ve +Z sağ olacak şekilde seçildi. Bölgesel tek bacak grafiğinde başlangıç kalçadır. 3B sahnede başlangıç, gövdenin altındaki zemin noktasıdır. Böylece aynı orta basış, tek bacakta y = −160 mm ve 3B sahnede y = 0 mm olarak okunur.

İki kol başlangıçta 100'er mm. En öndeki ve arkadaki hedef arasında 60 mm var. Düşey kaldırma 30 mm. Her evrede yerel süre u sıfırdan bire gider. Yatay geçiş için 3u² − 2u³, salınımda kalkış için 30 sin²(πu) kullanılır. Böylece ayak hedefinin hızı evre sınırlarında sıfıra iner. Sabit hızla ilerleyen bir gövdede kaymasız zemin teması çıkarımı yapılamaz.

Dört ve sekiz bacaklı kiplerde 28 mm yatay kalça kolu ayağa yönelir. Dönme merkezine göre nötr yatay uzaklık 104 mm. Geriye kalan düzlemde kalça ve diz açıları çözülür. Çözücü, hedef uzaklığı iki kolun boyları farkının mutlak değerinden küçük veya toplamından büyükse hatayı gösterir. [Illinois Üniversitesi, düzlemsel ters kinematik](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html)

### 200 konumluk karşılaştırma

İki grup düzeninde gövde merkezi (0, 0), basış oranı %60 ve başlangıç ölçüleriyle eşit aralıklı 200 faz örneği alındı. Dört bacaklı düzende 40 örnekte, sekiz bacaklı düzende 200 örnekte gövde merkezinin yere izdüşümü basan noktaların çevirdiği alanın kesin olarak içinde kaldı. Dört bacaklı kipte diğer örneklerde çapraz iki nokta yalnızca bir doğru parçası tanımlar.

Bu ölçüm, varsayılan adım dizisinin geometrik sonucudur. Ayak boyutu, kayma, gövde ivmesi ve düşey kuvvet paylaşımı modele dahil edilmedi. İki ayaklı modelde iki noktayla bir alan oluşmadığından bu gösterge denge kararı vermeye uygun değildir. [MIT, temas bölgesi ve düz zemin varsayımı](https://groups.csail.mit.edu/robotics-center/public_papers/Dai16.pdf#page=29)

### Dalga ve kritik an

Dalga düzeninde basış sırası sol önden sol arkaya, ardından sağ arkadan sağ öne döner. Bacak sayısı N, sıradaki konum k ve çevrim fazı p olsun. Sıra 0’dan başlar. Her bacak için yerel faz, p − k/N değerinin [0, 1) aralığına sarılmasıyla bulunur. Yerel faz basış oranından küçükken ayak basıştadır. Basış oranı 1 − 1/N olduğunda salınım için tam bir sıra aralığı kalır.

Merkezin çokgenin her kenarını taşıyan doğruya işaretli dik uzaklığını hesaplayıp en küçük değeri alıyoruz. Pozitif marj içeriyi, negatif değer dışarıyı gösterir. Dışarıdaki bir nokta için bu değer, en yakın köşeye olan Öklid uzaklığı anlamına gelmez. Üç doğrusal olmayan temas noktası yoksa kenar marjı hesaplanmaz.

| Dalga | Basış | En az temas | Alan olan örnek | Merkez içeride |
| --- | ---: | ---: | ---: | ---: |
| 4 bacak | %60 | 2 | 80/200 | 38/200 |
| 4 bacak | %75 | 3 | 200/200 | 98/200 |
| 8 bacak | %60 | 4 | 200/200 | 76/200 |
| 8 bacak | %75 | 6 | 200/200 | 200/200 |
| 8 bacak | %87,5 | 7 | 200/200 | 200/200 |

İlk satırdaki dört bacaklı robotta basış oranını %75’e çıkarınca her örnekte üç ayak basar. Merkez, 102 örnekte üçgenin içinde kalmaz. Bu, yalnızca temas sayısına bakmanın eksikliğini gösterir. Daha yüksek basış oranı aynı çevrim süresinde salınımı kısaltır. Gereken eklem hızları ayrıca incelenmelidir.

Kritik an öncelikle herhangi bir bacağın hedefe ulaşamadığı ilk örnektir. Bütün hedefler erişilebiliyorsa alan oluşmayan ilk örnek seçilir. Tüm örneklerde alan varsa en düşük marjın görüldüğü an gösterilir. 200 örnek arasında kalan çok kısa olaylar kaçabilir. Diz merkezinin zemin altına geçmesi ayrıca anlık uyarı üretir.

## Örümcekler ve elektrik

1. [Barış Özcan’ın Kim videosu ve metni](https://barisozcan.com/yazi/orumcegi-egitip-sicratabilir-misiniz/) sıçrayan örümceğin mikrorobot araştırmasıyla bağını açıklıyor. [İlk çalışmada](https://pmc.ncbi.nlm.nih.gov/articles/PMC5940701/) bir Phidippus regius bireyi 15 görevi tamamladı. Tahmin edilen kas gücü sıçrama için yeterliydi. Basıncın katkısı dışlanmış değil. Kısa sıçramalarda daha alçak, uzak sıçramalarda daha dik açılar gözlendi.
2. [Örümcek eklemlerindeki hemolenf kanalları](https://pubmed.ncbi.nlm.nih.gov/41418877/) dolaşım sıvısını hidrolik akışkan olarak kullanır. Basınç bazı eklemleri açarken kaslar eklemi büker. Bunu bütün türler için tek bir sıçrama mekanizması olarak genellemek doğru olmaz.
3. [Yüklü ipekle havalanma](https://pubmed.ncbi.nlm.nih.gov/32795021/) araştırmasında üç laboratuvar kalkışında elektrostatik kuvvet ipek üzerinde etkiliydi. Bu deney, robot gövdesine daha çok statik yük vermenin bacak itişini artıracağını göstermiyor.
4. [Örümcekten esinlenen elektrohidrolik eklem](https://pmc.ncbi.nlm.nih.gov/articles/PMC8292915/) elektriksel çekimi sıvı basıncına ve eklem hareketine dönüştürüyor. Çalışmadaki özel düzenek dinlenme yüksekliğinin 14 katına sıçradı. Bu, o deneyin düşey sonucudur. Yatay mesafe veya ThemyArc performansı anlamına gelmez. Yüksek gerilim gerektiren bu yaklaşım araştırma referansı olarak kaldı.

## Nitro deneyi

Mühendislik açısından en yakın örnekler [Berkeley Salto](https://news.berkeley.edu/2016/12/06/wall-jumping-robot-is-most-vertically-agile-ever-built/) ve [UCSB’nin enerji biriktiren sıçrama robotu](https://news.ucsb.edu/2022/020619/hitting-new-heights). Buradaki ilke, motorun daha uzun bir süre boyunca yaptığı işi bir depoda toplayıp kısa bir hareket sırasında kullanmaktır.

Başlangıçta depo boş. Sabit 2 W giriş gücü, 1,5 saniye dolum ve 4 J kapasitede 3 J birikir. %60 örnek verimle hareket için 1,8 J kalır. İki salım için aynı verim varsayıldı.

| Deney | Aktarılan enerji | Süre | Ortalama çıkış gücü |
|---|---:|---:|---:|
| Uzun salım | 1,8 J | 400 ms | 4,5 W |
| Kısa salım | 1,8 J | 100 ms | 18 W |

Kısa salımda ortalama güç dört katına çıkar. Aynı enerji, kütle ve açı korunursa ideal menzil aynı kalır. Daha uzağa ulaşmak için kalkışa aktarılan enerjinin kütleye oranı ve kalkış açısı önemlidir. Gerçek bir düzende ayağın zeminle temas süresi, kullanılabilir strok ve motorun güç sınırı hangi enerjinin gerçekten harekete dönüştüğünü belirler.

İki ayrı üst sınır hesabı kullanılır. Tamamen düşey enerji aktarımı için 1 kg kütlede Δh = E/(mg) ≈ 18,35 cm. Tüm kullanılabilir enerjinin kütle merkezinin kalkış kinetik enerjisi olduğu ikinci deneyde v² = 2E/m. Aynı yükseklikte iniş ve hava direncinin olmadığı varsayımıyla yatay menzil v² sin(2θ)/g olur. 45° için sonuç yaklaşık 36,70 cm, tepe yüksekliği ise 9,17 cm. Enerjiyi iki kez harcamıyoruz. Bunlar birbirinden bağımsız iki senaryo.

[OpenStax, güç ve enerji](https://openstax.org/books/college-physics-2e/pages/7-7-power) · [OpenStax, eğik atış denklemleri](https://openstax.org/books/physics/pages/5-key-equations)

### Güç sınırlı salım

İkinci deneyde sabit mekanik güç tavanı P ve salım süresi t ile kalkışa aktarılabilecek enerjinin üst sınırını `min(E_kullanılabilir, P × t)` olarak alıyoruz. t saniye cinsinden. Verim depolanan enerjiye bir kere uygulanır. İki deneme birbirinden bağımsızdır. Animasyonda başlangıç, salımın bittiği kalkış anıdır. Her iki yörünge aynı zaman ve uzunluk ölçeğini kullanır.

| Güç tavanı | Salım | Aktarılan enerji | İdeal uçuş | İdeal menzil |
| --- | ---: | ---: | ---: | ---: |
| 10 W | 100 ms | 1 J | 203,9 ms | 20,39 cm |
| 10 W | 400 ms | 1,8 J | 273,5 ms | 36,70 cm |
| 18 W | 100 ms | 1,8 J | 273,5 ms | 36,70 cm |
| 18 W | 400 ms | 1,8 J | 273,5 ms | 36,70 cm |

Başlangıç kütlesi 1 kg, açı 45°, kullanılabilir enerji 1,8 J. Nitro grafiği ideal uçuşu gösterir. Gövde dönüşü, itme sırasında yer değiştirme, hava direnci ve iniş darbesi bu grafiğe girmez. Salım enerjisinin ne kadarının yükselmeye gittiğini görmek için **Bacak itişini dene** düğmesini kullan.

## Oyundaki hareketin incelenmesi

Horizon Zero Dawn [Decima](https://www.guerrilla-games.com/read/decima-engine-advances-in-lighting-and-aa) kullanıyor. [Guerrilla’nın hareket sunumu](https://www.guerrilla-games.com/read/beyond-killzone-creating-new-ai-systems-for-horizon-zero-dawn), [yapay zekâ anlatımı](https://www.guerrilla-games.com/read/the-ai-of-horizon-zero-dawn) ve [GDC animasyon oturumu](https://www.youtube.com/watch?v=50mIKB-NACU) davranış seçimi ile fiziksel hareketin farklı düzeylerini incelemek için başlangıç kaynaklarıdır. [Fireclaw tasarımında](https://blog.playstation.com/?p=205432) kutup ayısı görüntülerinden hareket referansı alınmış.

ThemyArc yalnızca kullanıcının yerel videosunda elle işaretlediği zamanlamayı profil olarak kullanır. Referans kayıtta sabit kare hızı ve kesintisiz yan görünüş seç. İlk temas, yerden ayrılma ve sonraki temas karelerini işaretle. Aynı ayağın en az üç çevrimini ayrı ayrı ölçüp süre ve basış oranlarının ne kadar değiştiğini karşılaştır. Otomatik eklem takibi, oyunun kaynak kodu ve oyun varlıkları yoktur.

## İlk üretim kararı

[ODRI tek bacak](https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/leg_2dof_v1/README.md) tezgâh ve modüler yapı için örnektir. Ekibin v1 gövdesi artık eski sürüm olarak işaretli. Buradaki parçalar bağımsız maket çizimleridir. [Pupper montajındaki](https://pupper.readthedocs.io/en/latest/guide/assembly.html) eksenel yatak, omuzlu cıvata ve kilitli somun yataklamayı düşünmek için yararlı. Motor torku ve hızını seçmeden önce [üretici eğrilerini](https://emanual.robotis.com/docs/en/reference/dxl-selection-guide/) incele. Baskı yönü, delik ayarı ve malzeme etkisi için [Prusa](https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135) ve [ODRI baskı notları](https://github.com/open-dynamic-robot-initiative/open_robot_actuator_hardware/blob/master/mechanics/actuator_module_v1/details/details_3d_printed_parts.md) kullanılabilir.
