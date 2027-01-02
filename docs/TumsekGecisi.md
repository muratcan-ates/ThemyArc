# v0.23 • Ölçülen tümsek geçişi

**Amaç:** 90 gerçek adım, sıfır destek kaybı ve pozitif net mesafe tek başına bir engelin tamamen aşıldığını kanıtlamaz. v0.22'de bütün bu ölçütler sağlandığı halde sağlam arka ayak yüksek tümseğin ön yüzünde kalıyordu. v0.23, duraklamada ön ve arka ayak geometrisini farklı yönlerde uyarlar, ek ağırlık aktarımı yapar ve gerçek yüklü ayak konumlarından tepe/çıkış geçişini ölçer. Bu bir simülasyon çalışmasıdır; gerçek robot deneyi değildir.

## 1. Sınırlı ayak hedefi ve ağırlık aktarımı

`traversePlan:true` seçeneği `mobilityPlan:true` ve onun üst planlarıyla (stabilite, arazi, yeniden planlama) birlikte etkinleştirilebilir. Seçenek açıkça `false` ise üst plan açıkken yeni geçiş denetimi yapılır ama eski v0.22 fizik ve denetleyici komutları değiştirilmez. Seçenek verilmezse önceki API çıktı yapısı korunur.

Yeni komutlar yalnız açık, engelsiz, en az 23 mm **enine tümsek** (`ridge`) ve arka bacak arızası koşulunda, yerel tarama açıkken etkinleşebilir. Bu kapsam dışında aynı v0.22 yürüyüşü kullanılır.

- Sağlam arka ayağın plan kararı sırasında ölçülen gerçek dünya gövde X konumu, bir önceki aynı yürüyüş fazındaki değerle kıyaslanır. İleri hareket farkı −2 mm ile 6 mm arasında (üst sınır hariç) ve ayağın altındaki X eğimi 0,12'nin üstündeyse duraklama uyarlaması başlar. Ön ayakların hedefleri negatif X yönünde, sağlam arka ayağın hedefi pozitif X yönünde aranır.
- Ön ayak için alt sınır −30 mm, üst sınır +18 mm; sağlam arka ayak için −30/+30 mm. Her basış kararı en çok 6 mm ofset değişimine izin verir. Eğim maliyetine önde geriye, arkada ileriye ağırlık veren bir hedef eklenir. Adaylar önceki erişim, engel payı, pozitif salınım ve fiziksel kalkış izniyle sınırlıdır.
- Geçerli arka ayak faz ölçümü yoksa, eğim 0,06'nın altına inerse, ölçülen ilerleme 14 mm'yi aşarsa veya geri kayma 4 mm'yi aşarsa geçiş uyarlaması kaldırılır. Normal hedef sınırına karar başına en fazla 6 mm ile dönülür; eski v0.22 negatif arka ofset kuralı kendi koşullarında geçerlidir.
- Öngörücü denetleyici 200 Hz ölçümünde ardışık çevrimlerin aynı fazına yakın gerçek gövde X farkını izler. Duraklama ölçüldükten sonra sağlam arka ayak geometrik tepenin önündeyken +6 mm ek ağırlık aktarımı ister. Kritik sönümlü ikinci dereceden yumuşatma (4 s⁻¹) ile komut ve hızı süreklidir; ayak tepeye ulaştığında hedef sıfırlanır. Öngörücü ayağın ölçülen dünya X konumuna bakar; bu kontrol tetikleyicisi, aşağıdaki gerçek yük taşıma kanıtından ayrıdır.
- Ek ortak komut mevcut X/Z öngörülü ağırlık aktarımına eklenir, fizik gövde konumu veya kuvveti doğrudan değiştirilmez. Tork sınırları, servo takip, motor enerjisi, temas çözücüsü ve arazi geometrisinin kendisi aynı kalır.

