# ThemyArc 0.3 • Hareket ve zemin kuvvetleri

**3B model** sekmesinde bacakların gövdeye göre yolunu seçersin. **Fizik** sekmesinde zemin kuvvetlerinin gövdeyi ne kadar hareket ettirdiğini görebilirsin. Gövde tek bir kütle olarak ileri ve yukarı hareket eder. Bacakların kendi kütlesi, yana hareket, gövde dönüşü ve devrilme hesaba katılmaz.

## İki deneyi tekrarla

**3B model → JSON aç** ile [sekiz bacaklı profili](../examples/arc-8.json) yükle. İki grup, %60 basış, 4 saniyelik çevrim ve 160 mm kalça yüksekliği kullanılır. **Fizik** sekmesinde **Başlangıç** koşulunu seç.

1. **Yürüyüş** sonucunu **Referans al** ile sakla. Sürtünme katsayısını elle 0 yap. Ayaklar hareket ederken durgun gövdeye yatay kuvvet iletilemediği için ilerleme sıfıra iner. **Düşük sürtünme** seçeneğinde katsayı 0,02’dir.
2. **Başlangıç** koşuluna dön. **Sıçrama ve iniş** için 1 J ve 45° kullan. **İlk temas** 203,9 ms’de, **En yüksek kuvvet** 209,4 ms’de gerçekleşir. Sürtünmeyi tekrar 0 yap. İlk temas mesafesi korunur, gövde inişten sonra da 1 m/s yatay hızla ilerler.

| Deney | Sürtünme | İlk temasa kadar | Son yatay konum | Dikey kuvvet tepesi |
| --- | ---: | ---: | ---: | ---: |
| Yürüyüş | 0,65 | — | 108,15 mm | 13,49 N |
| Yürüyüş | 0 | — | 0 mm | 13,49 N |
| İniş | 0,65 | 20,39 cm | 21,26 cm | 94,39 N |
| İniş | 0 | 20,39 cm | 140,39 cm | 106,98 N |

Son konum, iniş deneyinde ilk temastan 1,2 saniye sonraki konumdur. Sürtünme katsayısı tork talebini de değiştirir. Dolayısıyla tork sınırlaması devreye girdiğinde dikey kuvvet tepesi değişebilir.

## Hesabın temeli

Başlangıçta kütle 1 kg, yer çekimi 9,81 m/s², eklem sınırı 1,2 N·m’dir. Her ayağın yay sertliği 1.800 N/m, sönümü 12 N·s/m’dir. Hesapta uzunluklar metre, hızlar m/s, zaman saniyedir.

- **Yürüyüşte** gövde durgun ve yaylar yüksüz başlar. Ayaklar programlanan yolu izler. Zemine gömülme miktarı sıkışmayı verir. İlk kuvvet tepesi, örnekte 20 ms’de gövde zemine otururken oluşur. [Çözücü](../web/walk.js) bir çevrim boyunca en çok 1 ms’lik sabit adımlarla önce hızı, ardından konumu günceller.
- **Sıçramada** [Nitro’dan](Arastirma.md#nitro-deneyi) alınabilen net kalkış enerjisi ile ilk hız hesaplanır. $v_0=\sqrt{2E/m}$ bağıntısında enerji joule cinsindendir. İtiş mekanizması ve hava direnci modele dahil değildir. [İnişte](../web/landing.js) ayaklar aynı anda yere ulaşır, bacaklar düşeyde sıkışır. Temas adımı en çok 0,5 ms’dir.

Temas sırasında sıkışma $d$, düşey hız $v_y$ ve yatay hız $v_x$ olsun. Pozitif yönler yukarı ve ileridir. Önce her ayak için $F_y=\max(0,kd-cv_y)$ hesaplanır. Böylece zemin ayağı aşağı çekmez. Yatay tepki $-80v_x$ ile başlar ve büyüklüğü $\mu F_y$ ile sınırlanır. 80 N·s/m katsayısı düşük hızda sürtünmeyi yumuşatır. Havada iki kuvvet de sıfırdır.

[Eklem momenti](../web/loads.js) $\tau=J^T F$ ile bulunur. Burada $J$, eklem hareketini ayak hareketine bağlar. Bir eksende sınır aşılırsa o ayağın iki kuvveti de aynı oranda azaltılır. Gövde ivmeleri $a_x=\sum F_x/m$ ve $a_y=\sum F_y/m-g$ olur. Ekranda dikey kuvvet tüm ayakların toplamı, tork ise en yüksek mutlak eklem momentidir. Sınır sürelerinde eş zamanlı olaylar bir kez sayılır.

## Sonuçları yorumlarken

Hedefe erişilemiyorsa, diz zeminin altına geçiyorsa veya gövde yere ulaşıyorsa deney durur. Yürüyüşte ek bir sayısal sınır vardır. Ayağın gömülmesi başlangıç kalça yüksekliğinin %20’sini aşarsa hesap kesilir. Örnek profilde **Düşük tork sınırı** seçildiğinde 32 mm eşiği yaklaşık 0,118 saniyede aşılır. Bu eşiği yazılım belirler. Erken duran koşunun sonuçları yalnızca hesaplanan süreyi kapsar.

Unity’de [Statik yük](../Unity/Assets/ThemyArc/ThemyArcLoads.cs) paneli ağırlığı basan ayaklara eşit paylaştırır ve gerekli momenti eklem sınırıyla karşılaştırır. Web’deki hareket ve iniş sırasında yük dağılımı zamanla değişir. Her iki yaklaşımda da gerçek motor hızı, akım, ısı ve malzeme dayanımı doğrulanmamıştır.

[Modern Robotics • Eklem momentleri](https://modernrobotics.northwestern.edu/nu-gm-book-resource/5-2-statics-of-open-chains/) · [Drake • Sürtünme modelleri](https://drake.mit.edu/doxygen_cxx/group__friction__model.html) · [Testleri çalıştırma](Testler.md)
