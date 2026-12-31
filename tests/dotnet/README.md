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

## Kontrol edilenler

- 1, 2, 4 ve 8 bacaklı modellerde 10.001 faz örneği, toplam 150.015 bacak pozu. Her pozda erişim, bağlantı boyları, ayak yüksekliği ve ileri kinematik karşılaştırılır. Radyal eklemlerde yatay dönüş de doğrulanır.
- 130 mm üst kol ve 90 mm alt kol için 800 ek poz. Geçerli profil, alt/üst sınırlar, tanımsız ve sonsuz sayılar kontrol edilir.
- İkinci komut ek olarak sahne kurulumundan önceki JSON doğrulamasını ve editör menüsündeki ileri kinematik testini yürütür. Test dosyası derleme klasöründe geçici olarak oluşturulur ve silinir.

## Sınırlar

**Bu testler Unity Editörü veya Unity Player içinde çalışmaz.** `BaseStubs.cs` ve `Stubs.cs` yalnızca gereken API yüzeyini taklit eder. Matematik işlemleri .NET ile hesaplanır, görüntüleme çağrıları etkisizdir. JSON için `System.Text.Json` kullanılır. Unity'nin kendi `JsonUtility` davranışı, sahne oluşturma, kamera, renkler, menü ve kaydırıcılar ayrıca Unity'de denenmelidir.

Sayısal fark modelin kendi içinde tutarlılığını ölçer. Mekanik doğruluk, temas, denge, güvenlik veya yük taşıma kapasitesi hakkında sonuç vermez. Bu klasörü Unity'nin `Assets` dizinine kopyalama.
