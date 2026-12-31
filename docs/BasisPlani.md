# ARC-4 • Basış planı ve enerji

İki engelli örnekte ARC-4, sağ arka bacağı devre dışıyken iki ön ayağının hedefini değiştiriyor. Dokuz adım sonunda 106,51 mm ilerliyor. Engel ile ayak arasındaki en küçük açıklık 2,68 mm. Aynı yürüyüşte kaçınmayı kapatırsan sol ön ayak 7,071 saniyede engelin sınırına giriyor.

## Deneyi izle

1. [ThemyArc.html](../ThemyArc.html) dosyasını indirip tarayıcıda aç. **ARC-4 engel ve enerji deneyi** seçeneğini kullan.
2. **Basış planı ve enerji** panelinde 4. adımı seç. Sol ön ayağın hedefi 12 mm sola kayar. 6. adımda sağ ön ayağın hedefi de 12 mm sola kayar. Bu ayağın salınımı ortada 6 mm daha sola açılır.
3. Üstten görünümde sağa doğru ilerlenir. Kesikli çizgi kararı, yeşil çizgi o ayağın simülasyondaki hareketini, turuncu çember ayak yarıçapı eklenmiş sınırı gösterir. **En yakın ana git** en küçük açıklığın ölçüldüğü kareyi açar.
4. **Kaçınma kapalıyken dene** ile kesişme zamanını gör. Kaçınmayı tekrar açıp **Enerji seçimi kapalıyken dene** ile aynı iki engelde ilerlemeyi, tüketimi ve en büyük servo takip hatasını karşılaştır.
5. **Kapalı geçit** seçildiğinde üçüncü kalkışta uygun aday bulunamaz. Deney 5,687 saniyede sonlanır. **Engeli konumlandır** ile tek engelin ileri konumunu, sağ konumunu ve yarıçapını değiştirebilirsin.

## Ayak nereye basıyor?

- **Algılama.** Her kalkışta ayağın son ölçülen dünya konumu temel alınır. X ileri, Z sağ yönüdür. [Tarayıcı](../web/route.js) 72 mm ileriye uzanan bir şeritle kesişen engelleri toplar. Aralık hesaplanırken engel yarıçapına 9 mm ayak yarıçapı eklenir. Zemin yüksekliği ve eğimi simülasyondaki yüzey fonksiyonundan gelir.
- **Adaylar.** Önce orta çizgi sınanır. Açıklık veya erişim yetersizse hedef yana 4 mm aralıklarla en çok 24 mm kaydırılabilir. Salınım ortasında 0, ±6 veya ±10 mm ek yay kullanılabilir. En fazla 65 yol değerlendirilir. Yol başına 17 noktanın ilk 13’ü salınımı, son 4’ü basıştan sonra olası ileri kaymayı temsil eder. Engel uzaklığı iki nokta arasındaki doğru parçası boyunca da hesaplanır.
- **Sınırlar.** Yana hareket içeren adaylar için bacak erişiminde 2 mm pay aranır. Engel açıklığı hedefi en az 2 mm’dir. Aynı ayağın önceki kalkışından beri komut dışında kalan yanal sürüklenme 4 mm’yi aşarsa fazlanın %75’i ek paya dönüştürülür. Ek pay, ileri hareket tahmini ile önceki yanal hedef büyüklüğü toplamının sekizde biriyle ve başlangıçtaki boşlukla sınırlıdır. Bunlar bu model için seçilmiş ayarlardır.
- **Hareket.** Uygun adaylar arasında küçük yanal değişiklik, az eğim ve az yükseklik farkı tercih edilir. [Yük aktarımı](../web/traction.js) kalkışa izin verene kadar yeni yanal hareket başlamaz. İzin çıkmazsa son izinli hedef korunur. Uygun aday yoksa deneme o kalkıştan önce durur.
- **Doğrulama.** [Fizik çözücüsü](../web/rough.js) servo açıları ve gövde hareketinden ayak ucunun dünya konumunu yeniden hesaplar. Etkin ayaklar ve tüm engeller için ardışık fizik konumları arasındaki en dar açıklığı izler. Sıfır veya negatif açıklık deneyi durdurur. Planlanan açıklık ile gerçekleşen açıklık farklı olabilir.

## Metre başına enerji

[Adım seçici](../web/online.js) önce arazi hedefini bulur. [Enerji tahmini](../web/economy.js) sağlam ayakların yükü eşit paylaştığını varsayar. Her ayak için basışın başı, ortası ve sonundaki tutma gücünü hesaplar. Bir çevrimin süresini ve bir yükselişin tahmini maliyetini kullanıp sonucu aday adım uzunluğuna böler.

Uzatma en çok iki adet 3 mm’lik artışla sınırlıdır. Eğim büyüklüğü 0,4’ü aşan veya kaldırma payı tükenen adaylara uzatma yapılmaz. Bir ön bacak arızalıyken bazı uzatmalar desteği kısa süreliğine iki ayağın altına düşürdüğü için arazi hedefi korunur. Kayma, darbe ve yük uyarıları adımı hâlâ kısaltabilir. Deneydeki son üst sınır 30 mm’dir.

