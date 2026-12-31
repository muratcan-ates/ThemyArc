# ARC-4 • Bir bacak kaybından sonra ağırlık aktarımı

Bu deney v0.7’deki anlık eklem takibini korur. Aynı robotun hız ve ivme kısıtlarıyla davranışını görmek için [servo ve enerji deneyini](Servo.md) aç.

**Deneyin sorusu** — Dört bacaklı bir robot tek ayağının desteğini kaybettiğinde, kalan üç ayakla yük taşıyıp ileriye adım atabilir mi?

[ThemyArc.html](../ThemyArc.html) dosyasını tarayıcıda açıp **ARC-4 ile üç ayaklı yürüyüş → Oynat** yolunu izle. Başlangıç profiliyle sol ön ayak ilk saniyede devre dışı kalır. **Geçiş sonu** ile 3. saniyeye, **İlk adım** ile hemen ardından başlayan kısa salınımın ortasına git. Hareketi yavaş izlemek için hızı **0,1×** yap.

## Ekranı nasıl okumalı?

- **Sarı artı ve iz** gövde merkezinin hesaplanan konumunu ve izlediği yolu gösterir. Bacaklar kütlesiz, gövde tek parça ve kütle dağılımı eşit kabul edilir. Bu nedenle ağırlık merkezi gövdenin merkezindedir.
- **Turkuaz ayaklar** o anda düşey yük taşır. Arızalı bacağın bağlantısı kırmızı çarpıyla işaretlenir. Arızadan sonra bu bacağın kuvveti ve torku sıfırdır. Kilitlenmiş eklem ve yerde sürüklenen uzuv modellenmez.
- **Kenar payı** üç yüklü ayağın yatay izdüşümlerinden elde edilir. Merkez içerideyken pay pozitif, dışarıdayken negatiftir. İki ayak taşıyorsa bir çizgi kalır ve pay gösterilmez. Anlık geometrik pay tek başına hareketli bir gövdenin devrilip devrilmeyeceğini belirlemez.
- **İleri / geri ve sağ / sol hedefleri** ayakların gövdeye göre ortak yatay kaymasının ters işaretlisidir. Gerçek gövde konumunu kuvvetler, dönme, kayma ve atalet belirler. Hedef ile gerçekleşen yer değişimi farklı olabilir.

## Geçiş ve adımlar

1. [Başlangıç profili](../examples/arc-4.json) iki çapraz grupla yürür. Arıza anına kadar orijinal hareket, hız ve temas denklemleri kullanılır.
2. Arıza anındaki gövde açısı ve kayıp köşeye doğru hız ilk tepkiyi belirler. Köşeye yaklaşma hızı 0,08–0,10 m/s arasında arttıkça tepki hızlanır. Varsayılan çevrimde ilk yatay kaydırma 20–350 ms sürer. Gövdeyi alçaltmak için ayaklar 10 mm yukarı çekilir. Başlangıçta zemine basan her ayak için en fazla 25 ms boyunca düşey hız ayarı yapılır. Bu ek düzeltme 130 ms içinde bırakılır.
3. Yarım çevrim içinde üç ayak yeni sıraya geçer. İlk adımı kayıp ayağın çaprazındaki ayak, ikincisini aynı sıradaki, üçüncüsünü aynı taraftaki ayak atar. Sol ön kayıpta sıra **sağ arka → sağ ön → sol arka** olur.
4. Yatay ayak hedeflerine kayıp köşe yönünde 35 mm boyuna ve 32 mm enine ortak kayma eklenir. Buna çevrim boyunca değişen, fazları 120° aralıklı kosinüslerin farkı eklenir. Ayaklar basarken gövde ters yönde, sağlam desteklere doğru hareket eder. Gövde konumu doğrudan atanmaz. Her ayağın [arazi uyumu ve gövde dengelemesi](Engebe.md) çalışmaya devam eder.
5. Adım boyu en fazla 40 mm, kaldırma en fazla 9 mm, tek ayağın salınım süresi 65 ms veya çevrimin sekizde birinden kısa olanıdır. Yatay adımın hızlı kısmı salınımın %24–76 aralığındadır. Bir sonraki ayak çevrim süresinin üçte biri kadar sonra kalkar.

**Kaydırma etkisini karşılaştır** ortak yatay kaydırmayı ve çevrimsel hareketini açıp kapatır. Adım sırası, çökme, salınım ve temas denklemleri iki koşuda da aynıdır. **İki yürüyüşü karşılaştır** ise yeniden planlamanın tamamını açıp kapatır. [v0.6 karşılaştırması](Ariza.md) ayrı tutulur.

## Ne zaman yürüdü sayıyoruz?

Önce ayağın yük taşıdığını, sonra kendi salınımı sırasında yükünün sıfırlandığını ve yerel zeminden en az 1 mm ayrıldığını, son olarak da sonraki salınım başlamadan yeniden yük aldığını kayıtlardan denetliyoruz. Yalnızca motor komutu vermek yeterli olmaz. Üç çevrimin **her birinde** üç sağlam ayak da bu koşulu sağlamalı ve gövdenin ileri yöndeki net yer değişimi pozitif olmalı. Geçiş sırasında alınan yol bu hesaba girmez.

