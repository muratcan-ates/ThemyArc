# ThemyArc 0.23.0 • Doğrulama notları

## Çalıştırılan kontroller

| Alan | Deney | Sonuç |
| --- | --- | --- |
| ARC-4 • Tümsek çıkışı | [Geometri/temas denetimi](../tests/traverse-audit.test.js), [Hedef sınırı](../tests/traverse-foothold.test.js), [Ağırlık aktarımı](../tests/traverse-transfer.test.js) | Gauss iniş sınırı, gerçek yüklü X, tam çevrim kalıcılığı, geri çekilme ve eksik ölçüm, ±30 mm/6 mm basış ve +6 mm ek aktarım, eski mod uyumu |
| ARC-4 • v0.23 eşlenik geçiş | [Tekrar üretim aracı](../tools/traverse_plan_compare.js), [Model ve sonuçlar](TumsekGecisi.md) | 25/30 mm tümsekte dört arka arıza çifti; hepsinde 90 gerçek adım, 0 ms destek kaybı, üç tam geçiş, bir çıkışa 2,444 mm kala bitiş |
| ARC-4 • v0.23 uzun regresyon | [Matris denetimi](../tests/traverse-plan-matrix.test.js) | 19 güncel açık koşu, 4 güncel kapalı; 17 başarılı koşuda 1.530 gerçek adım ve 0 ms kayıp, 13 hedef dışı başarı önceki ölçümlerle aynı, iki ön arıza sınırı aynı |
| ARC-4 • v0.23 tarayıcı | [Çevrimdışı Chromium testi](../tests/traverse_plan_browser.py) | 30 mm sağ arka arıza, açık/kapalı 90/90 ve 0 ms, 3/3 ile 2/3 çıkış farkı, olay zamanına atlama, ham CSV ve 320/390/820/1320 px |
| ARC-4 • Ölçülen ilerleme | [Fizik denetimi](../tests/progress-audit.test.js), [Yerleşim sınırı](../tests/mobility-foothold.test.js) | Gerçek dünya X/Z, histerezis, pil kesilmesi, kısmi çevrim, eski mod eşitliği, −30 mm/6 mm sınırları |
| ARC-4 • v0.22 karşılaştırması | [Uzun matris](../tests/mobility-plan-matrix.test.js), [Chromium](../tests/mobility_plan_browser.py), [Sonuçlar](Ilerleme.md) | 17 önceki başarılı koşu + 2 dürüst ön arıza sınırı, dört mesafe/enerji kıyası, duraklama olayına atlama ve CSV |
| ARC-4 • İniş/kalkış | [Yastıklama](../tests/stability-cushion.test.js), [Tümsek arızası](../tests/stability-ridge-fault.test.js), [Destek olayı](../tests/support-loss-audit.test.js) | Sınırlı geometri, gerçek kalkış/iniş, kapalı mod uyumu, kesinti zamanları, motor/enerji |
| ARC-4 • v0.21 matrisi ve arayüz | [17 uzun eşleşme](../tests/stability-plan-matrix.test.js), [Chromium](../tests/stability_plan_browser.py), [Sonuçlar](InisDengesi.md) | 1.530 gerçek adım, sıfır destek kaybı; 14 geçmiş + 3 yeniden üretilen kontrol; olay atlama, CSV, 4 genişlik |
| ARC-4 • Dengeli yerleşim | [Öngörülü aktarım](../tests/terrain-balance.test.js), [Bağımsız X/Z](../tests/terrain-foothold.test.js), [30 mm fizik](../tests/terrain-plan-integration.test.js) | Ölçülü aktarım, kalkış ve izin, ofset/hız sürekliliği, erişim, diğer ayağın bağımsızlığı, gerçek adımlar, enerji ve tork |
| ARC-4 • Yerleşim matrisi | [Kayıt doğrulaması](../tests/terrain-plan-matrix.test.js), [Deneyler](AraziYerlesimi.md) | Eşlenik nominal/stres/yüksek zemin koşulları, önceki sürümün eşleşmesi, destek, net hareket ve tepe eğimi |
| ARC-4 • Yerleşim paneli | [Çevrimdışı Chromium](../tests/terrain_plan_browser.py) | 30 mm deney, aynı zeminle v0.19 kıyası, X/Z hedefi, CSV, dar ekranlar ve yedek çizim |
| ARC-4 • Yeniden planlama | [Destek geometrisi](../tests/replan-support.test.js), [Salınım planı](../tests/replan.test.js), [Fizik entegrasyonu](../tests/replan-integration.test.js), [Erken durma](../tests/replan-stop.test.js) | Komut sınırları, nedensel plan, 25 mm tümsekte 90 gerçek adım, kapalıyken v0.18 kareleriyle tam eşitlik, yavaş servo ve pil tükenmesi |
| ARC-4 • Yeniden planlama matrisi | [Kayıt doğrulaması](../tests/replan-matrix.test.js), [Deneyler](YenidenPlanlama.md) | 24 eşlenik koşu, fiziksel adım sayımı, destek süresi, enerji, önceki sürüm eşitliği |
| ARC-4 • Yeniden planlama paneli | [Çevrimdışı Chromium](../tests/replan_browser.py) | 25 mm tümsek, fiziksel olaylar, CSV, aynı koşulda v0.18 karşılaştırması, dar ekranlar ve yedek çizim |
| ARC-4 • Ayak açıklığı | [Denetleyici birimleri](../tests/clearance.test.js), [Fizik entegrasyonu](../tests/clearance-integration.test.js) | Sınırlandırılmış ve nedensel erken kaldırma, gerçek temas kanıtı, 18 mm tümsekte 30 çevrim, yavaş servo başarısızlıkları, enerji ve tork |
| ARC-4 • Arazi açıklığı matrisi | [Kayıt doğrulaması](../tests/clearance-matrix.test.js), [Deneyler](AyakAcikligi.md) | v0.17 fizik yörüngesi ile aynı koşullar, nominal ve stres koşulları, keşif deneyleri |
| ARC-4 • Ayak açıklığı paneli | [Çevrimdışı Chromium](../tests/clearance_browser.py) | Gerçek 90 adım, eski 89 seyrek ölçümün ayrıştırılması, CSV, aynı koşulda karşılaştırma, ekran genişlikleri, Worker ve WebGL yedekleri |
| ARC-4 • Öngörülü denge | [Birim testleri](../tests/predictive.test.js), [90 adım](../tests/predictive-integration.test.js) | Nedensel yük tahmini, geometriye göre kazanç, süreklilik ve sınırlar, bağımsız temas ölçümü, kapalıyken eski fizik, gerçek 30 çevrim |
| ARC-4 • Öngörü matrisi | [Kayıt kontrolü](../tests/predictive-matrix.test.js), [Deneyler](DengeOngorusu.md) | Dört nominal arazi, dört stres koşulu, 16 bağımsız koşu; öngörü açık sekiz koşuda sıfır destek kaybı, yedisinde 90 adım |
| ARC-4 • Öngörü paneli | [Çevrimdışı Chromium](../tests/predictive_browser.py) | Gerçek 90 adım, çevrim kaydı, aynı koşulda karşılaştırma, CSV, farklı ekran genişlikleri, Worker ve WebGL yedekleri |
| ARC-4 • Gerilim ve ısıl tork | [Batarya modeli](../tests/voltage.test.js), [Temas ve tork](../tests/derating.test.js) | Gerilim-akım bağıntısı, iç kayıp, boş ve aşırı yüklenen batarya, her eklemde bağımsız tork, eski modelin korunması |
| ARC-4 • Menzil ve çevrimler | [Tahmin](../tests/range.test.js), [Adım evresi](../tests/phase.test.js), [Fizik bağlantısı](../tests/range-integration.test.js) | Yalnız geçmiş ölçümler, enerji profili, kısmi son çevrim, pil tükenmesi ve destek kaybında geçersiz kıyas |
| ARC-4 • Dayanım matrisi | [Kayıt kontrolü](../tests/endurance-matrix.test.js), [Tekrar komutları](Menzil.md) | 30 çevrimlik kesintisiz yürüyüş, çeşitli arazi ve şarj değerleri, ısı ve gerilim kontrolleri |
| ARC-4 • Tork ve menzil paneli | [Çevrimdışı Chromium](../tests/physics_browser.py), [90 adım](../tests/endurance_browser.py) | Hızlı deneyler, gerilim grafiği, menzil doğrulama, CSV, dokuz ekran genişliği ve klavye |
| ARC-4 • Diz frenlemesi | [Hedef ve gerçek açı](../tests/tracking.test.js) | Salınım ve basış ayrımı, ivme ve hız sınırları, iki engelde dokuz adım ve en az iki destek |
| ARC-4 • Batarya ve sıcaklık | [Enerji dengesi](../tests/power.test.js) | On iki eklem, frenleme kaybı, soğuma, 8.192 alt adım ve enerji bitiş anı |
| ARC-4 • Sürüş seçimi | [Eşikler](../tests/priority.test.js) ve [fizik bağlantısı](../tests/policy-integration.test.js) | Üç sabit seçim, iki sakin ölçüm, önceki hataya tepki, şarj eşiğinden önce aynı hareket |
| ARC-4 • Parkur karşılaştırması | [Kayıt kontrolü](../tests/power-matrix.test.js) ve [deney komutları](Surus.md) | 32 açık yol çifti, 10 engel çifti ve üç duruş |
| ARC-4 • Sürüş paneli | [Çevrimdışı Chromium](../tests/physics_browser.py) | Hata grafiği, adım seçimi, şarj ve sıcaklık, karşılaştırma, boş batarya ve CSV |
| ARC-4 • Basış planı | [Yanal hareket](../tests/foothold-path.test.js) ve [tarama](../tests/route-scan.test.js) | Yanal konum ve hız, kalkış izni, iki örnek arasındaki kesişme, erişim ve yol kapanması |
| ARC-4 • Engel ve enerji | [Adım seçimi](../tests/economy.test.js) ve [uçtan uca fizik](../tests/route.test.js) | Arıza ve zemin sınırları, açık yolda eski modelle eşlik, gerçekleşen iz ve sayaç farkı |
| ARC-4 • Karşılaştırma | [Kayıt kontrolü](../tests/route-matrix.test.js) ve [tekrar komutları](BasisPlani.md) | 32 açık yol çifti, 12 engel geçişi ve iki kapalı geçit çifti |
| ARC-4 • Parkur arayüzü | [Chromium](../tests/physics_browser.py) | Dokuz karar, iz haritası, açıklık, iki karşılaştırma, özel konum, CSV ve dar ekranlar |
| ARC-4 • Ayak yükü | [Bağımsız tahmin](../tests/foot-grip.test.js) ve [temas modeli](../tests/contact.test.js) | Her ayakta ayrı sürtünme sınırı, tek ayakta geçiş, geçersiz girdiler ve düşüşten önce aynı hareket |
| ARC-4 • Arazi ve motor | [Yörünge testi](../tests/terrain-motion.test.js) | Ön ve arka bacak arızası, farklı yükseklikler, izin anı, konum ve hız sürekliliği |
| ARC-4 • Kurtarma | [Algılama ve komut](../tests/rescue.test.js) | Yük kesintisi, ikinci desteğin kaybı, salınım, zaman aşımı, yeniden yüklenme ve hız türevleri |
| ARC-4 • Sürüm karşılaştırması | [Yedi kayıt dizisi](../tests/contact-matrix.test.js) | 50 eski koşul, 16 karma yüzey ve 25 eşleştirilmiş düşüş. [Deney sonuçları](AyakTemasi.md) |
| ARC-4 • Yüzey geçişi | [Dinamik ölçüm](../tests/dynamic-friction.test.js) | Çelişen ölçüm, kayma penceresi, iki yönlü değişim, doğrulanmamış değer ve sabit yüzey denetlendi |
| ARC-4 • Motor | [Servo frenleme](../tests/servo-anticipation.test.js) | Değişken zaman aralığı, hız, ivme, gerçek mafsal hatası ve ayak başına ayrı geçmiş |
| ARC-4 • Değişen zemin | [Birleşik deneyler](../tests/adaptive.test.js) | Girişten önce hareketlerin eşitliği, iki tarafın geometrisi, yürüyüşte destek, adım seçimi ve dalgalı zemin |
| ARC-4 • Sürüm karşılaştırması | [Kayıt denetimi](../tests/adaptive-matrix.test.js) | Dört dizide 50 eşleştirme, eski sürüm kayıtları, adımlar, gecikme ve iki temas süresi |
| ARC-4 • Tutunma | [Kuvvet oranı ve sürtünme](../tests/friction.test.js) | Eğimli normal, bilinmeyen katsayı, ayrı ayak süreleri, tork kısıtı ve 30 temas deneyi |
| ARC-4 • Yük aktarımı | [Kalkış izni](../tests/traction.test.js) | Kesintili yük, iki destek, zaman aşımı, konum ve hız sürekliliği, engellenen adımın sayılmaması, ön ve arka destek kaybı |
| ARC-4 • Ayak teması | [Eşleştirilmiş deneyler](Tutunma.md) | Dört yön, dört zemin ve dört arıza seçimi için 80 koşu kaydı. Aynı koşullar farklı dizilerde tekrarlanabilir |
| ARC-4 • Her kalkışta seçim | [144 salınım](../tests/online.test.js) | Üç sağlam ayağın izleri, karar sınırları, olaylara tepki, konum ve hız sürekliliği geçti |
| ARC-4 • Kayma | [Yük ve hız testleri](../tests/slip.test.js) | Çift hız eşiği, 50 ms doğrulama, yük kaybı, örtüşen süreler ve ayak başına yol geçti |
| ARC-4 • Darbe | [Fizik ve IMU](../tests/resilience.test.js) | Doğrusal ve açısal itki, sensör saatinden bağımsız olay, erken duruş, ek sönüm ve toparlanma denetlendi |
| ARC-4 • Deney kayıtları | [Dört deney dizisi](Toparlanma.md) | 48 karşılaştırma, 16 darbesiz koşu, 20 farklı yön ve zamanlama birleşimi, 24 yön ve sürtünme denemesi. Düşük sürtünmede yürüyüş ölçütü sağlanamadı |
| ARC-4 • Darbe ve kayma arayüzü | [Çevrimdışı Chromium](../tests/physics_browser.py) | Dokuz hedef, darbe ve toparlanmaya geçiş, iki karşılaştırma, kaygan zemin uyarısı, CSV ve yedek görünüm denetlendi |
| ARC-4 • IMU | [Sensör testleri](../tests/imu.test.js) | 200 Hz saat, iki eksende dönüş, 4.000 gürültülü ölçüm, filtre, tekrarlanabilirlik ve geçersiz veri sınandı |
| ARC-4 • Otomatik adım | [Geometri testleri](../tests/stride.test.js) | Eğim, yerel tepe, farklı kaldırma yükseklikleri, kısa adım ve kullanıcı sınırı denetlendi |
| ARC-4 • Geri besleme | [Birleşik testler](../tests/feedback.test.js) | 3.005 örnek, 23 ms gecikme, komut yönü, yük aktarımı ve erken durma denetlendi. Kontrol kapalıyken sensör tohumu fiziği değiştirmedi |
| ARC-4 • Yürüyüş | [48 karşılaştırma](../examples/feedback-4.csv) ve [16 uzun adım](../examples/feedback-long.csv) | Otomatik adım ve kapalı çevrimle her koşuda dokuz adım ve geçişten sonra sürekli en az iki yüklü ayak |
| ARC-4 • Gürültü | [İki senaryo, üç tohum ve üç çarpan](../examples/feedback-noise.csv) | 18 koşu tamamlandı. Gürültü sıfırken üç tohum da aynı sonucu verdi |
| ARC-4 • IMU arayüzü | Çevrimdışı Chromium, 320–1320 piksel | İki eksen, hata grafiği, geri besleme ve adım karşılaştırmaları, CSV’den yeniden hesaplanan açı hataları ve yedek görünüm denetlendi |
| Tarayıcı kinematiği | Altı model ve yürüyüş birleşiminde 10.001’er faz, 270.027 poz | Kol uzunlukları ve açıdan konuma dönüş geçti |
| Unity C# matematiği | 270.027 poz, .NET 8 ile Unity API taklitleri | 0,001 mm sayısal tolerans içinde |
| Profil denetimi | Düzenleyici kipinde 893 doğrulama, farklı boylar ve hatalı veriler dahil | Geçti |
| Dil karşılaştırması | 6 örnek, 401 faz, 10.827 poz | Basış ve erişim aynı, en büyük fark 0,0000456 mm, 0,00000074 rad ve 0,000000561 N·m |
| Eklem momentleri | 98.172 sonlu fark karşılaştırması ve 8.942 C# kontrolü | Web’de üç kuvvet ekseni, C# tarafında önceki statik yük dağılımı geçti |
| Fizik • Yürüyüş | 18 senaryo, 6.058 kayıtlı an | Yatay momentum, serbest düşüş, denge sıkışması, tork ve durma sınırları geçti |
| Fizik • İniş | 96 parametre birleşimi ve analitik sınamalar | İdeal uçuş, ilk temas, sönümsüz yay, sekme ve enerji denetimleri geçti |
| Fizik • Eğim | 17 koşu, 4.959 kayıtlı an | Gövde dönüşü, momentum, normal yük paylaşımı, sürtünme, devrilme eşiği ve zemin uzaklığı geçti |
| Fizik • Bacak itişi | 89 koşu, 68 kalkış | Sabit ayak, iş bütçesi, tork ve sürtünme sınırları, kalkış ve iniş geçişleri geçti |
| Arazi geometrisi | 19.764 yüzey örneği ve 625 gövde dönüşü | Analitik türevler, yüzey normali, yerel ve dünya koordinatları geçti |
| Fizik • Engebe | 15 senaryo ve 4.599 kayıtlı an | Bağımsız ayak konumları, üç eksende kuvvet, iki eksende gövde momenti, kayma ve erken duruş geçti |
| Adım sırası | 120 plan, 204.680 hedef ve hız örneği | Geçişte konum ve hız sürekliliği, sağlam ayakların sırası ve son çevrimde tek tek kalkış geçti |
| Fizik • Arıza | 13 senaryo, 5.201 kayıtlı an | Olay zamanı, kayıp ayağın sıfır yükü, üç eksende kuvvet toplamları, gövde momentleri ve erken duruş geçti |
| Tek bacak kaybı • v0.6 | [96 koşu](../examples/fault-matrix.csv) | ARC-8 iki sırayla da 32’şer koşuyu tamamladı. Önceki ARC-4 planları erken durdu |
| Üç ayaklı adım planı | 320 plan, 80.640 hedef | İki yürüyüş düzeni, dört bacak seçimi, üç eksende hız, geçiş ve salınım sırası geçti |
| ARC-4 • Fizik | [Yük ve konum denetimleri](../tests/tripod-dynamics.test.js) | Arızalı ayakta sıfır yük, temas kuvvetleri, destek payı, kayma yönleri, üç çevrim ve arıza zamanlaması geçti |
| ARC-4 • Dört zemin | [32 koşu](../examples/tripod-4.csv) | Kaydırma açıkken 16 koşuda da üç çevrim ve dokuz adım tamamlandı. Kapalıyken 16 koşu 45° sınırında durdu |
| ARC-4 • Arıza zamanı | [17 zaman × 4 bacak](../examples/tripod-timing.csv) | 68 koşuda da dokuz adım doğrulandı. Altı geçişte tüm ayaklar kısa süreliğine yüksüz kaldı. Geçişten sonra en az iki ayak yükte kaldı |
| ARC-4 • Tarayıcı | Dalgalı zeminde tek ve üç çevrim, kaydırma karşılaştırması | İki ve üç temasın çizimi, arızalı bağlantı, merkez izi, erken durma, adım sayısı ve CSV doğrulandı |
| ARC-4 • Servo | 808 poz ve 7.201 zaman adımı | İleri kinematik, açısal hız ve ivme sınırları, duruş ve bağımsız eklem durumları doğrulandı |
| ARC-4 • Güç | 400 poz ve analitik örnekler | Dış kuvvetin ayak hızına göre yaptığı iş ve eklem güçlerinin işareti eşleşti. Boşta tüketim ve frenleme denetlendi |
| ARC-4 • Servo ve zemin | [Birleşik testler](../tests/drive.test.js) | Yük kaybı, gecikme, hareketli ayak geometrisi, sınırlanmış tork, anlık güç, birikimli enerji ve erken duruş denetlendi |
| ARC-4 • Servo arayüzü | Çevrimdışı Chromium, WebGL ve yedek görünüm | Algılama anı, dört grafik, en yüksek güç, adım planı karşılaştırması, ayar değişiklikleri ve CSV geçti |
| ARC-4 • Adım sınırı | [Enine tümsekte sekiz koşu](../examples/drive-ridge.csv) | Her çevrimde ilerleyen koşu sayısı 24 mm ile 3/4, 30 mm ile 4/4 |
| Fizik • Arayüz | 320 / 390 / 510 / 600 / 785 / 820 / 990 / 1320 piksel, çevrimdışı Chromium | İki Nitro aktarımı, altı kipte CSV ve referans, ayak seçimi, yakınlaştırma, Worker ve WebGL kapalıyken yedek hesap ve çizim geçti |
| Destek alanı | 9 senaryo, kritik faz seçimi ve iki desenin CSV dökümü | 200’er örnekte temas ve alan sayıları doğrulandı |
| Nitro | 1.350 ideal uçuş ve sınır durumları | Enerji, uçuş süresi, yörünge, açı, sıfırlama ve güç tavanı geçti |
| Dosya aktarımı | 6 JSON, kesirli ölçüler, hatalı içerik, 64 KiB üstünde dosya, yerel WebM | Geçersiz profil ayarları değiştirmedi. Kare hızı değiştiğinde yalnızca video işaretleri temizlendi |
| Arayüz | Chromium, 320 / 390 / 785 / 820 / 990 / 1320 piksel | Dört model, kamera, profil aktarımı, CSV ve enerji hesabı geçti |
| Görüntü | WebGL ve WebGL kapalıyken Canvas görünümü | İki yöntem de açıldı |
| Baskı | Altı STL, altı STEP | Kapalı ağlar, dış ölçüler, delik sayısı ve hacimler denetlendi |
| Kâğıt | Beş A4 sayfası, 50 mm çizgi ve iki şerit | PDF geometrisi doğrulandı |

