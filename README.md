# Pistonlu Havacılık Motorlarında Titreşimle Arıza Tespiti — 3B Etkileşimli Eğitim Sunumu

Pistonlu motorlar mühendislik ekibi için hazırlanmış, **%100 çevrimdışı (offline) çalışan**, **3B WebGL PBR mekanik animasyonlar** (`vendor/three.min.js` yerelde gömülü) ve gerçek zamanlı sinyal işleme (Radix-2 FFT & Hilbert Zarf Demodülasyonu) içeren 12 slaytlık etkileşimli eğitim paketidir.

## Hızlı Başlatma (Başka Bilgisayarda Kurulum Gerekmez!)

- **JavaScript kurulu olması gerekir mi?** **Hayır!** JavaScript ayrıca kurulan bir yazılım değildir; Chrome, Edge ve Firefox tarayıcılarının içinde dahili olarak gelir. Three.js 3B motoru da `vendor/` klasöründe yerelde bulunduğu için internet veya sunucu **gerekmez**.
- Klasörü USB/ağ ile istediğiniz bilgisayara kopyalayıp `index.html` dosyasına **çift tıklayarak** doğrudan Chrome/Edge'de açabilirsiniz.
- **3B Kamera Kontrolü:** Fareyle sürükleyerek 360° döndürün, tekerlekle yakınlaşın, çift tıklayarak kamerayı sıfırlayın.
2. İsteğe bağlı olarak bir yerel sunucu üzerinden de açılabilir:
   ```powershell
   python -m http.server 8000
   # Tarayıcıda: http://localhost:8000
   ```
3. **Sunum Kısayolları:**
   - `←` / `→` : Önceki / Sonraki slayt
   - `Boşluk (Space)` : Animasyonu oynat / duraklat
   - `F` : Tam ekran sunum modu
   - `T` : Koyu Telemetri ↔ Açık Projektör teması
   - `G` : 12 slaytlık genel bakış haritası
   - `Ctrl + P` : Statik PDF / çıktı alma (tüm slaytları temiz dizer)

## Eğitim İçeriği (12 Modül)

| Slayt | Konu | Etkileşimli Özellikler |
|---|---|---|
| **01** | Güç Aktarma Hattı Genel Bakış | Motor + Redüksiyon Dişli Kutusu (PSRU) + Pervane canlı kesit animasyonu |
| **02** | **Dayanım Testi vs. Arıza Tespiti** | Genel RMS yeşilken gizli rulman arızasını yakalayan canlı "Stetoskop vs. Deprem" demosu |
| **03** | **F-16 9g vs. Motor 80g Fiziği** | Logaritmik frekans (1 Hz–10 kHz) & g sürgüsüyle canlı $x = a/(2\pi f)^2$, hız ve saç teli (75 µm) kıyaslaması |
| **04** | Temel Sinyal İşleme Laboratuvarı | 3 frekans sentezleyici, harmonik, vuru (beat), AM yan bantlar ve Hilbert zarf geçişi |
| **05** | Pistonlu Motor 1: Yanma & Krank | 4 silindirli kesit, 1-3-4-2 ateşleme, 0.5X tekleme (misfire), 6–12 kHz vuruntu (knock), 1X balans |
| **06** | Pistonlu Motor 2: Mekanik Arızalar | Piston slap, kaymalı yatak, 0.44X oil whirl + Orbit, 0.5X supap/kam, burulma TVD, yırtık takoz |
| **07** | Redüksiyon Dişli Kutusu (PSRU) | Ayarlanabilir $Z_1, Z_2$ ve RPM; GMF, kırık diş yan bantları ($\text{GMF} \pm k f_1$), eksantriklik, aşınma, gear hammer |
| **08** | Rulmanlar & Zarf (Envelope) | BPFO, yük bölgesi modülasyonlu BPFI ($\pm 1\times$), BSF, FTF, 4 hasar evresi; Ham + FFT + Zarf yan yana |
| **09** | Pervane & İtki Sistemi | Önden + Yandan görünüm; **Gaz/Tork sürgüsüyle** kütle balansı (radyal) vs. hatve hatası (eksenel) ispatı, BPF, itki rulmanı |
| **10** | Yardımcı Ekipmanlar | Turboşarj (96k RPM, oil whirl, surge), pompa kavitasyonu (gürültü halısı), kayış/alternatör |
| **11** | Eksiksiz Arıza Teşhis Matrisi | 29 arıza tipi — alt sistem, frekans imzası ve arama filtreli başucu rehberi |
| **12** | Sensör Haritası & Vaka Sınavı | Tıklanabilir 6 sensör noktası (S1–S6), 5 adımlı teşhis akışı ve 3 test hücresi vakası |

## Neden PPTX veya Python Yerine HTML + JS?

- **PPTX'e göre:** PowerPoint içinde gerçek zamanlı 60 FPS mekanik animasyon + kullanıcı sürgüsüyle anlık FFT/Zarf hesaplama yapılamaz. Statik video/GIF gömmek etkileşimi öldürür ve dosya boyutunu şişirir. Sunumu tarayıcıda tam ekran (`F`) vermek en yüksek kaliteyi sağlar.
- **Python'a göre:** Python (Streamlit/Dash/Plotly) gerçek test verisi (.csv/.wav) analizi için harikadır, ancak canlı 60 FPS mekanik kesit animasyonlarında sunucu-tarayıcı gecikmesi yaratır ve her bilgisayarda Python ortamı kurulumu gerektirir. Saf HTML5 Canvas + JS herhangi bir bilgisayarda çift tıklamayla sıfır gecikmeyle çalışır.