[32 koşuluk karşılaştırmada](../examples/tripod-4.csv) her zeminde dört bacaktan biri sırayla devre dışı kalır. Arıza 1. saniyede olur. Geçiş 3. saniyede biter. Üç yürüyüş çevrimi 15. saniyede tamamlanır. Düz zemin dışında genlik 12 mm’dir. Gövde 1 kg, sürtünme katsayısı 0,65 ve eklem başına tork sınırı 1,2 N·m’dir.

| Yüzey | Dokuz adım, kaydırma açık | Dokuz adım, kapalı | Açıkken geçiş sonrası net ilerleme | Açıkken geçiş sonrası en büyük eğilme |
| --- | ---: | ---: | ---: | ---: |
| Dalgalı zemin | 4/4 | 0/4 | 99,04–124,38 mm | 1,291° |
| Düz zemin | 4/4 | 0/4 | 110,15–115,24 mm | 1,234° |
| Enine tümsek | 4/4 | 0/4 | 112,68–133,56 mm | 1,292° |
| Çapraz sırt | 4/4 | 0/4 | 94,72–117,45 mm | 1,310° |

Kaydırma kapalıyken 16 koşunun tümü arızadan 0,23–0,60 saniye sonra 45° sınırında durdu. Koşuların süresi farklı olduğu için iki grubun ilerleme yüzdesi hesaplanmadı. Açıkken geçiş dahil en büyük eğilme **14,09°** oldu. Geçiş sırasında bazı anlarda tek ayak yük taşıdı. Sonraki 12 saniyede her koşuda en az iki ayak yükte kaldı.

## Arıza anının etkisi

[Ayrı zamanlama deneyinde](../examples/tripod-timing.csv) dalgalı zeminde kaydırma açıktır. İlk çevrimin %0–80 aralığında, %5 aralıkla seçilen 17 arıza zamanı dört bacak için tekrarlanır. Birinci saniyedeki dört koşu önceki tabloda da yer alır.

**68 koşunun tamamında** üç çevrim boyunca dokuz adım doğrulandı. Geçişten sonra net ilerleme 88,76–135,84 mm, en büyük eğilme 1,314° oldu. Geçişi de hesaba katarsak en büyük eğilme 16,223°’ye çıktı. İlk tepkiyi gövde hızına göre ayarlarken sağ ön ayağın 1,6 ve 1,8 saniyede kaybedildiği iki koşudan yararlandık. Bu yüzden tarama, aynı model içinde bir regresyon testidir.

Altı koşuda geçişin bir bölümünde hiçbir ayak düşey yük taşımadı. Dördü, yayların henüz yüklenmediği 0. saniyede başlatılan arızalardı (45–51,28 ms). Diğerleri sağ arka ayak 1,6 saniyede kaybedildiğinde 0,54 ms ve sol arka ayak 3,2 saniyede kaybedildiğinde 10,55 ms sürdü. Geçiş tamamlandıktan sonra 68 koşunun her birinde en az iki ayak sürekli yük taşıdı.

## Sınırlar

Yön sabittir. Gövde üç eksende ötelenir, öne ve yana yatar. Yatay kaydırma yürüyüş fazına göre planlanır. Arazi geometrisi ve arıza anı gecikmesiz bilinir. Aktüatörlerin hız, ivme, güç ve gecikme sınırları uygulanmaz. Özellikle 20 ms’lik ilk tepkinin ve 65 ms’lik salınımın donanımda gerçekleştirilebilirliği açık bir sorudur.

Ana karşılaştırmada kaydırma açıkken 16 koşunun 14’ünde eklem torku sınıra ulaştı. Her koşuda en az bir ayak bir süre sürtünme sınırına geldi. Arızadan sonraki net yanal sapma yaklaşık 30 mm sola ile 40 mm sağa arasında değişti. Bu deney kısa mesafede ilerlemeyi sınar. Düz bir hattı izleme veya uzun süreli denge garantisi vermez. Yeni fizik deneyi web sürümündedir. Unity ve gerçek robot üzerinde doğrulanmadı.

## Yeniden üret

Depo kökünde Node.js 18 veya üzeriyle çalıştır.

~~~sh
node tests/tripod.test.js
node tests/tripod-dynamics.test.js
node tools/tripod_compare.js > karsilastirma.csv
node tools/tripod_compare.js --timing > zamanlama.csv
~~~

- `completed` planlanan süreye ulaşıldığını, `walked` dokuz adım ve her çevrimde ilerleme koşullarının sağlandığını gösterir.
- `post_*` arızadan itibaren geçişi de kapsar. `walk_*` yalnızca geçiş sonrasıdır. `*_unloaded_ms` hiçbir ayağın yük taşımadığı süreyi tüm integrasyon adımlarından toplar. `*_min_contacts` anlık en az temas sayısıdır.
- `cycle_1_mm` ilk çevrimdeki net ilerleme, `steps_1` doğrulanan adım sayısıdır. Sonraki iki çevrim aynı biçimde kaydedilir. Tamamlanmayan çevrimler boş kalır.
- [Tarayıcının kare bazlı CSV sütunları](Testler.md#arıza-sütunları) ile [yürüyüş planını](../web/tripod.js) ve [temas çözücüsünü](../web/rough.js) karşılaştırabilirsin.