**Kapsam dışında kalanlar** Unity Editörü ve Unity'nin JsonUtility ayrıştırıcısı çalıştırılmadı. Fiziksel montaj, baskı toleransları, motorlar, yürüme dengesi, sıçrama ve iniş yükleri donanımda test edilmedi. Sayısal tolerans, gerçek konumlama hassasiyeti anlamına gelmez.

## Yeniden çalıştırma

Komutlar depo kökünden çalıştırılır. Tarayıcıda yalnızca bitmiş HTML dosyasını açmak için bu araçlara gerek yoktur.

~~~sh
python3 web/build.py --check
node tests/traverse-audit.test.js
node tests/traverse-foothold.test.js
node tests/traverse-transfer.test.js
node tests/traverse-plan-matrix.test.js --full
python3 tests/traverse_plan_browser.py
node tools/traverse_plan_compare.js exploratory ridge-25 both
node tools/traverse_plan_compare.js exploratory ridge-30 both
node tools/traverse_plan_compare.js fault all both
node tests/motion.test.js
node tests/profiles.test.js
node tests/launch.test.js
node tests/loads.test.js
node tests/walk.test.js
node tests/landing.test.js
node tests/balance.test.js
node tests/push.test.js
node tests/ground.test.js
node tests/rough.test.js
node tests/recovery.test.js
node tests/fault.test.js
node tests/tripod.test.js
node tests/tripod-dynamics.test.js
node tests/servo.test.js
node tests/energy.test.js
node tests/drive.test.js
node tests/imu.test.js
node tests/stride.test.js
node tests/feedback.test.js
node tests/online.test.js
node tests/slip.test.js
node tests/resilience.test.js
node tests/friction.test.js
node tests/traction.test.js
node tests/dynamic-friction.test.js
node tests/servo-anticipation.test.js
node tests/adaptive.test.js
node tests/adaptive-matrix.test.js
node tests/foot-grip.test.js
node tests/terrain-motion.test.js
node tests/rescue.test.js
node tests/contact.test.js
node tests/contact-matrix.test.js
node tests/foothold-path.test.js
node tests/route-scan.test.js
node tests/economy.test.js
node tests/route.test.js
node tests/route-matrix.test.js
node tests/tracking.test.js
node tests/power.test.js
node tests/priority.test.js
node tests/policy-integration.test.js
node tests/power-matrix.test.js
node tools/adaptive_compare.js surface > gecis.csv
node tools/adaptive_compare.js directions > yonler-012.csv
node tools/adaptive_compare.js slick > kaygan-012.csv
node tools/adaptive_compare.js normal > normal-012.csv
node tools/traction_compare.js --directions > yonler.csv
node tools/traction_compare.js --slick > kaygan.csv
node tools/traction_compare.js --normal > normal.csv
node tools/resilience_compare.js > darbe.csv
node tools/resilience_compare.js --quiet > darbesiz.csv
node tools/resilience_compare.js --timing > ornekleme.csv
node tools/resilience_compare.js --stress > surtunme.csv
node tools/feedback_compare.js > denge.csv
node tools/feedback_compare.js --long > uzun-adim.csv
node tools/feedback_compare.js --noise > gurultu.csv
node tools/drive_compare.js > servo.csv
node tools/drive_compare.js --delay > gecikme.csv
node tools/drive_compare.js --ridge > tumsek.csv
node tools/tripod_compare.js > karsilastirma.csv
node tools/tripod_compare.js --timing > zamanlama.csv
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
python3 tests/physics_browser.py
~~~

