# ThemyArc • Çevrimdışı C# testleri

Bu klasör .NET 8 SDK ile çalışır. Unity kurulumu gerekmez. Proje aynı depodaki Unity C# kaynaklarını doğrudan derler. NuGet kaynağı kullanılmaz. SDK ve net8.0 hedef dosyaları yerel makinede kurulu olmalı.

## Çalıştırma

Depo kökünden aşağıdaki komutları sırayla çalıştır.

```sh
cd tests/dotnet
dotnet run
dotnet run -p:WithEditor=true
```

Her iki komut da hatasız bittiğinde çıkış kodu 0 olur. Bir doğrulama başarısız olursa program hata vererek durur. İkinci komut ayrıca `UNITY_EDITOR` dalını derler ve menüyle çağrılan denetimleri çalıştırır.

Node.js 18 veya üzeri kuruluysa aynı klasörde `node compare.js` komutuyla tarayıcı ve Unity C# hesaplarını karşılaştır. Betik altı örnek profilin her biri için CSV'deki 401 fazı iki çözücüye de gönderir. Toplam 10.827 pozda basış ve erişim durumlarının aynı olması gerekir. Ayak konumunda 0,001 mm, eklem açısında 0,00001 radyan ve eklem momentinde 0,00001 N·m altındaki sayısal farklar kabul edilir. Aynı pozda her iki çözücüye de +Y yönünde 9,81 N ve bacak tarafına göre +X ekseninde +4,5 veya −3,75 N test kuvveti uygulanır. Bu değerler yalnızca çözücüleri sınamak için seçilmiştir.

## Kontrol edilenler

- İki grup düzeninde 1, 2, 4 ve 8 bacak, dalga düzeninde 4 ve 8 bacak kullanılır. Her yapılandırmada 10.001 faz örneği, toplam 270.027 bacak pozu sınanır. Her pozda erişim, bağlantı boyları, ayak yüksekliği ve ileri kinematik karşılaştırılır. Radyal eklemlerde yatay dönüş de doğrulanır.
- Dalga düzeninde ilk temas sırası dört bacakta 1 → 3 → 4 → 2, sekiz bacakta 1 → 3 → 5 → 7 → 8 → 6 → 4 → 2 olur. Basış oranı sırasıyla %75 ve %87,5 seçildiğinde her faz örneğinde tek bir ayak salınımdadır.
- `ThemyArc/1` örnekleri önceki zamanlamayı korur. `ThemyArc/2` şemasında `gait` alanı zorunludur. `paired` tüm modellerde, `wave` yalnızca 4 veya 8 bacakta geçerlidir.
- 130 mm üst kol ve 90 mm alt kol için 800 ek poz. Geçerli profil, alt/üst sınırlar, tanımsız ve sonsuz sayılar kontrol edilir.
- İkinci komut ek olarak sahne kurulumundan önceki JSON doğrulamasını ve editör menüsündeki ileri kinematik testini yürütür. Test dosyası derleme klasöründe geçici olarak oluşturulur ve silinir.

## Statik yük deneyi

**Game → Statik yük** paneli gövde kütlesi ve her bir eklem için ortak bir tork sınırı alır. Ayaklara varsayımsal olarak dağıtılan düşey kuvvet `kütle × 9,81 / basan ayak sayısı` olur. Gövdeye göre yatayda ileri +X, düşeyde yukarı +Y seçildi. `ThemyArcLoads.Torques`, eklemlerdeki işaretli dış yük momentini `JᵀF` ile hesaplar. Panelin gösterdiği büyüklük, basan ayakların tüm eklemleri arasında o anki en büyük mutlak momenttir. Birim N·m.

Tek bacakta ilk ölçülerle faz 0,30 ve kütle 1 kg seçilirse ayak kalçanın tam altındadır. Düşey kuvvet kalçada moment oluşturmaz. Diz eksenine yatay uzaklık 60 mm olduğundan gereken karşı momentin büyüklüğü `9,81 × 0,060 = 0,5886 N·m` olur. Erişilemeyen hedef, zemin altında diz veya temassız faz varsa panel tork yerine gerekçeyi gösterir.

`LoadTests.cs` düşey ve yatay kuvvetleri, hatalı pozları, kütle ve yer çekimiyle orantıyı ve en yüksek momentin doğru bacaktan alınmasını sınar. Depo kökünde `node tests/loads.test.js` ayrıca ayak konumlarını ileri kinematikle yeniden kurar. Eklemleri ayrı ayrı +0,00001 ve −0,00001 radyan döndürüp sanal işin merkezi farkıyla 65.448 momenti denetler.

Statik tahminde bağlantıların kütlesi, gövde moment dengesi, sürtünme, atalet ve darbeler hesaba katılmaz. Tork sınırı karşılaştırma içindir. Ekrandaki yürüyüşü değiştirmez.

## Sınırlar

**Bu testler Unity Editörü veya Unity Player içinde çalışmaz.** `BaseStubs.cs` ve `Stubs.cs` yalnızca gereken API yüzeyini taklit eder. Matematik işlemleri .NET ile hesaplanır, görüntüleme çağrıları etkisizdir. JSON için `System.Text.Json` kullanılır. Unity'nin kendi `JsonUtility` davranışı, sahne oluşturma, kamera, renkler, menü ve kaydırıcılar ayrıca Unity'de denenmelidir.

Sayısal fark modelin kendi içinde tutarlılığını ölçer. Mekanik doğruluk, temas, denge, güvenlik veya yük taşıma kapasitesi hakkında sonuç vermez. Bu klasörü Unity'nin `Assets` dizinine kopyalama.