`route.plans` altındaki `traverseEligible`, `traverseActive`, `traverseState`, `traverseAdjusted`, `traverseLowerMM` ve `traverseUpperMM` her kararın izin ve ofset sınırlarını gösterir. `route.traverse` özetinde etkin kararlar, normal ±18 mm sınırını aşan kararlar, geri dönüş kararları, azami ön geri çekme ve arka ileri uzatma ayrı tutulur. Öngörü özetindeki `maxTraverseShiftMM`, `maxTraverseRateMMs` ve `traverseActiveSec` ise ek ortak komutu ölçer.

## 2. Tepe ve çıkışın fiziksel kanıtı

Simülasyondaki tümsek dünya X konumuyla tanımlanan bir Gauss profili: `h(x)=A exp(-((x−0.12)/0.075)^2)`, metre cinsinden. Tepe **120 mm**. Çıkış sınırı, inişte yüksekliğin başlangıç genliğinin %5'ine düştüğü nokta:

`x_exit = 120 + 75 sqrt(−ln(0.05)) = 249.811379 mm`.

Gauss profili sonlu mesafede tam sıfır olmaz; %5 geometrik eşik, gerçek parkur tanımından değil bu model için açıkça seçilmiş bir ölçüm kuralından gelir. 25 mm tümsekte bu yükseklik 1,25 mm, 30 mm tümsekte 1,5 mm'dir.

Denetim arızadan sonraki üç ayaklı yürüyüşün başından itibaren **fizik alt adımlarında** yapılır. Ayağın hedefi, salınımda havadaki konumu veya seyreltilmiş görüntü karesi kanıt olarak kullanılmaz. Yalnız pozitif gerçek normal yük taşıyan ayak için dünya X = gövde X + ayağın gerçekleşen X uzaklığı kaydedilir. Son yüklü ve azami yüklü X ayrı ölçümlerdir. Arızalı ayağın teması kanıt sayılmaz.

1. `approach`: gövde veya sağlam ayaklardan biri henüz tepeyi geçmemiştir.
2. `crest`: gövde ve bütün sağlam ayakların son yüklü X konumu tepeyi aşmıştır.
3. `holding`: gövde ve tüm sağlam ayakların son yüklü X konumları iniş sınırının ötesinde, en az iki gerçek temas vardır. Bu koşul süreklilik ve yeni yüklenme kanıtı biriktirir.
4. `traversed`: koşul en az bir tam yürüyüş çevrimi (standart ARC-4 profili için 4 saniye) korunmuş ve o aralıkta **her sağlam ayak gerçekten yük taşımıştır**. Geri çekilme, desteğin ikinin altına düşmesi veya eksik/geçersiz alt adım ölçümü geçerli çıkış kanıtını sıfırlar.

Tam güvenli simülasyon geçişi (`traverseAudit.safeFullTraversal`) ancak bu durum yürüyüş sonuna kadar geçerliyse, planlanan fiziksel adımların tamamı doğrulandıysa ve bütün yürüyüş boyunca en az iki yüklü ayakla sıfır destek kaybı kaydedildiyse 1 olur. Herhangi bir erken duruş tam başarı değildir. Başlangıç konumu/ölçümü geçersizse veya tümsek geometrisi yoksa `unavailable`/`inapplicable` durumları ayrı tutulur. Bu ölçüt gövde merkezini ve üç ayağı kapsar; gövdenin tüm hacminin bir engeli aşmasını kanıtlamaz.

[Tarihsel v0.22 sonuçları](Ilerleme.md) ile karşılaştırmada `status=complete` adım, destek ve net hareket başarısı; `traverse_safe_full` ise tam geometrik geçişin ayrı sonucudur.

## 3. Eşlenik 30 çevrim deneyleri

Aynı ARC-4 profili, aynı arıza, arazi, tohum (42), IMU gürültüsü, darbe ve sürtünme koşullarında yalnız `traversePlan` değiştirilir. Dört hedefin her iki modunda da 90/90 doğrulanmış gerçek adım, en az iki temas, 0 ms destek kaybı ve 0 ms sıfır temas ölçülmüştür.