HTML kaynağını değiştirdiysen önce `python3 web/build.py` ile tek dosyalık demoyu üret. `--check` seçeneği, depodaki HTML dosyasının kaynaklarla bayt düzeyinde eşleştiğini doğrular.

Node.js 18 veya üzeri, Python 3.10 veya üzeri önerilir. Chromium zaten mevcutsa CHROMIUM_PATH ortam değişkenine çalıştırılabilir dosyanın yolunu atayabilirsin. Ekran görüntülerini almak için THEMYARC_SCREENSHOTS değişkenine var olan bir klasör ver.

Yerel video sınaması için FFmpeg ile 3 saniyelik sessiz bir WebM üret. Aşağıdaki test tarayıcıda bir kareyi elle girer, ikisini videoda işaretler ve kare hızını değiştirir. Video dosyası Git'e dahil edilmez.

~~~sh
ffmpeg -f lavfi -i 'color=c=teal:size=160x100:rate=30:duration=3' -c:v libvpx -an ornek.webm
THEMYARC_TEST_VIDEO="$PWD/ornek.webm" python3 tests/browser.py
~~~

[.NET 8 testlerini çalıştırmak](../tests/dotnet/README.md) için proje dosyasının bulunduğu klasörde komutları sırayla kullan. Son komut Node.js gerektirir.

