# ThemyArc 0.16.0 — Batarya, tork ve yürüyüş menzili

## Deneyin kapsamı

ARC-4'ün sağ arka bacağı devre dışı kaldığında üç sağlam bacağın yürüyüşünü 30 çevrime kadar kesintisiz çözebiliyoruz. Arıza sonrası geçiş, IMU, kayma ve yük aktarımı denetimleri, önceki servo konumu ve sıcaklığı her çevrimde korunur. Pil tüketimi çevrimler arasında sıfırlanmaz. 30 çevrim için nominal 4 saniyelik periyotla 120 saniye yürüyüş hedeflenir. Arıza geçişi de hesaba katıldığından deneyin tamamı yaklaşık 123 saniyedir.

Arayüzde **ARC-4 tork ve menzil deneyi** ile yeni modeli aç. İç direnç ve motor sıcaklığının tork sınırı üzerindeki etkilerini ayrı ayrı kapatabilirsin. **36 J ile doğrula** kısa bir pil tükenmesi deneyi çalıştırır. **30 çevrim** uzun yürüyüşü başlatır. Grafik, en düşük gerilim ve tork sınırı için ilgili örnekleri açabilmeni sağlar.

## Fizik modeli

### Elektrik ve ısı

10 Wh örnek bataryanın açık devre gerilimi, kalan enerji oranı $s$ için $V_0=9+3{,}6s$ volt olarak değişir. İç direnç varsayımı $R=0{,}25\ \Omega$. Toplam anlık servo elektrik gücü $P$ ile yük altındaki gerilim $V$ ve akım $I$ şöyle bulunur.

$$
 V=\frac{V_0+\sqrt{V_0^2-4RP}}2,\quad I=P/V.
$$

Motorlara giden enerjiyle iç dirençte oluşan ısı kaybı ayrı kaydedilir. Bataryadan çekilen güç $P+I^2R$ olur. Gerilim düşümü kapatıldığında kaynak 12 V ve iç direnç sıfır kabul edilir. İç direnç pozitif olduğunda talep $V_0^2/(4R)$ sınırını aşarsa gerçek çözüm kalmaz ve deney durur. Pil kalan enerjiyi bir sayısal adım tamamlanmadan tüketirse adım kısaltılır. Böylece son konum, tüketim ve sıcaklık aynı anda kaydedilir.

Her eklem sıcaklığı kendi motor gücü ve frenleme ısısıyla değişir. Isıl kapasite 8 J/K, ortam sıcaklığı 25 °C, ortama ısıl direnç 12 K/W kabul edilir. Isıl tork çarpanı $g(T)$, 55 °C'ye kadar 1, 85 °C ve üzerinde 0,45, arada doğrusaldır. Etkin tork sınırı, kullanıcının ayarladığı nominal eklem torku $\tau_0$ ile

$$
 \tau_{\max}=\tau_0 g(T)\min(1,V_{\text{önceki}}/12)
$$

şeklinde hesaplanır. Önceki sayısal adımdaki gerilim kullanılır. Bu sayede kuvvet, motor gücü ve gerilim arasındaki bağımlılık doğrudan ileri zaman adımlarında çözülür.

Yük torku herhangi bir eklemin sınırını aşarsa ayağın temas kuvveti, bütün eksenlerdeki sınırları aynı anda karşılayacak ortak bir çarpanla ölçeklenir. Bu çarpan kuvvet yönünü korur. Kaydedilen üç eklem tork sınırı, uygulanan torkların kontrol edilebilmesini sağlar.

### İki menzil tahmini

Geçiş tamamlandıktan sonra her tam çevrimde gövdenin net ileri hareketi $d_i$ ve bataryadan çekilen enerji $E_i$ ölçülür. Geçerli bir çevrimde üç adımın da tamamlanmış olması, her zaman en az iki ayağın destek sağlaması, pozitif net mesafe ve tüketim aranır. Dış darbe içeren çevrim de tahmini geçersiz kılar. Başarısız bir çevrim bir önceki örnek penceresini temizler. Çevrim içindeki destek sayısı her fizik adımında izlenir.

Son iki veya üç art arda geçerli çevrimin toplam enerjisi ve mesafesiyle birim mesafe başına tüketim hesaplanır.

$$
 c=\frac{\sum_i E_i}{\sum_i d_i},\qquad
 D_{\text{ortalama}}=E_{\text{kalan}}/c.
$$

