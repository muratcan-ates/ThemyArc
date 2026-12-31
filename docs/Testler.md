# ThemyArc 0.1.0 • Doğrulama notları

## Çalıştırılan kontroller

| Alan | Deney | Sonuç |
| --- | --- | --- |
| Tarayıcı kinematiği | Dört düzende 10.001'er faz, toplam 150.015 poz | Kol uzunlukları ve açıdan konuma dönüş geçti |
| Unity C# matematiği | Aynı 150.015 poz, .NET 8 ile Unity API taklitleri | 0,001 mm sayısal tolerans içinde |
| Profil denetimi | Düzenleyici kipinde 858 doğrulama, farklı boylar ve hatalı veriler dahil | Geçti |
| Arayüz | Chromium, 320 / 390 / 785 / 820 / 990 / 1320 piksel | Dört model, kamera, profil aktarımı, CSV ve enerji hesabı geçti |
| Görüntü | WebGL ve WebGL kapalıyken Canvas görünümü | İki yöntem de açıldı |
| Baskı | Altı STL, altı STEP | Kapalı ağlar, dış ölçüler, delik sayısı ve hacimler denetlendi |
| Kâğıt | Beş A4 sayfası, 50 mm çizgi ve iki şerit | PDF geometrisi doğrulandı |

**Yapılmayan doğrulama** Unity Editörü, Unity'nin JsonUtility ayrıştırıcısı, fiziksel montaj, baskı toleransları, motorlar, yürüme dengesi, sıçrama ve iniş yükleri test edilmedi. Sayısal tolerans, gerçek konumlama hassasiyeti anlamına gelmez.

## Yeniden çalıştırma

Komutlar depo kökünden çalıştırılır. Tarayıcıda yalnızca bitmiş HTML dosyasını açmak için bu araçlara gerek yoktur.

~~~sh
python3 web/build.py
node tests/motion.test.js
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
~~~

Node.js 18 veya üzeri, Python 3.10 veya üzeri önerilir. Chromium zaten mevcutsa CHROMIUM_PATH ortam değişkenine çalıştırılabilir dosyanın yolunu atayabilirsin. Ekran görüntülerini almak için THEMYARC_SCREENSHOTS değişkenine var olan bir klasör ver.

[.NET 8 testlerini çalıştırmak](../tests/dotnet/README.md) için proje dosyasının bulunduğu klasörde iki komutu sırayla kullan.

~~~sh
cd tests/dotnet
dotnet run
dotnet run -p:WithEditor=true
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

Web profili yalnızca bacak sayısı, çevrim süresi, basış oranı ve geometrik ölçüleri taşır. Kamera, kütle merkezi deneyi, seçilen bacak, video ve Nitro ayarları aktarılmaz. İçe aktarma dosyası 64 KiB ile sınırlıdır. Model boyutları doğrulanır. Erişilemeyen pozların ayrıca gösterilmesi beklenir.

Çevrim CSV dosyasında ilk ve son konum aynıdır. Döngüye almak için son örneği çıkar. Tek bacak sekmesinde konumlar kalça merkezine, 3B modelde gövde altındaki zemine göredir. Düzlemsel düzenlerde yaw alanı boş bırakılır. Erişilemeyen hedeflerde kalça ve diz açısı boş olur. Çıktılar doğrudan motor sürmek için kullanılmaz.