~~~sh
cd tests/dotnet
dotnet run
dotnet run -p:WithEditor=true
node compare.js
~~~

Unity'de gerçek editör denemesinde **Tools → ThemyArc → Kinematiği Doğrula** komutunu çalıştır. Varsayılan tek bacakta faz 0,30 için beklenen açılar kalçada −36,87° ve dizde 73,74°. Faz 0,80 için kalça −49,46°, diz 98,92°. Erişim uyarısını sınamak için 100 + 100 mm kol boyunda kalça yüksekliğini 210 mm'ye çıkarıp fazı 0'a al.

## Üretim dosyalarını oluşturma

Hazır CAD dosyaları doğrudan kullanılabilir. Yeniden üretmek istersen OpenSCAD komut satırı ile Python tarafında CadQuery ve NumPy gerekir. Aşağıdaki komutlar CAD çıktılarının üzerine yazar. Kaynak ölçülerini değiştirirsen hem SCAD çizimini hem bağımsız STEP denetim geometrisini uyumlu tut.

~~~sh
python3 -m pip install cadquery numpy
python3 tools/build_stl.py
python3 tools/cad_check.py
~~~

PDF kaynak betiği ReportLab ile çalışır. THEMYARC_FONTS değişkeni altında inter/Inter_400Regular.ttf, inter/Inter_700Bold.ttf ve space-grotesk/SpaceGrotesk_700Bold.ttf dosyaları bulunmalı. THEMYARC_MONO değişkeni DejaVuSansMono.ttf dosyasının yoludur. Hazır PDF için yazı tipi kurmaya gerek yoktur.