| Arıza, tümsek | v0.22 net X (mm) | v0.23 net X (mm) | Kazanç | Batarya çekişi (J, eski → yeni) |
|---|---:|---:|---:|---:|
| Sağ arka, 25 mm | 178,408 | 433,355 | %142,90 | 227,227 → 216,438 |
| Sağ arka, 30 mm | 174,820 | 511,237 | %192,44 | 228,959 → 214,946 |
| Sol arka, 25 mm | 172,596 | 351,786 | %103,82 | 227,638 → 219,265 |
| Sol arka, 30 mm | 168,718 | 389,390 | %130,79 | 229,160 → 219,874 |

| Arıza, tümsek | Gerçek arka ayak son yüklü X (mm, eski → yeni) | Tepe eğimi (°, eski → yeni) | En küçük doğrulanmış tepe açıklığı (mm, eski → yeni) |
|---|---:|---:|---:|
| Sağ arka, 25 mm | 39,423 → 322,601 | 2,628 → 6,185 | 1,756 → 1,098 |
| Sağ arka, 30 mm | 32,749 → 397,395 | 2,707 → 5,443 | 1,296 → 1,097 |
| Sol arka, 25 mm | 39,471 → 247,367 | 2,434 → 6,359 | 1,158 → 1,133 |
| Sol arka, 30 mm | 32,778 → 281,677 | 2,409 → 5,692 | 1,745 → 1,092 |

| Arıza, tümsek | Tepe kanıtı (s) | Tam çıkış kanıtı (s) | Son kesintisiz çıkış süresi (s) | Son durum |
|---|---:|---:|---:|---|
| Sağ arka, 25 mm | 84,416 | 112,418 | 14,602 | Tam geçiş |
| Sağ arka, 30 mm | 72,416 | 100,404 | 26,616 | Tam geçiş |
| Sol arka, 25 mm | 96,416 | — | 0,000 | Tepe geçildi; 2,444 mm eksik |
| Sol arka, 30 mm | 92,416 | 120,404 | 6,616 | Tam geçiş |

Zamanlar deney başlangıcından itibarendir; 30 çevrimlik yürüyüş 120 s, arıza ve geçiş dahil toplam deney 123,020 s sürer. Geçiş planı kapalıyken dört koşunun da son durumu `approach`, güvenli tam geçiş değeri 0. Açıkken bütün tepe kanıtları vardır; **dört koşudan üçü tam çıkışı doğrular**. Sol arka arızalı 25 mm tümsekte son yüklü arka ayak 247,367 mm, çıkışa 2,444 mm eksik; tamamlanmamış geçiştir. Gövde daha önde olsa da bu sonuç değişmez.

Tüm hedeflerde azami ön geri çekme 30 mm, arka ileri uzatma 30 mm, ek ortak ağırlık kaydırma 6 mm ve ölçülen azami ek kaydırma hızı 8,829 mm/s. Yeni denetleyici toplam batarya çekişini azaltıyor, ancak tepe eğimini artırıyor; açıklık payı 1 mm doğrulama sınırına yaklaşıyor. Yalnız 90 adım/0 ms hedefi değil, bütün koşullarda gerçek yük taşıyan arka ayağın tepeyi aşması ve üç koşulda tam çıkış elde edilmiştir; bu değişiklik denge payını artırmış sayılmaz.

## 4. Denenip alınmayan seçenekler ve kapsam dışı koşullar

Yalnız ön/arka hedefleri ±30 mm genişleten deneysel plan, iki sağ arka arıza koşulunda tepeyi geçebilse de iki sol arka arıza koşulunda gövde 45° devrilme sınırında erken durdu. Daha büyük ±42/48 mm ofsetli kısa deneyler de destek kaybı üretti. Bu adaylar tek başlarına üretime alınmadı. Son planda +6 mm ek öngörülü ağırlık aktarımı, 30 mm yerleşim sınırlarıyla birlikte kullanıldı.