Sonuç tablosu fizik modelinin elektrik sayacından gelir. Üç ayaklı yürüyüş başlarken kaydedilen enerji ve gövde X konumu, koşu sonundaki değerlerden çıkarılır. Yürüyüş enerjisi net ileri mesafeye bölünür. Durdurulan koşular ve net ilerlemesi 0,001 mm’yi aşmayan yürüyüşler için J/m boş kalır. Toplam enerji arıza öncesini ve geçişi de içerir.

### Açık yolda 32 eşleştirilmiş karşılaştırma

Her koşulda yalnızca enerji seçimi değişti. İki ayarda da 32 koşunun tamamı üç çevrimde dokuz adım attı ve yürüyüş sırasında en az iki desteği korudu. Değerler koşu başına aritmetik ortalamalardır. J/m her koşu için ayrı hesaplanıp ortalandı.

| Ölçüm | Enerji seçimi kapalı | Açık |
| --- | ---: | ---: |
| Net ilerleme | 80,78 mm | 83,11 mm |
| Yürüyüş enerjisi | 20,296 J | 20,322 J |
| Toplam enerji | 25,865 J | 25,891 J |
| Metre başına enerji | 271,42 J/m | 264,93 J/m |
| En büyük servo takip hatası | 3,37° | 3,42° |

12 çiftte metre başına tüketim düştü, 20 çiftte aynı kaldı. Ortalama düşüş %2,39 oldu. Arka bacak arızalı 16 çiftte ortalama 239,68 J/m’den 226,69 J/m’ye indi. Kayma ve dış darbe net mesafeyi etkilediği için farklı sürtünme koşullarının J/m değerleri tek başına motor verimini göstermez.

### Engelli parkurlar

| İki engel, kaçınma açık | Enerji seçimi kapalı | Açık |
| --- | ---: | ---: |
| Tamamlanan adım | 9/9 | 9/9 |
| En dar açıklık | 2,27 mm | 2,68 mm |
| Net ilerleme | 98,84 mm | 106,51 mm |
| Metre başına enerji | 206,10 J/m | 192,37 J/m |
| En büyük servo takip hatası | 2,21° | 6,72° |

İki engelde adım uzadığı zaman servo takibi belirgin biçimde kötüleşti. Daha düşük J/m tek başına daha iyi motor kontrolü anlamına gelmiyor.

Engelli 14 çiftte yalnızca kaçınma ayarı değişti. Kaçınma kapalıyken 14 koşuda da bir ayak engel bölgesine girdi. Açıkken 12 geçişin hepsi dokuz adımı tamamladı. En dar açıklık dalgalı zeminde 2,15 mm oldu. Diğer iki koşuda kapalı geçit önceden saptandı. Özel parkur ile hazır tek engel örneği enine tümsekte aynı geometrinin iki ayarını tekrar eder.

## Sonuçları yeniden üret

[Deney betiği](../tools/route_compare.js) [ARC-4 profilini](../examples/arc-4.json), 1 kg gövdeyi, 4 saniyelik çevrimi, 20 ms gecikmeyi ve 42 numaralı gürültü tohumunu kullanır. İlk üç ayaklı çevrimin %27’sinde ileri yönde 0,24 N·s darbe uygulanır. Düz zeminde engebe 0, diğer yüzeylerde 12 mm’dir. Açık yolda dört arıza konumu, dört yüzey ve iki sürtünme katsayısı denenir. Engelli parkurlarda sağ arka bacak arızalıdır ve sürtünme katsayısı 0,65’tir.

[Normal zemin, μ = 0,65](../examples/route-normal.csv) · [Kaygan zemin, μ = 0,25](../examples/route-slick.csv) · [Dört yüzeyde özel engel](../examples/route-posts.csv) · [Hazır parkurlar](../examples/route-demo.csv)

Depo kökünde aşağıdaki komutlar 92 koşu kaydını yeniden oluşturup örneklerle karşılaştırır. Yalnızca depodaki kayıtları kontrol etmek için son komutu çalıştırabilirsin.

```sh
set -e
out=$(mktemp -d)
for mode in normal slick posts demo
do
  node tools/route_compare.js "$mode" > "$out/$mode.csv"
  diff -u "examples/route-$mode.csv" "$out/$mode.csv"
done
node tests/route-matrix.test.js
```

Özet CSV’de `posts` her engeli X/Z/yarıçap, `commands` her sapmayı bacak numarası/yanal hedef/ek yay olarak listeler. Uzunluklar mm’dir. Birden fazla kayıt dikey çizgiyle ayrılır. Tarayıcıdan indirilen kare bazlı CSV’de `posts_mm`, `required_gap_mm`, `planned_gap_mm` ve `actual_gap_mm` parkuru, istenen payı, tahmini ve ölçülen açıklığı verir. `estimated_j_per_m` adım seçimi sırasındaki tahmindir. `walk_j` ve `walk_j_per_m` son karede yer alır.

## Modelin sınırı

Bu deney tarayıcıdaki ARC-4 simülasyonuna özgüdür. Zemin ve engellerin konumları bilinir. Kamera veya lidar hatası modellenmez. Engeller, üzerinden atlanamayan düşey bölgeler olarak kabul edilir. Yalnızca ayak ucunun izdüşümü denetlenir. Diz ve gövde çarpışmaları, engel kuvvetleri ve durma sonrasındaki denge çözülmez. Tarama kısa bir mesafeyi kapsar. Özel bir parkurda her zaman geçiş bulacağı veya fiziksel robotta aynı açıklığı koruyacağı garanti edilmez.