## Video, CSV ve JSON

Video kaynağının ilk karesi 0. Çevrim süresi iki temasın kare farkının kaydın kare hızına bölünmesiyle bulunur. Salınım başlangıcının ilk temasa uzaklığı, toplam kare farkına bölününce basış oranı elde edilir. Değişken kare hızlı veya hızlandırılmış kayıtlarda bu ölçüm yaklaşık sonuç verir.

Web profili bacak sayısı, yürüyüş düzeni, çevrim süresi, basış oranı ve geometrik ölçüleri taşır. Önceki `ThemyArc/1` şeması ikili grup zamanlamasını kullanır. `ThemyArc/2` için `gait` alanı zorunludur. `paired` tüm düzenlerde, `wave` yalnızca 4 ve 8 bacaklı modellerde geçerlidir. Web, önceki sürümle uyumluluk için İki grup profilini ilk şemayla, Dalga profilini ikinci şemayla dışa aktarır. Kamera, kütle merkezi deneyi, seçilen bacak, video ve Nitro ayarları aktarılmaz. İçe aktarma dosyası 64 KiB ile sınırlıdır. Model boyutları doğrulanır. Erişilemeyen pozların ayrıca gösterilmesi beklenir.

Çevrim CSV dosyasında ilk ve son konum aynıdır. Döngüye almak için son örneği çıkar. Tek bacak sekmesinde konumlar kalça merkezine, 3B modelde gövde altındaki zemine göredir. Düzlemsel düzenlerde yaw alanı boş bırakılır. Erişilemeyen hedeflerde kalça ve diz açısı boş olur. Çıktılar doğrudan motor sürmek için kullanılmaz.

