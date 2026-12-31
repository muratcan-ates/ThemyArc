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

Node.js 18 veya üzeri kuruluysa aynı klasörde `node compare.js` komutuyla tarayıcı ve Unity C# hesaplarını karşılaştır. Betik altı örnek profilin her biri için CSV'deki 401 fazı iki çözücüye de gönderir. Toplam 10.827 pozda basış ve erişim durumlarının aynı olması gerekir. Ayak konumunda 0,001 mm, eklem açısında 0,00001 radyan altındaki sayısal farklar kabul edilir.

## Kontrol edilenler

- İki grup düzeninde 1, 2, 4 ve 8 bacak, dalga düzeninde 4 ve 8 bacak kullanılır. Her yapılandırmada 10.001 faz örneği, toplam 270.027 bacak pozu sınanır. Her pozda erişim, bağlantı boyları, ayak yüksekliği ve ileri kinematik karşılaştırılır. Radyal eklemlerde yatay dönüş de doğrulanır.
- Dalga düzeninde ilk temas sırası dört bacakta 1 → 3 → 4 → 2, sekiz bacakta 1 → 3 → 5 → 7 → 8 → 6 → 4 → 2 olur. Basış oranı sırasıyla %75 ve %87,5 seçildiğinde her faz örneğinde tek bir ayak salınımdadır.
- `ThemyArc/1` örnekleri önceki zamanlamayı korur. `ThemyArc/2` şemasında `gait` alanı zorunludur. `paired` tüm modellerde, `wave` yalnızca 4 veya 8 bacakta geçerlidir.
- 130 mm üst kol ve 90 mm alt kol için 800 ek poz. Geçerli profil, alt/üst sınırlar, tanımsız ve sonsuz sayılar kontrol edilir.
- İkinci komut ek olarak sahne kurulumundan önceki JSON doğrulamasını ve editör menüsündeki ileri kinematik testini yürütür. Test dosyası derleme klasöründe geçici olarak oluşturulur ve silinir.

## Sınırlar

**Bu testler Unity Editörü veya Unity Player içinde çalışmaz.** `BaseStubs.cs` ve `Stubs.cs` yalnızca gereken API yüzeyini taklit eder. Matematik işlemleri .NET ile hesaplanır, görüntüleme çağrıları etkisizdir. JSON için `System.Text.Json` kullanılır. Unity'nin kendi `JsonUtility` davranışı, sahne oluşturma, kamera, renkler, menü ve kaydırıcılar ayrıca Unity'de denenmelidir.

Sayısal fark modelin kendi içinde tutarlılığını ölçer. Mekanik doğruluk, temas, denge, güvenlik veya yük taşıma kapasitesi hakkında sonuç vermez. Bu klasörü Unity'nin `Assets` dizinine kopyalama.
