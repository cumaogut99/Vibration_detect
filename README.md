# Pistonlu Havacılık Motorlarında Titreşimle Arıza Tespiti — 3B Etkileşimli Eğitim Sunumu

Pistonlu motorlar mühendislik ekibi için hazırlanmış, **%100 çevrimdışı (offline) çalışan**, projektör okunabilirliğine sahip geniş tipografili, **gerçekçi 3B WebGL PBR mekanik animasyonlar** (`vendor/three.min.js` yerelde gömülü) ve gerçek zamanlı sinyal işleme (Radix-2 FFT & Hilbert Zarf Demodülasyonu) içeren **16 slaytlık** etkileşimli eğitim paketidir.

## Başka Bilgisayarda Çalıştırma (Sıfır Kurulum!)

- **JavaScript kurulu olması gerekir mi?** **Hayır!** JavaScript ayrıca kurulan bir yazılım değildir; Chrome, Edge, Firefox ve Safari tarayıcılarının içinde zaten yerleşik olarak çalışır.
- Three.js 3B motoru da `vendor/` klasöründe yerelde bulunduğu için **internet, Python, Node.js veya yerel sunucu gerekmez**.
- Klasörün tamamını kopyalayıp `index.html` dosyasına **çift tıklayarak** doğrudan tarayıcıda açabilirsiniz.
- **Kısayollar:** `←` / `→` Slayt değiştir · `Boşluk` Oynat/Duraklat · `F` Tam ekran · `T` Koyu/Açık Projektör teması · `G` 16 Slayt haritası · `Ctrl + P` PDF çıktı.

## 16 Slaytlık Eğitim İçeriği

| Slayt | Konu |
|---|---|
| **01** | 3B Güç Aktarma Hattı Genel Bakış (4-Silindir Motor + TVD + PSRU + 3-Palli Karbon Pervane) |
| **02** | **Kritik Kavram Ayrımı:** Titreşim Dayanım Testi (Sebep) vs. Titreşimle Arıza Tespiti (Stetoskop) |
| **03** | **Canlı Kanıt:** Genel RMS Yeşilken Zarf Spektrumuyla Gizli Rulman Arızasını Yakalama |
| **04** | **3B F-16 9g vs. Motor 80g Fiziği:** 0 Hz sürekli manevra vs. yüksek frekanslı mikro-salınım ($x = a/(2\pi f)^2$) |
| **05** | Temel Sinyal İşleme Laboratuvarı (3B helezon yaylı test kütlesi, 3 frekans, AM yan bant, Zarf) |
| **06** | Pistonlu Motor (1/3): 3B 4 Silindirli Motor — 0.5X Tekleme (Misfire), 6–12 kHz Vuruntu (Knock), 1X Balans |
| **07** | Pistonlu Motor (2/3): 3B Piston Slap, Kaymalı Yatak Boşluğu & 0.44X Oil Whirl + Orbit |
| **08** | Pistonlu Motor (3/3): 3B Supap/Kam (0.5X), Helezon Yaylar, Burulma Damperi (TVD) & Yırtık Motor Takozu |
| **09** | Redüksiyon Dişli Kutusu (PSRU): 3B Involüt Dişliler, GMF, Kırık Diş Yan Bantları, Eksantriklik, Gear Hammer |
| **10** | Rulmanlar & Hilbert Zarf Analizi: 3B İçbükey Kanallı Rulman Kesiti — BPFO, BPFI (±1X), BSF, FTF & 4 Evre |
| **11** | Pervane & İtki Sistemi: 3B Karbon Pervane — Kütle Balansı (Radyal) vs. Hatve Hatası (Eksenel + Tork Testi) |
| **12** | Yardımcı Ekipmanlar: 3B Çift Çarklı Turboşarj, Kavitasyon Pompası & Alternatör/Kayış |
| **13** | Eksiksiz Arıza Teşhis Matrisi: 29 Arıza Tipi (Filtrelenebilir Başucu Referansı) |
| **14** | 3B Sensör Yerleşim Haritası (S1–S6 Konumlar, Montaj & Bant Genişliği) |
| **15** | 5 Adımlı Sistematik Teşhis Akışı & Sensör Montaj Bant Genişliği Kıyaslaması |
| **16** | Test Hücresi Vaka Sınavı (4 Etkileşimli Mühendislik Vakası) |
