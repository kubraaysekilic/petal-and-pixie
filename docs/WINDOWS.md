# Windows uygulaması

[Petal-and-Pixie.exe indir](https://github.com/kubraaysekilic/petal-and-pixie/raw/refs/heads/main/downloads/Petal-and-Pixie.exe)

Dosyayı Belgeler veya İndirilenler gibi yazılabilir bir klasöre kaydet ve çift tıkla. Oyun kendi penceresinde açılır. Python, Node.js, terminal veya yerel sunucu başlatmak gerekmez. Görseller ve oyun dosyaları EXE'nin içindedir; oyun içeriği internetten indirilmez.

**Sürüm 3.1:** WASD/yön tuşları veya zemine sol tık ile yürü. Tarha ya da müşteriye tıklayınca yanına gidilir ve baloncuktan işlem seçilir. Suyu soldaki göletin kıyısında doldur. E yakındaki nesneyi açar, Esc hareketi veya bitmemiş işlemi iptal eder. Panoda günde bir özel paket teslim edebilir, Defter → Gün özeti ile gelir ve harcamalarını görebilirsin. EXE, pencere ve oyun başlığı aynı lotus simgesini kullanır.

- Windows 10/11, 64 bit.
- .NET Framework 4.8 ve Microsoft Edge WebView2 Runtime kullanılır. Bu bilgisayarda WebView2 158.0.4370.45 ile açılışı doğrulandı. [Microsoft'un çalışma zamanı dağıtım notları](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution).
- Kurulum veya yönetici izni gerektirmez. Bu sürüm kod imzası olmayan bir geliştirme derlemesidir.

![Windows oyun penceresi](windows-app.jpg)

## Kayıtlar

İlk açılışta EXE'nin yanında **PetalPixie-data** klasörü oluşur. Bahçen bu klasörün `profile` bölümünde saklanır. Yeni EXE sürümünü aynı klasöre koyduğunda kayıtların korunur. Uygulamayı başka yere taşırken veri klasörünü de taşı veya oyun ayarlarından JSON yedeği al. Eski cache klasörleri kayıt değildir; uygulama güncellemesinde kullanıcı verileri silinmez.

Tarayıcı sürümü ve masaüstü uygulamasının kayıtları ayrıdır. Mevcut bahçeni taşımak için tarayıcıda **⚙ → Yedek indir**, uygulamada **⚙ → Yedeği geri yükle** yolunu kullan. Bir yedek yüklemek mevcut uygulama kaydını değiştirmeden önce onay ister.

## Kaynaktan derleme

Windows PowerShell 5.1 veya PowerShell 7 ile, depo klasöründe:

```powershell
.\desktop\build.ps1
```

Derleme Microsoft'un NuGet sunucusundan sabitlenmiş WebView2 SDK `1.0.4370.26` paketini indirir ve SHA-256 değerini doğrular. Sonraki derlemelerde `build/desktop` önbelleği kullanılır. Windows'un .NET Framework C# derleyicisiyle WinForms kabuğu oluşturulur; oyun dosyaları, iki yönetilen WebView2 kitaplığı, yerel yükleyici ve üçüncü taraf bildirimleri tek EXE'ye gömülür. Çıktı `downloads/Petal-and-Pixie.exe`, özeti `downloads/SHA256SUMS.txt` dosyasıdır.

Simge kaynağı `assets/brand/logo.png`, Windows simgesi `assets/brand/app.ico` dosyasıdır. Logoyu değiştirirsen önce `.\desktop\build-icons.ps1`, sonra `.\desktop\build.ps1` çalıştır. Pencere simgesi doğrudan EXE kaynağından okunur.

Uygulama oyun dosyalarını [WebView2 yerel içerik eşlemesi](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/working-with-local-content) ile `https://petal-pixie.local/` sanal adresinde açar. Bu adres internete giden bir site veya dinleyen HTTP sunucusu değildir. Uygulama dış adreslere yönlendirmeyi ve yeni pencereleri engeller. Oyun için kamera, mikrofon veya konum izni istenmez.

Paket ve yüklü çalışma zamanı kontrolü, ayrı bir test klasörüyle:

```powershell
Start-Process .\downloads\Petal-and-Pixie.exe -WindowStyle Hidden -Wait -ArgumentList '--data-dir C:\Temp\PetalPixie-test --verify-to C:\Temp\petal-check.txt'
```

Kontrol gömülü arşivin SHA-256 değerini, dosya sayısını, güvenli açılımını ve WebView2 çalışma zamanının bulunabildiğini doğrular. Görsel oyun testi ayrıca yapılmalıdır.

Üçüncü taraf bildirimleri `desktop/third-party` içinde ve EXE'nin kaynaklarında bulunur; uygulama ilk açılışta bunları veri klasörüne de yazar.
