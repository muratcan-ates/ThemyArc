# Engebeli zeminde ayak yerleşimi ve denge

**Fizik → Engebe** deneyinde iki etkiyi ayrı ayrı sınayabilirsin. **Ayakları zemine uyarla** her ayağın düşey hedefini değiştirir. **Gövdeyi dengele** yere basan ayaklar arasındaki yük paylaşımını değiştirir. İkisini birlikte veya tek tek açıp kapatabilirsin.

## İlk karşılaştırma

1. **3B model → JSON aç** ile [sekiz bacaklı profili](../examples/arc-8.json) yükle. **Engebeli zeminde dene** düğmesine basıp fizik ayarlarını sıfırla.
2. **Ayak uyumunu karşılaştır** seçeneği açık durumdaki sonucu referansa alır ve ayak uyumunu kapatır. Turuncu kesikli çizgi önceki koşuyu, yeşil çizgi etkin koşuyu gösterir. Karşılaştırma yalnızca tek ayar değiştiğinde ve iki çevrim de tamamlandığında yüzde verir.
3. **En büyük eğilme** ile o ana git. Gösterge merkezdeyken gövde yataydır. Yukarı hareket burun yükselmesini, sağa hareket sağ tarafın alçalmasını gösterir. Dış halka açısı her koşuda ayrı seçilir. Karşılaştırma için sayısal değerleri veya ortak ölçekli zaman grafiğini kullan.
4. Bir ayak seç. Turuncu renkle işaretlenen bacağın yüksekliğine eklenen miktar grafikte görünür. Örneğin +3 mm, ayağın olağan yolundan 3 mm yukarı alınmasıdır. Destek sırasında ayak yüzeyin az miktarda altına geçebilir. Esnek temas kuvveti bu sıkışmaya bağlıdır.

## Sayısal sonuçlar

Başlangıç kütlesi 1 kg, eklem başına tork sınırı 1,2 N·m, sürtünme katsayısı 0,65. İki grup yürüyüşünde basış oranı %60, çevrim 4 saniye ve adım uzunluğu 60 mm. Aşağıdaki koşularda gövde dengelemesi açık tutuldu. Düz zemin dışındaki yüzeylerde genlik 12 mm.

| Arazi | En büyük eğilme, ayak uyumu kapalı | En büyük eğilme, ayak uyumu açık | İleri hareket, uyum açık | Yanal hareket, uyum açık |
| --- | ---: | ---: | ---: | ---: |
| Düz | 0,040° | 0,040° | 108,09 mm | ≈ 0 mm |
| Dalgalı | 1,266° | 0,040° | 112,77 mm | −0,18 mm |
| Enine tümsek | 2,538° | 0,039° | 108,50 mm | −0,01 mm |
| Çapraz sırt | 2,486° | 0,039° | 108,41 mm | +0,44 mm |

Dalgalı zeminde iki ayarı ayrı ayrı değiştirdiğimizde en büyük eğilme aşağıdaki gibi değişti. İlk satırda ayaklar sabit bir adım yolunu izler. Son satırda uyarlama ve yük paylaşımı birlikte çalışır.

| Ayak uyumu | Gövde dengelemesi | En büyük eğilme | Dikey kuvvet tepesi |
| --- | --- | ---: | ---: |
| Kapalı | Kapalı | 1,451° | 24,62 N |
| Kapalı | Açık | 1,266° | 22,56 N |
| Açık | Kapalı | 0,181° | 13,22 N |
| Açık | Açık | 0,040° | 13,24 N |

Bu koşulda dengeleme açıkken ayak uyumunu etkinleştirmek en büyük eğilmeyi %96,8 düşürdü. Ayak uyumu açıkken dengelemeyi etkinleştirmek ise eğilmeyi azaltırken dikey kuvvet tepesini az miktarda artırdı. Diğer bacak düzenlerinde, zamanlamalarda ve yüzeylerde sonuç değişebilir.

[16 koşunun sonuçlarını](../examples/terrain-8.csv) aynı sırayla yeniden hesaplamak için depo kökünde Node.js 18 veya üzeriyle çalıştır.

