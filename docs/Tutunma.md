# ARC-4 • Kaygan zeminde üç ayakla yürüyüş

**Bir ayağın ileri salınımına ne zaman izin verilmeli?** Sağ arka bacağı arızalı ARC-4, enine tümsekte sağ ön ayağı hâlâ yük taşırken ileri götürüyordu. Önceki planda dokuz komuttan altısı gerçek adıma dönüştü. v0.11, salınımdan önce yükü diğer iki sağlam ayağa aktarmayı ve yerden ayrılmayı doğrular.

## İlk deney

[Çevrimdışı laboratuvarı](../ThemyArc.html) aç. Geometriyi değiştirdiysen **Sıfırla** düğmesini kullan. **ARC-4 kaygan zeminde yürüyüş** kısayolunu seç. Deney [ARC-4 profili](../examples/arc-4.json), 12 mm enine tümsek, 1 kg gövde, μ = 0,25, 20 ms algılama gecikmesi, 42 numaralı IMU tohumu ve üç çevrim kullanır.

| İzlenecek an | Panelde görülecek sonuç |
| --- | --- |
| 1,000 s | Sağ arka ayak (Sağ 2) yük taşımayı bırakır. |
| 1,020 s | Arıza bilgisi denetleyiciye gelir. Gövde yatayda sağlam ayaklara doğru kayar. |
| Yaklaşık 1,084 s | **İlk tahmine git** ilk sürtünme tahminini gösterir. Bu koşuda μ = 0,25 bulunur. |
| 3,020 s | Üç ayaklı yürüyüş başlar. İlerleme bu noktadan itibaren ölçülür. |
| 4,100 s | Gövdeye ileri yönde 0,24 N·s itki uygulanır. 140 ms sonra gövde toparlanma ölçütünü karşılar. |
| Üçüncü adım | **Tutunma ve yük aktarımı** panelinden Sağ 1’i seç. Dik yük 0 N, diğer iki ayağın payı %100 olmalıdır. |
| 15,020 s | Çevrim başına net hareket +58,84, +46,10 ve +32,36 mm olur. Toplam +137,30 mm ve dokuz adım doğrulanır. |

**v0.10 ile karşılaştır** düğmesi eski komutları aynı koşullarda çalıştırır. Sürtünme ölçümü iki koşuda da sürer. Yük denetimi kapalıyken ölçüm hareketi değiştirmez. **Adım planı ve toparlanma** panelindeki düğmeler kalkış başlangıcına, **Tutunma ve yük aktarımı** düğmeleri hızlı ileri salınımın izin veya ret anına gider.

## Denetleyici hangi verileri kullanıyor?

### 1. Sürtünmeyi ölçme

[Algılayıcı](../web/friction.js) her ayağın temas kuvvetini yüzeye dik ve teğet bileşenlerine ayırır. Tork sınırı uygulandıktan sonraki kuvvet vektörü **F**, birim yüzey normali **n** ve dik yük **N** için gözlenen oran `‖F − Nn‖ / N` olur. Yük en az 0,5 N olduğunda geçerli oranların en büyüğü sürtünme katsayısı için bir alt sınır verir.

Yeterli kayma olmadığında tahmin alanı boş kalır. Aynı ayakta aşağıdaki koşullar kesintisiz 10 ms sağlanırsa bir ölçüm alınır.

- Dik yük en az 0,5 N ve teğetsel hız en az 30 mm/s olmalıdır.
- Eklem tork sınırına ulaşılmamış olmalıdır.
- Teğetsel kuvvet, modelin doğrusal bölgesinde beklenen kuvvetin %95’inden küçük olmalıdır. Bu modelde doğrusal kuvvet, m/s cinsinden teğetsel hız ile 80 N·s/m katsayısının çarpımıdır.

Her ayağın sayacı ayrıdır. Üst üste binmeyen pencerelerden elde edilen oranların ortalaması ekranda gösterilir. İlk geçerli tahmin hareket planını belirler. Algılayıcı, simülatöre girilen μ değerini veya simülatörün kayma bayrağını okumaz. [Önceki kayma sayacı](Toparlanma.md) ise yol ölçmek için 50 ms doğrulama ister ve geçişten sonra çalışır. Bu yüzden kayma sayacı sıfırken sürtünme tahmini elde edilebilir.

### 2. Hareketi hazırlama