**Destek CSV’si** iki desenin 200’er örneğini içerir. İlk satır başlıktır. Çevrimin sonu başlangıcı tekrar etmez. `contacts` erişilebilir basış sayısıdır. `unreachable_pose` en az bir hedef erişim dışındaysa 1 olur. `area` destek alanı oluştuğunda, `inside` merkez alanın kesin içinde kaldığında 1 olur. `margin_mm` alan oluşmazsa boş bırakılır. Kütle merkezi ve ölçüler her satırda yer alır. [Yöntem ve örnekler](Arastirma.md)

## Fizik sonuçlarını yeniden üretmek

`tests/physics_browser.py` ağ erişimi kapalı bir Chromium sayfasında çalışır. Aynı sayfada hem normal Web Worker hesabını hem Worker ve WebGL devre dışıyken çalışan hesap ve çizim yolunu doğrular. Web ve Unity karşılaştırması yalnızca iki uygulamanın paylaştığı poz ve moment hesaplarını kapsar. Unity panelindeki statik yük tahmini ile tarayıcının dinamik iniş kuvvetlerinin eşit olması beklenmez.

Fizik CSV’sindeki `time_s` geçerli zaman eksenidir. Tepeleri korumak için düzenli örneklerin arasına ek kareler girer. Zaman adımlarının eşit olduğunu varsayma. İlk satır başlık, kalan her satır bir andır. Yatay ve dikey koordinatlar metre, hızlar m/s, kuvvetler N, torklar N·m birimindedir. Gövde ve kol ölçüleri alan adlarında belirtildiği üzere mm’dir.

- `fy_n` toplam dikey zemin kuvvetidir. `peak_nm` o andaki en yüksek mutlak eklem momentidir.
- `contacts`, `slipping` ve `torque_limited` sırasıyla yük taşıyan, sürtünme sınırına gelen ve tork nedeniyle kuvveti azaltılan ayak sayılarını gösterir.
- `leg_1_fx_n`, `leg_1_fy_n`, `leg_1_peak_nm`, `leg_1_slip` ve `leg_1_limited` birinci bacağın değerleridir. Her bacak için aynı beş sütun tekrarlanır.
- `early_stop` deney erken kesildiyse tüm satırlarda 1’dir. Durma nedeni ekranda gösterilir. Bir kipte kullanılmayan giriş alanları boş kalır.
- **Referans al** altı deneyin her biri için ayrı sonuç saklar. Sayfa kapandığında kayıtlar silinir. CSV her zaman etkin deneyi içerir.

### Engebe sütunları

- `terrain`, `roughness_mm`, `adapt`, `stabilize` sırasıyla arazi biçimini, genliği, ayak uyumunu ve gövde dengelemesini gösterir. Düz zeminde genlik sıfırdır.
- `z_m`, `vz_m_s` ve `fz_n` sağa doğru pozitif yanal konum, hız ve kuvvettir. `clearance_m` gövde merkeziyle doğrudan altındaki yüzey arasındaki düşey uzaklıktır.
- `pitch_deg`, `roll_deg`, `tilt_deg` öne ve arkaya dönüşü, yana yatmayı ve yataydan toplam eğilmeyi verir. Açısal hızlar rad/s, bu açılara karşılık gelen momentler N·m birimindedir.
- Her bacakta ek olarak `fz_n`, `ground_m`, `adjustment_m`, `saturated` ve `foot_x_m`, `foot_y_m`, `foot_z_m` bulunur. İlk bacakta sütunlar `leg_1_` ile başlar. Ayağın dünya konumu ve altındaki arazi yüksekliği metre cinsindendir. Düzeltme gövdenin yerel düşey eksenindedir. Erişim sınırı düzeltmeyi kısınca `saturated` değeri 1 olur.

[Arazi deneylerinin karşılaştırması ve tekrar üretim komutu](Engebe.md)

### Arıza sütunları

Engebe sütunlarına ek olarak şu değerler kaydedilir.

