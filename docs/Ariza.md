# Tek bacak kaybından sonra yürüyüş • v0.6 karşılaştırması

Bu sayfa v0.6’daki adım sıralarını ve ARC-8 deneyini açıklar. v0.7 arayüzünde dört bacak seçince [ağırlık kaydırmalı ARC-4 yürüyüşü](UcAyak.md) açılır. Önceki ARC-4 deneyleri aşağıdaki komutla yeniden üretilebilir.

**ARC-8**, denenen dört zeminde bir bacağı devre dışı kaldığında altı saniye boyunca ilerleyebildi. Yeni adım sırası gövdenin yataydan sapmasını azalttı. Aynı sürede kat edilen mesafe de azaldı. **ARC-4** aynı arıza zamanında üç sağlam bacakla dengeyi koruyamadı.

## Deneyi aç

1. [ThemyArc.html](../ThemyArc.html) dosyasını indirip tarayıcıda aç. **3B model → Bacak arızasını dene** ile başla. **Fizik → Arıza** da aynı deneyi açar.
2. **Arıza anı** ile ilk çevrimin %25’ine git. Sol 1 bağlantısındaki kırmızı çarpı kaybı gösterir. Zaman çubuğunda bir kare geri git. Aynı ayağın yükünün kayıptan hemen önceki değerini görürsün.
3. **Geçiş sonu** ile üçüncü saniyeye git. **Ayakların yük durumu** şeridinde yeşil bölümler yük taşıyan ayakları, taralı bölüm kaybı gösterir. Şeritte konum seçebilir, ok tuşlarıyla kareler arasında gezinebilirsin.
4. **İki yürüyüşü karşılaştır** düğmesi yalnız yeniden planlamayı değiştirir. Turuncu kesikli çizgi önceki koşudur. Yeni grafikte kırmızı dikey işaret arızayı, varsa turuncu dikey işaret geçişin sonunu gösterir. **En büyük eğilme** arıza sonrası tepeye gider.
5. **3B modeli değiştir → ARC-4 ile üç ayaklı yürüyüş** ile yeni plana geç. **Kaydırma etkisini karşılaştır** düğmesi yalnız yatay kaydırmayı değiştirir. Koşulardan biri erken durduğunda son kare ve durma nedeni saklanır, ölçüm farkları gösterilmez.

## Deney düzeni

[ARC-8](../examples/arc-8.json) ve [ARC-4](../examples/arc-4.json) başlangıç profillerinde adım 60 mm, ayak kaldırma 30 mm, kalça yüksekliği 160 mm ve çevrim süresi 4 saniyedir. İki grup %60 basış oranıyla başlar. Gövde 1 kg, eklem tork sınırı 1,2 N·m, sürtünme katsayısı 0,65’tir. [Engebe modelindeki](Engebe.md) ayak uyumu ve gövde dengelemesi iki yürüyüşte de açıktır.

Her koşuda tek bacak 1. saniyede devre dışı kalır. Her bacağı her zeminde iki kez denedik. İlkinde kalan bacaklar önceki zamanlamalarını korudu. İkincisinde yeni plana geçtiler. 4 zemin × (8 + 4) bacak seçimi × 2 yürüyüş toplam 96 koşu verdi. Düz zemin dışında genlik 12 mm’dir.

İlerleme, arıza anından son kareye kadar ileri eksendeki net yer değişimidir. En büyük eğilme, aynı aralıkta gövdenin yataydan toplam sapmasının en yüksek değeridir. Geçiş sırasındaki yükler ve sapmalar bu aralığa dahildir.

## ARC-8 sonuçları

Her satır, aynı zemindeki sekiz farklı bacak kaybının ortalamasını gösterir. Eğilme sütunları için önce her koşunun tepesini bulduk, sonra bu sekiz değerin aritmetik ortalamasını aldık.