Tahmin hareket sırasında güncellenir. Deneysel doğrulama için 3. çevrim sonunda o andaki tahmin sabitlenir. İkinci hesap, pilin çevrim ortasında bitebileceğini hesaba katar. Önce kalan enerjiyle tamamlanabilecek tam çevrim sayısı $n$ ve kesirli çevrim oranı $f$ bulunur. Ortalama çevrim enerjisi $\bar E$ ve ortalama mesafe $\bar d$ için

$$
 n=\lfloor E_{\text{kalan}}/\bar E\rfloor,
 \qquad f=E_{\text{kalan}}/\bar E-n.
$$

Her referans çevrimin birikimli enerji kaydı kullanılır. O çevrimin enerjisinin $f$ katına denk gelen gövde konumu iki örnek arasında doğrusal yöntemle hesaplanır. Başlangıca göre farklar ortalanarak $\overline{d(f)}$ elde edilir.

$$
 D_{\text{evre}}=n\bar d+\overline{d(f)}.
$$

Negatif menzil üreten hesap boş bırakılır. Referans çevrimlerden sonra gelen veriler, sabitlenmiş tahminlerin içine girmez. İlk çevrimde dış darbe varsa tahmin sonraki iki tam çevrimden elde edilir.

Pil tükenirse 3. çevrim sonundan bitişe kadar gövdenin net ileri hareketi ölçülür. Bu süre içinde destek kaybı, yeni dış darbe ya da eksik tamamlanmış adım varsa veya net ilerleme pozitif değilse ölçüm karşılaştırması boş kalır. Sadece pil sonuna ulaşılabilen geçerli koşular için işaretli hata yüzdesi $100(D_{\text{tahmin}}-D_{\text{ölçüm}})/D_{\text{ölçüm}}$ hesaplanır. Negatif hata kısa tahmini gösterir.

## Deney sonuçları

Tüm koşular aynı 1 kg gövde, 1,2 N·m nominal tork, 0,65 sürtünme katsayısı, 20 ms arıza algılama gecikmesi, IMU tohumu 42 ve 0,24 N·s ilk çevrim darbesi ile başlatıldı. Her satır bağımsız bir başlangıç durumuna sahiptir.

### Kesintisiz yürüyüş

| Zemin | Çevrim | Adım | En az destek | İkiden az destek (ms) | Net ilerleme (mm) | Batarya tüketimi (J) |
|---|---:|---:|---:|---:|---:|---:|
| Düz | 30 | 90/90 | 2 | 0 | 691,40 | 207,45 |
| Düz | 15 | 45/45 | 2 | 0 | 346,32 | 106,63 |
| Enine tümsek | 15 | 45/45 | 1 | 29,36 | 368,49 | 107,90 |
| Dalgalı | 15 | 45/45 | 2 | 0 | 131,63 | 108,11 |
| Çapraz sırt | 15 | 45/45 | 2 | 0 | 321,91 | 110,78 |

Enine tümsekte 45 adım tamamlandı, ancak ikiden az destek görülmesi nedeniyle bu kayıt başarılı denge yürüyüşü olarak sayılmaz. Düz zemindeki 30 çevrim için en düşük gerilim 11,603 V, en sıcak motor 27,41 °C, bataryanın iç kaybı 0,858 J oldu. Pil %80'den %79,42'ye indi. Bu koşuda pil tükenmediği için menzilin tümü ölçülmedi.

### Isı ve gerilim etkisi

| Başlangıç (°C) | Isıl sınır | Gerilim hesabı | En düşük tork sınırı (N·m) | En düşük gerilim (V) | Tork sınırlama süresi (ms) |
|---:|---|---|---:|---:|---:|
| 25 | Kapalı | Kapalı | 1,200 | 12,000 | 56,65 |
| 25 | Kapalı | Açık | 1,162 | 11,623 | 71,91 |
| 25 | Açık | Kapalı | 1,200 | 12,000 | 56,65 |
| 25 | Açık | Açık | 1,162 | 11,623 | 71,91 |
| 80 | Kapalı | Kapalı | 1,200 | 12,000 | 56,65 |
| 80 | Kapalı | Açık | 1,162 | 11,623 | 71,91 |
| 80 | Açık | Kapalı | 0,650 | 12,000 | 407,47 |
| 80 | Açık | Açık | 0,641 | 11,649 | 437,48 |