~~~sh
node tools/terrain_compare.js > engebe.csv
~~~

Bu dosyanın her satırı bir koşunun özetidir. Tarayıcıdaki **Fizik CSV’si** ise tek koşunun karelerini ve bütün ayakların ölçümlerini verir. [Sütunlar ve testler](Testler.md)

## Hesap ve varsayımlar

- **Arazi.** [Yüzey fonksiyonu](../web/ground.js) ileri ve yanal koordinatlardan yükseklikle iki yerel eğimi hesaplar. Dalgalı yüzey farklı yönlerde iki sinüsün toplamıdır. Tümsek ve çapraz sırt, tepe merkezinden uzaklaştıkça düzgün biçimde alçalan Gauss profilleridir. Her genlik ayarında aynı yüzey üretilir. Genlik en fazla 25 mm’dir. Dalgalı yüzey hem pozitif hem negatif değer alabilir.
- **Hedef.** Her ayağın olağan adımı için yatay gövde varsayımıyla ileri ve yanal konum bulunur. Altındaki yüzey yüksekliği ayağın yerel düşey hedefine eklenir. [Ters kinematik](../web/motion.js) kol boylarını korur. Erişilebilir bir adımda yüzey düzeltmesi sınırı aşarsa düzeltme kısılır. Gerçekleşen temasta gövdenin dönüşü de hesaba katıldığından gösterilen zemin yüksekliği ile uygulanan ayar farklı olabilir.
- **Hareket.** [Çözücü](../web/rough.js) ileri, yukarı ve yana ötelemeyi, burun açısını ve yana yatmayı hesaplar. İleri yön sabittir. Önce sağa veya sola yatış, sonra ön ve arka dönüş uygulanır. Gövde yatay ve hareketsiz başlar. İlk anda en az bir ayak yüzeye değecek biçimde yükseklik seçilir. Yaylar yüksüzdür. Zaman adımı en fazla 0,5 ms’dir ve temas koşullarına göre küçülür.
- **Açı.** Gövde düşeyi ile dünya düşeyi arasındaki açı toplam eğilmedir. Radyan cinsinden `acos(cos(pitch) × cos(roll))` kullanılır. İki eksenin en yüksek değerleri farklı anlarda görülebilir. Grafik ve gösterge derece kullanır.
- **Kuvvet.** Yüzeye dik yükü yay ve sönüm belirler. Yüzeye teğet kuvvetin büyüklüğü normal yükle sürtünme katsayısının çarpımıyla sınırlıdır. [Eklem momentleri](../web/loads.js) yerel üç kuvvet bileşeni üzerinden hesaplanır. Tork sınırını aşan ayağın kuvvet bileşenleri birlikte azaltılır.
- **Dengeleme.** Ayak konumu ile iki gövde açısı, her ayağa ne kadar yük aktarılacağını belirler. Tork sınırından önce normal kuvvet büyüklüklerinin toplamı korunur. Havadaki bir ayak yük alamaz. Dengeleyici gövdeyi doğrudan döndürmez.
- **Durma.** Toplam eğilme 45°’ye ulaştığında, bir bacak erişemediğinde, diz ya da gövde zemine ulaştığında veya ayak nominal kalça yüksekliğinin %20’sinden fazla gömüldüğünde deney durur. Bunlar yazılımsal eşiklerdir. Durma sonrası düşüş ve çarpışma hesaplanmaz.

## Sınırlar

Bu bölüm **Engebe** deneyini anlatır. ARC-4 arızasında [IMU ve otomatik adım](IMU.md) ayrıca etkinleştirilebilir.

Model yüzey yüksekliğini gecikmesiz ve hatasız bilir. Yatay adım yolu önceden programlanır. Ayaklar yüksekliklerini bağımsız ayarlar. Basılacak farklı bir yatay nokta arama, engelin çevresinden dolaşma, yön değiştirme ve sensör gürültüsü kapsam dışındadır. Gövde homojen bir kutu, bacaklar kütlesiz kabul edilir. Deney tarayıcıda çalışır. Unity’deki statik yük paneli ve gerçek donanım için ayrı doğrulama gerekir.