| Zemin | Eski sıra, eğilme | Yeni sıra, eğilme | Eski sıra, ilerleme | Yeni sıra, ilerleme |
| --- | ---: | ---: | ---: | ---: |
| Dalgalı | 13,36° | 1,41° | 137,49 mm | 92,34 mm |
| Düz | 12,00° | 1,49° | 142,44 mm | 88,85 mm |
| Enine tümsek | 11,99° | 1,49° | 144,12 mm | 89,16 mm |
| Çapraz sırt | 11,85° | 1,46° | 142,33 mm | 88,85 mm |
| **Tüm zeminler** | **12,30°** | **1,46°** | **141,59 mm** | **89,80 mm** |

İki yürüyüş de 32’şer koşuyu tamamladı. Yeni sırayla eğilme 32 karşılaştırmanın tamamında, mutlak yanal sapma 23’ünde, tork tepesi 27’sinde, sürtünme sınırında geçen süre 18’inde azaldı. En az bir ayağın sürtünme sınırında olduğu zaman bir kez sayıldı.

Örneğin dalgalı zeminde Sol 1 kaybında en büyük eğilme 14,82°’den 2,54°’ye indi. İlerleme 138,98 mm’den 93,16 mm’ye düştü. Tork tepesi 0,624 N·m’den 0,771 N·m’ye, sürtünme sınırında geçen süre 1,85 saniyeden 2,36 saniyeye çıktı.

## ARC-4 neden ayrı değerlendiriliyor?

Arızasız ARC-4, **Engebe** deneyinde dört zeminde de ilk çevrimi tamamladı. Tek bacak kaybında eski sırayla 16, yeni sırayla 16 koşunun tümü 45° durma sınırına ulaştı. Yeni planla arızadan sonra 0,21–0,65 saniye veri elde edildi. İki saniyelik geçiş hiçbirinde tamamlanmadı. Bu kısa aralığın yer değişimini altı saniyelik sonuçlarla karşılaştırmak yanıltıcı olur.

## Plan ve sınırlar

- Arıza zamanı ilk çevrimin %0–80 aralığından seçilir. [Çözücü](../web/rough.js) olay zamanında adımı böler. Konum ve hız korunur. Kaybolan ayağın zemin kuvveti ve eklem momenti o andan itibaren sıfırdır. Diğer ayaklara temas koşullarına göre yük biner.
- [Planlayıcı](../web/recovery.js) sağlam ayakları o andaki adım evresine göre sıralar. Eşitlikte son seçilen ayağa daha uzak olanı tercih eder. Önce havadaki ayaklar iner. Yitirilen desteğe yakın ayaklar için daha erken iniş hedeflenir. Kalan konum geçişleri yarım çevrime yayılır.
- Geçişten sonra ayaklar sırayla kalkar. ARC-8’de yedi ayağın hedef basış oranı %88, ARC-4’te üç ayağınki %91’dir. Hedef basış süresince gerçek temas kesilebilir. Şerit hesaplanan yükü gösterir. Bir veya iki bacakla yeniden planlama kapalıdır.
- Hata anında algılanır. Sürüklenen veya kilitlenen bir bacak, sensör gecikmesi, gövdenin yön değiştirmesi ve motor hız sınırı modellenmez. Arıza yalnız tarayıcı deneyinde geçerlidir. Unity profiline aktarılmaz. Sonuçlar donanımda doğrulanmadı.

## Yeniden üret

Depo kökünde Node.js 18 veya üzeriyle çalıştır. [Kayıtlı sonuçlar](../examples/fault-matrix.csv) ve [üretim betiği](../tools/fault_compare.js) aynı sırayı kullanır.

~~~sh
node tools/fault_compare.js > ariza.csv
~~~

Her satır bir koşudur. `failed_leg` 1’den başlar ve soldan sağa, önden arkaya ilerler. `reached_fault` arıza anına ulaşmayı, `completed` tüm süreyi erken duruş olmadan tamamlamayı belirtir. `observed_after_s` arızadan sonraki gözlem süresidir. Arızaya ulaşılmamışsa bu aralığın değerleri boş kalır. `stop_reason` erken duruş nedenidir. Tarayıcıdaki **Fizik CSV’si** ise seçilen tek koşunun [karelerini ve bacak yüklerini](Testler.md) verir.