- `failed_leg` 1’den başlayan bacak numarasıdır. `fault_time_s` ve `transition_end_s` deneyin başlangıcından itibaren planlanan olay zamanlarıdır. Erken duruşta bu anlara ulaşılmamış olabilir.
- `recover` yeni adım sırası etkinse 1’dir. `recovery_duty` hedef basış oranı, `planned_order` ise `>` ile ayrılmış bacak numaralarıdır. Plan kapalıyken sıra boştur ve geçiş süresi sıfırdır.
- `fault_stage` arıza öncesi için `before`, geçiş için `transition`, yeni yürüyüş için `replanned`, eski sıra korunuyorsa arızadan sonra `unchanged` olur.
- `leg_1_disabled` ilk bacağın devre dışı kaldığı kareden itibaren 1 olur. O ayağın kuvvet ve torku sıfırdır. Zemin yüksekliği, ayak düzeltmesi ve ayak koordinatları boş kalır.

ARC-4 sütunları

- `shift_enabled` yatay ağırlık kaydırmayı, `cycles` planlanan tam çevrim sayısını gösterir. Yeniden planlama kapalıysa kaydırma da kapalıdır.
- `shift_target_x_m` ve `shift_target_z_m` planlanan ortak kaydırmanın gövde yönündeki değerleridir. Gerçek gövde konumu `x_m` ve `z_m` sütunlarındadır.
- `support_margin_m` arıza sonrası üç yüklü ayağın destek üçgeni için işaretli uzaklıktır. Pay tanımsızsa hücre boş kalır.
- `stride_mm`, `swing_lift_mm`, `swing_duration_s` ve `crouch_mm` yeni plandaki adım boyu, kaldırma, salınım süresi ve gövde alçalma hedefidir.
- `leg_1_trim_m` ilk ayağın kısa süreli temas düzeltmesidir. Arazi düzeltmesi `leg_1_adjustment_m` ayrı verilir. Arızalı ayakta bu iki hücre boştur.

[Üç ayak deneyinin toplu sonuçları](UcAyak.md) · [Önceki arıza deneyini yeniden üretme](Ariza.md)

### Ayak teması ve kurtarma sütunları

- `local_control` bağımsız ölçüm ve motor uyarlamasını, `auto_rescue` kurtarma denetimini gösterir. Deney düzeneği ile denetleyici ayrı seçilebilir.
- `leg_1_friction` ilk ayağa uygulanan gerçek katsayıdır. Diğer ayaklarda numara 2, 3 veya 4 olur. Ayaklara ayrı yüzey tanımlandığında ortak `initial_friction` ve `friction` boştur.
- `leg_1_mu_estimate`, `leg_1_mu_lower`, `leg_1_mu_samples` ve `leg_1_mu_changes` sırasıyla tahmin, alt sınır, örnek ve doğrulanan değişim sayılarıdır. Ölçüm bekleyen ayağın tahmini boştur. Bağımsız ölçümde ortak `mu_estimate` mevcut sağlam ayak tahminlerinin en küçüğüdür.
- `drop_leg` ve `drop_mm` deneyde seçilen ayağı ve derinliği verir. `drop_active` ilk defa 1 olduğu anda zemin alçalır. `rescue_stage` kapalı, izliyor, arıyor, doğrulandı veya süre doldu durumlarını `off`, `idle`, `searching`, `landed`, `failed` olarak kaydeder.
- `lift_peak_ms` ve `horizontal_end_ms` son planlı adımın başlangıcına göre kaldırma tepesini ve yatay hedef zamanını verir. `swing_shape` yatay eğriye eklenen asimetrinin katsayısıdır. Bunlar planlanan zamanlardır. Kalkış izni ayrıca kaydedilir.
- `rescue_leg` kurtarma komutu alan ayaktır. `rescue_x_mm` ve `rescue_y_mm` bu ayağın ileri ve yukarı yönlü komut düzeltmeleridir. Düşey değer ortak `rescue_crouch_mm` terimini içerir. Negatif değer aşağı yönü gösterir. Gerçek hareketi servo açıları ve normal yükten kontrol et.

### Değişen zemin sütunları

- `adaptive` değişen tutunmaya uyumun açık olduğunu, `initial_friction` başlangıç katsayısını ve `friction` o karede uygulanan katsayıyı gösterir.
- `mu_estimate` yeterli kanıt yokken boştur. `mu_lower_bound` ölçülen alt sınırdır. `mu_changes` doğrulanan değişim sayısıdır. İlk tahmin sayılmaz. Sabit yüzey kestiriminde bu hücre boştur.
- `grip_cut_mm` son adım seçiminde yüzey değişimi için ayrılan paydır. Arazi, kayma, gövde hareketi ve ardışık adım sınırlarının birlikte belirlediği hedef `target_stride_mm` sütunundadır.
- `under_two_ms` üç ayaklı yürüyüşün başlangıcından o kareye kadar ikiden az temasla geçen toplam süredir. Çözücü her alt adımı sayar. Kare aralıklarından toplanmaz.

[Yüzey deneylerini yeniden üretme ve sürüm karşılaştırması](DegisenZemin.md)

### Servo sütunları

ARC-4 deneyinde servo seçeneği açıkken her kareye şu alanlar eklenir.