Yeni komutlar ön bacak arızasında, yüksek dalgalı veya çapraz zeminde, engelli rotada, daha düşük tümsekte etkin değildir. v0.22'nin yüksek dalgalı zemin ve ön bacak arızasındaki iki başarısız uzun koşusu çözülmüş kabul edilmez. Çıkış kanıtı yalnız bu Gauss geometrisinde anlamlıdır; gerçek sensör, zemin sürtünmesi, aktüatör belirsizliği, donanım güvenliği ve tüm robot hacminin geçişi ayrıca araştırılmalıdır.

## 5. Tekrar üretim ve bağımsız tarayıcı deneyi

```sh
node tools/traverse_plan_compare.js exploratory ridge-25 both
node tools/traverse_plan_compare.js exploratory ridge-30 both
node tools/traverse_plan_compare.js fault all both
node tools/traverse_plan_compare.js terrain all on
node tools/traverse_plan_compare.js stress all on
node tools/traverse_plan_compare.js exploratory all on
node tools/traverse_plan_compare.js ripple all on
node tools/traverse_plan_compare.js front all both
node tests/traverse-audit.test.js
node tests/traverse-foothold.test.js
node tests/traverse-transfer.test.js
node tests/traverse-plan-matrix.test.js
python3 tests/traverse_plan_browser.py
```

[CSV sütunları ve doğrulama kuralları](Testler.md#tümsek-geçişi-sütunları-v023).

Dört hedefin güncel açık/kapalı çiftleri: [traverse-plan-primary.csv](../examples/traverse-plan-primary.csv). Chromium çevrimdışı deneyi aynı 30 mm sağ arka arıza koşulunda açık/kapalı çalıştırıldı; 511,237 mm/174,820 mm net X, 3/3 ile 2/3 çıkış ayağı, 90/90 fiziksel adım, 0 ms kayıp, olay atlama ve CSV bu iki ölçümle tutarlı. 320, 390, 820 ve 1320 px genişliklerde yatay taşma olmadı.

Komut çıktıları `<deney-dizini>/on/<case>.csv` ve `<deney-dizini>/off/<case>.csv` biçiminde kaydedilirse `python3 tools/collect_traverse_matrix.py <deney-dizini> --require-full` ile tüm güncel açık sonuçlar ve kaynak etiketli kapalı karşılıklar birleştirilebilir. Ana dört kapalı sonuç taze koşulardan, diğer 15 kapalı karşılık v0.22 arşivinden gelir; eski arşivdeki yeni geçiş kanıtı alanları bilinmediğinden boş bırakılır.

## 6. Uzun regresyon matrisi

Üretim koduyla 19 yeni açık koşu ve ana dört yeni kapalı koşu çalıştırıldı. 17 önceki başarılı senaryoda 1.530/1.530 fiziksel adım, en az iki yük taşıyan ayak, 0 ms destek kaybı, 0 ms tam temassızlık ve 0 destek kaybı olayı. 13 hedef dışı başarılı senaryonun eski fizik ve enerji metrikleri 6 ondalık basamakta v0.22 ile birebir eşleşti. İki ön ayak arızalı 25 mm dalgalı zemin sınır koşulu da değişmedi: birincisi 90 adım fakat 1.146,905 ms destek kaybı; ikincisi 75 fiziksel adım ve 54,464 ms destek kaybı. Bunlar başarılı sayılmadı.

- [Arazi](../examples/traverse-plan-terrain.csv), [stres](../examples/traverse-plan-stress.csv), [keşif](../examples/traverse-plan-exploratory.csv), [dalga](../examples/traverse-plan-ripple.csv), [sol arka arıza](../examples/traverse-plan-fault.csv), [ön arıza sınırları](../examples/traverse-plan-front.csv).
- `evidence_source` güncel koşularla tarihsel v0.22 karşılıklarını ayırır; yeni geçiş alanı boş olan eski arşiv satırından yeni geçiş kanıtı çıkarılmaz.
- Matris doğrulaması: `node tests/traverse-plan-matrix.test.js --full`.
