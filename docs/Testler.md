# ThemyArc 0.2.0 • Doğrulama notları

## Çalıştırılan kontroller

| Alan | Deney | Sonuç |
| --- | --- | --- |
| Tarayıcı kinematiği | Altı model ve yürüyüş birleşiminde 10.001’er faz, 270.027 poz | Kol uzunlukları ve açıdan konuma dönüş geçti |
| Unity C# matematiği | 270.027 poz, .NET 8 ile Unity API taklitleri | 0,001 mm sayısal tolerans içinde |
| Profil denetimi | Düzenleyici kipinde 893 doğrulama, farklı boylar ve hatalı veriler dahil | Geçti |
| Dil karşılaştırması | 6 örnek, 401 faz, 10.827 poz | Basış ve erişim aynı, en büyük fark 0,0000456 mm ve 0,00000074 rad |
| Destek alanı | 9 senaryo, kritik faz seçimi ve iki desenin CSV dökümü | 200’er örnekte temas ve alan sayıları doğrulandı |
| Nitro | 1.350 ideal uçuş ve sınır durumları | Enerji, uçuş süresi, yörünge, açı, sıfırlama ve güç tavanı geçti |
| Dosya aktarımı | 6 JSON, kesirli ölçüler, hatalı içerik, 64 KiB üstünde dosya, yerel WebM | Geçersiz profil ayarları değiştirmedi. Kare hızı değiştiğinde yalnızca video işaretleri temizlendi |
| Arayüz | Chromium, 320 / 390 / 785 / 820 / 990 / 1320 piksel | Dört model, kamera, profil aktarımı, CSV ve enerji hesabı geçti |
| Görüntü | WebGL ve WebGL kapalıyken Canvas görünümü | İki yöntem de açıldı |
| Baskı | Altı STL, altı STEP | Kapalı ağlar, dış ölçüler, delik sayısı ve hacimler denetlendi |
| Kâğıt | Beş A4 sayfası, 50 mm çizgi ve iki şerit | PDF geometrisi doğrulandı |

**Yapılmayan doğrulama** Unity Editörü, Unity'nin JsonUtility ayrıştırıcısı, fiziksel montaj, baskı toleransları, motorlar, yürüme dengesi, sıçrama ve iniş yükleri test edilmedi. Sayısal tolerans, gerçek konumlama hassasiyeti anlamına gelmez.

## Yeniden çalıştırma

Komutlar depo kökünden çalıştırılır. Tarayıcıda yalnızca bitmiş HTML dosyasını açmak için bu araçlara gerek yoktur.

~~~sh
python3 web/build.py --check
node tests/motion.test.js
node tests/profiles.test.js
node tests/launch.test.js
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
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