Bu bağımsız üç çevrim deneylerinde dokuz adım iki veya daha fazla destekle tamamlandı. 80 °C ile başlayan son deneyde 0,641 N·m olan en düşük tork sınırı, 1,2 N·m nominal değerden yaklaşık %46,5 daha düşüktür. Boş pille süre ve tüketim sıfırdır. 1 Ω direnç ve %0,05 şarjla başlayan kısa denemede gerilim 7,577 V'a kadar düştü ve tam 18 J tüketimde durdu.

### Pil tükenene kadar ölçülen menzil

Deneyin başındaki enerji az seçildi. Bu sayede 3. çevrimden sonra tahmin edilen mesafe ile pil tükenene kadar ölçülen net hareket aynı koşuda kıyaslandı.

| Başlangıç şarjı (%) | Başlangıç enerjisi (J) | Ortalama tahmin (mm) | Evre tahmini (mm) | Ölçüm (mm) | Ortalama hata (%) | Evre hatası (%) |
|---:|---:|---:|---:|---:|---:|---:|
| 0,10 | 36,0 | 36,83 | 67,63 | 67,94 | -45,78 | -0,45 |
| 0,12 | 43,2 | 63,29 | 90,85 | 91,43 | -30,78 | -0,64 |
| 0,15 | 54,0 | 102,98 | 116,31 | 117,68 | -12,48 | -1,16 |
| 0,18 | 64,8 | 142,67 | 149,22 | 150,34 | -5,10 | -0,75 |
| 0,22 | 79,2 | 195,59 | 193,39 | 194,94 | +0,33 | -0,80 |
| 0,28 | 100,8 | 274,95 | 283,75 | 286,37 | -3,99 | -0,92 |

Düz zemindeki altı geçerli denemede mutlak yüzde hatalarının ortalaması %16,41'den %0,79'a düştü. Evre tahmini altı koşunun beşinde daha yakındı. Enine tümsekte %0,15 şarjla yapılan yedinci denemede 140,95 ms ikiden az destek vardı. Bu koşuda geçerli bir sabit menzil tahmini oluşmadı ve hata hesabına eklenmedi.

## Tekrar üretme

Repo kökünde Node.js ile testleri ve deneyleri çalıştırabilirsin. CSV dosyaları bağımsız koşuların ölçümlerini içerir.

```bash
node tests/range.test.js
node tests/phase.test.js
node tests/range-integration.test.js
node tests/voltage.test.js
node --max-old-space-size=600 tools/endurance_compare.js load > examples/endurance-load.csv
node --max-old-space-size=600 tools/endurance_compare.js walk > examples/endurance-walk.csv
node --max-old-space-size=600 tools/endurance_compare.js range > examples/endurance-range.csv
node tests/endurance-matrix.test.js
```

Kayıtlar [yük deneyleri](../examples/endurance-load.csv), [uzun yürüyüşler](../examples/endurance-walk.csv) ve [menzil deneyleri](../examples/endurance-range.csv) dosyalarındadır. Tarayıcıdan alınan fizik CSV'sinde gerilim, akım, çekilen enerji, iç kayıp, eklem tork sınırı, tahmin başlangıcı ve ölçüm karşılaştırması ayrıca bulunur.

## Sınırlar

- 55–85 °C tork modeli, 10 Wh kapasite, gerilim eğrisi ve iç direnç örnek varsayımlardır. Donanım üzerinde ölçülmüş değerler değildir.
- Pil modelinde gerçek bataryanın kimyası, hücre dengesizliği, batarya ısısı ve koruma sistemi yoktur. Sensörler, kontrol bilgisayarı ve diğer çevre bileşenlerinin tüketimi ayrıca modellenmemiştir.
- Menzil, ölçülen zemin ve yürüyüşün aynı özelliklerle süreceğini varsayar. Zemindeki değişimler, ısıl davranış ve şarjla gerilimin değişmesi uzun mesafelerde tahmini bozabilir.
- Altı düz zemin denemesinde görülen hata oranı bu koşulara aittir. Gerçek robot menzilinin hatası olarak kullanılamaz. Uzun yürüyüşteki nominal şarjla pil tükenmediği için o koşudaki kalan menzil sayısal bir öngörü olarak kalır.
- 30 çevrimlik yürüyüşte kayıt aralığı, ilk üç çevrimden sonra basışın bazı bölümlerinde büyütülür. Fizik çözücüsü ve IMU kendi hızında çalışmaya devam eder. Destek kaybı ve enerji hesabı tüm fizik adımlarında izlenir.