[Yük aktarımı](../web/traction.js) ve [ayak yörüngesi](../web/tripod.js) birlikte çalışır. Her koşuda kullanıcının ve profilin daha düşük adım sınırları korunur. Yük denetimi açıkken hızlı salınıma daha az zaman kalabileceği için üst sınır 30 mm’dir. Otomatik seçim açıksa [arazi taraması](../web/online.js) güncel ayak izlerini her kalkışta yeniden değerlendirir.

Arka ayak kaybında gövdenin ileri aktarımı geçişin %10’unda başlar ve %85’inde biter. Ön ayak kaybında gövdenin arka tarafa hızla aktarılması korunur. Bu iki durumu aynı zamanlamaya zorlamak ilk denemelerde sol ön destek kaybında devrilmeye yol açtı.

Ağırlık kaydırma açıksa ve ilk geçerli sürtünme tahmini 0,50’nin altındaysa ek düzenlemeler uygulanır.

- Arızanın karşı yanındaki iki ayak gövde orta çizgisine doğru 25 mm yaklaşır. Değişim tahminden önce başlamaz. Tamamlanması bir çevrimin %35’i kadar sürer.
- İkinci kalkışta iki destek aynı sırada kalır. Ön bacak arızasında gövde bu sıraya doğru 17 mm daha kaydırılır. Arka bacak arızasında ek kaydırma 7–17 mm arasında seçilir. Başlangıçtaki nominal ayak izlerinin kotları kullanılır. Temel 12 mm’ye, iki desteğin daha alçak olanının sıfırın üstündeki yüksekliği eklenir. Kalkacak ayak sıfırın altındaysa bu derinlik çıkarılır. Sonuç belirtilen aralıkta tutulur.
- Üç kaldırma hareketinde tepe yüksekliğine sırasıyla salınımın %50, %40 ve %42’sinde ulaşılır. Ön bacak arızasında son kaldırma %50’de tepeye ulaşır. Yükseklik sınırı 8 mm’dir.

### 3. İleri salınıma izin verme

Önceki basışın yavaş yatay hareketi ve gövdenin ağırlık aktarımı bekleme sırasında sürer. Hızlı ileri salınıma geçmek için şu üç koşulun aynı anda en az 1 ms korunması gerekir.

1. Kalkacak ayak yük taşımıyor.
2. Gerçekleşen servo pozuna göre ayağın düşey zemin açıklığı en az 0,2 mm.
3. Diğer iki sağlam ayak ayrı ayrı en az 0,5 N dik yük taşıyor.

Koşullar bozulursa bekleme sayacı sıfırlanır. Salınım süresinin %40’ında izin çıkmazsa hızlı ileri hareket atlanır ve yörünge bir sonraki basışa yumuşakça bağlanır. İzin çıkarsa ileri hareket salınım süresinin %88’inde tamamlanacak şekilde hesaplanır. İzin bir başlangıç kontrolüdür. Sonradan yeniden temas oluşursa hareket otomatik iptal edilmez.

**Adım sayımı** için izin verilen ayağın önceden yük taşımış olması, boşalması, salınım sırasında en az 1 mm yükselmesi ve sıradaki kalkıştan önce yeniden yük alması gerekir. Engellenmiş bir düşey hareket sayılmaz. Başarılı yürüyüş, süreyi tamamlayıp üç çevrimin her birinde üç adım atmayı ve pozitif X hareketi sağlamayı gerektirir. En az kaç ayağın yük taşıdığı ayrıca kaydedilir.

## Eşleştirilmiş deneyler

[Karşılaştırma betiği](../tools/traction_compare.js) her koşuyu aynı geometri, sürtünme, arıza, darbe, IMU tohumu ve motor sınırlarıyla iki kez çalıştırır. İki koşuda da arazi her adımda taranır, kapalı çevrim ve ek sönüm açıktır. v0.10 seçeneğinde temas bilgisi kaydedilir. v0.11 seçeneğinde yük aktarımı, kalkış izni, salınım zamanlaması ve adım üst sınırı birlikte değişir. Bu karşılaştırma tek tek değişikliklerin katkısını ayırmaz.

