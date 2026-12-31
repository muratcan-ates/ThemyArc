# ThemyArc

**Tek bir bacak geometrisini 1, 2, 4 ve 8 bacaklı robot düzenlerinde karşılaştıran çevrimdışı hareket laboratuvarı.** Çalışma adı Themyscira ve okçunun yayı ile ayağın salınım eğrisi arasındaki benzerlikten geliyor.

## İlk deneme

1. Paketi aç ve [ThemyArc.html](ThemyArc.html) dosyasını tarayıcıda çalıştır. Sunucu veya kütüphane kurulumu gerekmiyor. GitHub kaynak kodu görünümünde dosyayı indirmek için **Download raw file** seçeneğini kullan.
2. **3B model** sekmesinde **Oynat** düğmesine bas. Görünümü sürükle, 8 ile 4 bacak arasında geçiş yap. Alt bölümdeki zaman çizelgesinden bir bacak seç. Gövde sabitken ayakların izlediği yolları görürsün.
3. **Video ölçümü** sekmesinde **Örneği yükle → Modele aktar** yolunu izle. İlk temas 10, ayrılma 28, yeni temas 40 ve hız 30 kare/sn olduğunda çevrim 1 saniye ve basış oranı %60 olur. Bu örnek sentetiktir. Yerel videolar cihazdan ayrılmaz.
4. **Unity için JSON** düğmesi seçili düzeni, ölçüleri ve zamanlamayı kaydeder. **CSV indir** seçeneği bacak başına 401 konum, açı ve erişim durumu verir. CSV dosyaları motor komutu içermez.
5. **Nitro** sekmesinde **İki süreyi karşılaştır** seçeneğine bas. Boşalma süresini ve ardından dolum süresini değiştir. Sayfanın sonunda 30°, 45° ve 60° kalkış açılarını karşılaştır.

**Tek bacak** sekmesi bağımsız bir hesaplayıcıdır. Kendi ayarları ve 4 saniyelik örnek çevrimi vardır. **Araştırma** sekmesi bilimsel kaynakları ve deney sınırlarını açıklar.

## Unity 6

Unity Hub ile [Unity](Unity) klasörünü proje olarak aç. Proje Built-in 3D için hazırlandı. Hedef sürüm 6000.0.65f1. Standart Unity modüllerini kullanır. İlk açılışta düzenleyici olağan ayar ve önbellek dosyalarını üretir.

- **Tools → ThemyArc → Demo Sahnesi Oluştur** yeni sahnede kamera, ışık ve denetleyici oluşturur. **Play** düğmesine basıp **Game** görünümüne geç. Varsayılan Unity sahnesi dört bacakla, web arayüzü sekiz bacakla başlar.
- **Tools → ThemyArc → JSON ile Demo Oluştur** menüsünden tarayıcıdan indirdiğin profili veya [sekiz bacaklı örneği](examples/arc-8.json) seç. Play'e bas. Diğer örnekler [examples](examples) klasöründe. Menü mevcut sahneyi kapatmadan önce kaydetme fırsatı verir. Oluşturulan sahneyi saklamak için ayrıca kaydet.
- **Tools → ThemyArc → Kinematiği Doğrula** varsayılan hareketi tarar. Sonucu Console penceresinde izle.
- Basit yandan görünüş için boş bir sahnede boş bir GameObject oluştur. Üzerine ThemyArcLeg ekle. Scene görünümünde 2D ve Gizmos’u aç, nesneyi seçip F tuşuna bas ve yaklaştır. Inspector’da Phase değerini sürükle.

## Parça üretimi

[Beş sayfalık kılavuz](docs/ThemyArc-01.pdf) yürüyüş gözlemini, pim denemesini, motor hesabı örneğini ve kesim şablonunu içerir. Son sayfayı A4'e %100 ölçekte yazdır. 50 mm çizgiyi cetvelle kontrol et. İlk maket iki şerit ve iki kâğıt perçiniyle çalışır.

3B baskı için önce [delik numunesini](CAD/Numune.stl) dene. Uygun çapı seçtikten sonra [CAD](CAD) klasöründen yalnızca bir kol çeşidini iki kez bas. Kolun dış ölçüleri 118 × 18 × 4 mm, eksen aralığı 100 mm. Modelin geometrisi elle hareket ettirilen deney için hazırlandı. Parçaları yük taşıma, yaylı fırlatma, insana bağlama veya motorlu kullanım için doğrulamadık.

## Modelin sınırı

Bu sürüm sabit gövdeye göre ayak konumlarından eklem açılarını hesaplar. Gerçek zemin kuvvetini, kaymayı, gövde hareketini, dinamik dengeyi, çarpışmayı, ısıyı ve malzeme dayanımını çözmez. Destek alanı görünümü, düz zemindeki noktasal temasların dışbükey zarfını kullanır. Kütle merkezi varsayımsaldır. Özellikle iki bacaklı kipte taban alanı ve bilek denetimi ayrıca modellenmelidir. İnsan kullanımına yönelik bir protez veya dış iskelet yoktur.

Nitro deneyi enerji ve güç karşılaştırmasıdır. 3B yürüyüşe kuvvet uygulamaz. İlk hedef, depolanan enerji ve salım süresinin etkisini ayrı ayrı anlamaktır.

## Kaynaklar ve doğrulama

- [Yürüyüş ve enerji modeli, araştırma kaynakları](docs/Arastirma.md)
- [Tekrar üretme ve test komutları](docs/Testler.md)
- [Unity kinematik çözücüsü](Unity/Assets/ThemyArc/ThemyArcKinematics.cs) ve [tarayıcı çözücüsü](web/motion.js)
- [C# test projesi](tests/dotnet/README.md)

## Bir sonraki deney

Tek bacakta aynı dört ayak hedefini kâğıt makette, yandan çizimde ve Unity sahnesinde karşılaştır. Sonra ölçülen kütleleri, gerçek eklem sınırlarını ve taban temasını ayrı bir fizik sahnesinde tanımla. Bu veriler olmadan motor seçimi veya fiziksel sıçrama hedefi belirlenemez.