- `servo_paced` servoya uyarlanmış planı seçer. `stride_limit_mm` bu plandaki adım boyu sınırıdır. `initial_duty`, `initial_travel_mm` ve `initial_lift_mm` ilk adım düzeninde fiilen kullanılan hedeflerdir. `duty`, `travel_mm` ve `lift_mm` 3B modeldeki orijinal ayarlardır.
- `speed_limit_deg_s` ve `accel_limit_deg_s2` eklem sınırlarıdır. `delay_ms` arıza bildiriminin gecikmesi, `detection_s` beklenen algılama anıdır. `fault_stage` değeri yük kaybından algılamaya kadar `waiting` olur. Deney algılamadan önce durabilir.
- `speed_deg_s` en yüksek mutlak eklem hızıdır. `tracking_error_deg` en büyük mutlak hedef hatasıdır. `servo_limited` en az bir eksenin hız veya ivme sınırına takıldığını gösterir. Tork kısıtı ayrı tutulur.
- `power_w` tahmini anlık elektrik gücüdür. `electric_j`, `positive_work_j`, `braking_j` sırasıyla başlangıçtan itibaren toplam tahmini tüketim, pozitif mekanik iş ve geri kazanılmayan frenleme enerjisidir. CSV seyreltilmiş kareler içerdiği için toplamı hesaplamak için son karedeki değeri kullan.
- `leg_1_` gibi bacak öneklerinden sonra güç, sınır ve hata alanları gelir. Her `yaw`, `hip` ve `knee` ekseni için hedef ve gerçekleşen açı derece, hız derece/s, dış moment N·m cinsindendir. Örneğin `leg_1_knee_actual_deg` ilk dizin gerçekleşen açısıdır. Arızalı bacakta güç sıfır, açı ve hız alanları boştur.

[Servo deneyi ve toplu sonuçları](Servo.md)

### Tümsek geçişi sütunları (v0.23)

Ölçülen ilerleme planı etkinken `traverse_plan_enabled` eski ve yeni denetleyiciyi ayırır; denetim her iki modda fizik alt adımlarındaki gerçek yüklerden yapılır. `traverse_status` için `waiting`, `approach`, `crest`, `holding`, `traversed`, `inapplicable`, `unavailable` değerleri sırasıyla başlangıç ölçümü bekleme, yaklaşma, tepe, çıkışta kanıt biriktirme, doğrulanmış çıkış, uygun olmayan geometri veya eksik ölçüm anlamına gelir. `traverse_safe_full` yalnız son kayıtta 1 olduğunda, yürüyüşün sonuna kadar geometrik geçiş, bütün fiziksel adımlar ve sıfır destek kaybı birlikte geçerlidir.

- `traverse_body_x_mm` dünya X konumu; `traverse_crest_x_mm` ve `traverse_exit_x_mm` hesaplanan Gauss tepe/iniş sınırlarıdır. Çıkış sınırı genliğin %5'ine düşen iniş noktasıdır (249,811379 mm). `traverse_remaining_rear_mm` son yüklü arka ayağın tepeye eksik mesafesi; `traverse_remaining_feet_exit_mm` en gerideki sağlam ayağın son yük konumunun çıkışa eksiği. Bilinmeyen ölçüm boş kalır.
- `traverse_all_rear_crest_reached` bütün sağlam arka ayakların gerçek yükle tepeye en az bir kez erişmesini gösterir. `traverse_all_crest_s` bütün sağlam ayakların son yüklü konumu ve gövdenin tepeyi birlikte aştığı ilk zaman; `traverse_confirmed_exit_s` geçerli tam çıkışın kanıtlandığı zaman; `traverse_hold_s` bu çıkış koşulunda kesintisiz geçen süredir. Tam kanıt için en az bir yürüyüş çevrimi ve her sağlam ayağın o aralıkta yeniden yüklenmesi zorunludur.
- `traverse_foot_last_x_mm`, `traverse_foot_max_x_mm`, `traverse_events` son satırda gerçek yüklü ayak konumlarını ve olayları taşır. Ayaklar 1'den başlayan indeksleriyle etiketlenir; azami X konumu son yüklü X konumuyla aynı olmak zorunda değildir.
- `traverse_state`, `traverse_adjusted`, `traverse_lower_mm`, `traverse_upper_mm` basış komutunun durumu, genişletilmiş ofset seçimi ve izinli aralığıdır. `traverse_com_goal_mm`, `traverse_com_correction_mm`, `traverse_com_rate_mm_s` ek ağırlık kaydırma hedefi, yumuşatılmış komut ve komutun hızı; fiziksel gövde konumu değildir.
- Eşlenik toplu kayıtların `status=complete` değeri adım/destek ve pozitif net hareket ölçütüdür, tam parkur geçişi değildir. `traverse_safe_full` ayrı koşuldur.

[Geometri, eşlenik sonuçlar ve sınırlamalar](TumsekGecisi.md)

### Eğim ve itiş sütunları

- Eğim çıktısında `slope_deg` zemin açısı, `pitch_deg` gövde açısı ve `error_deg` gövde açısı eksi zemin açısıdır. `stabilize` dengeleyici açıkken 1’dir. `omega_rad_s` gövdenin açısal hızı, `moment_nm` gövde merkezine göre net moment ve `clearance_m` zemine dik uzaklıktır. `y_m` dünya eksenindeki konumu verir.
- İtiş çıktısında `stage` sırasıyla `push`, `flight`, `landing` değerlerini alır. Sekmeler son evreye dahildir. `compression_mm` başlangıç sıkışması, `energy_j` iş bütçesi, `work_j` o ana kadar yapılan toplam itiş işi ve `kinetic_j` anlık hareket enerjisidir. İş, kalkış sonrasında sabit kalır.
- `takeoff_s` ve `impact_s` deneyin başından geçen sürelerdir. `takeoff_energy_j` ve `takeoff_angle_deg` gerçekleşen kalkışı, `flight_range_m` yalnız havada alınan yatay mesafeyi gösterir. Kalkış gerçekleşmeyince bu alanlar boş kalır.
- `torque_bound` itişte tork sınırının aktarılabilir işi düşürdüğünü, `friction_bound` sürtünme sınırının ve `reach_bound` 50 mm yatay hareket sınırının açıyı dikleştirdiğini gösterir. İtiş evresinde `slipping` sürtünme sınırına ulaşan ayakları sayar. Bu evrede ayağın konumu sabittir.

[Modelin sınırları ve örnek deneyler](Fizik.md)