| Deney | Koşul | v0.10 başarılı yürüyüş | v0.11 başarılı yürüyüş | Ortalama net X hareketi, v0.10 → v0.11 |
| --- | --- | ---: | ---: | ---: |
| [Kaygan yüzey](../examples/traction-slick.csv) | μ = 0,25, dört zemin × dört arıza, ileri darbe | 0/16 | 16/16 | 78,11 → 93,28 mm |
| [Normal yüzey](../examples/traction-normal.csv) | μ = 0,65, dört zemin × dört arıza, ileri darbe | 16/16 | 16/16 | 68,42 → 64,67 mm |
| [Yön taraması](../examples/traction-directions.csv) | Enine tümsek, Sağ 2, μ = 0,25 ve 0,35, ±X ve ±Z | 0/8 | 8/8 | −13,69 → 115,69 mm |

Dört zemin düz yüzey, enine tümsek, dalgalı zemin ve çapraz sırttır. Engebeli yüzeylerin genliği 12 mm’dir. Tüm darbeler 4,10 s anında 0,24 N·s büyüklüğündedir. İlerleme arıza sonrası geçişin bittiği 3,02 s ile deneyin sona erdiği 15,02 s arasında ölçülür. 80 satırda 78 farklı koşu ayarı vardır. Sağ 2, μ = 0,25, tümsek ve ileri darbenin iki planı iki dizide de yer alır.

### Kazanımlar ve sınırlar

- **Kaygan yüzeyde** doğrulanan kayma yolu ortalama 33,29 mm’den 21,73 mm’ye indi. 16 eşleşmenin 10’unda daha fazla yol alındı. Önceki sürümde de gövde ilerleyebiliyordu, ancak bazı ayaklar yerden yeterince ayrılmıyordu. Yeni sürümde geçişten sonra her koşuda en az iki ayak yükte kaldı.
- **Motor takibi** kaygan yüzeyde zorlaştı. Koşu başına en büyük servo hatasının ortalaması 3,69°’den 8,73°’ye, en büyük gövde eğiminin ortalaması 1,73°’den 2,44°’ye çıktı. Tek bir koşudaki en yüksek servo hatası 14,73° oldu.
- **Normal yüzeyde** iki plan da 16 koşuda geçişten sonra en az iki ayağı yükte tuttu. Yük denetiminde ortalama ilerleme 3,75 mm azaldı. Ortalama en büyük servo hatası 3,99°’den 2,68°’ye indi.
- **Dört darbe yönünde** ortalama doğrulanmış kayma yolu 27,21 mm’den 11,59 mm’ye indi. Sağa doğru darbede (+Z) iki sürtünme değerinde de geçişten sonra kısa süreli tek ayak desteği gözlendi. Bu iki koşuda tamamen yüksüz kalınmadı.

Bunlar belirli benzetim koşullarının sonuçlarıdır. Sanal zemin, çözücünün temas kuvvetleri, yüzey normalleri ve eklem konumları biliniyor. Sürtünme her koşuda tüm ayaklar için sabit. Katsayı tahmininin simülatörle eşleşmesi, gerçek kuvvet sensörleriyle aynı doğruluğun elde edileceğini göstermez. [Sanal IMU](IMU.md) öteleme ivmesini içermez. Motor modeli, servo hata payı ve denge gerçek robotta sınanmadı.

## Yeniden üretme

Depo kökünde Node.js ile çalıştır.

~~~sh
node tests/friction.test.js
node tests/traction.test.js
node tools/traction_compare.js --directions > yonler.csv
node tools/traction_compare.js --slick > kaygan.csv
node tools/traction_compare.js --normal > normal.csv
~~~

Özet CSV’lerde `traction` denetim seçimini, `mu_estimate` tahmini, `mu_lower` alt sınırı ve `first_estimate_s` ilk tahmin zamanını verir. `released` hızlı salınım izni alan, `blocked` bekleme süresini aşan, `steps` fiziksel ölçütle doğrulanan adım sayısıdır. `completed` planlanan sürenin tamamlandığını, `walked` tüm çevrimlerde üçer adımla ilerleme sağlandığını gösterir. `walk_min_contacts` geçiş sonrası en az yüklü ayak sayısıdır. `walk_unloaded_ms` hiçbir ayağın yük taşımadığı toplam süredir.

Arayüzde **CSV indir** ile alınan kare bazlı kayıtta `transfer_stage`, `transfer_leg`, `transfer_load_n`, `transfer_clearance_m` ve `other_load_share` bulunur. Beklenen bir tahmin veya henüz seçilmemiş bir ayağa ait ölçüm boş bırakılır. Sıfır değeri geçerli bir ölçümdür.
