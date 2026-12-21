# Pistonlu Uçak Motorlarında Titreşimle Arıza Tespiti — Etkileşimli Eğitim Sunumu

Pistonlu motorlar ekibi için hazırlanmış, tamamen çevrimdışı çalışan 19 slaytlık eğitim sunumu. Slaytlar 16:9 sabit sayfa düzenindedir ve ekrana göre ölçeklenir. 3B sahneler Three.js (`vendor/three.min.js`, yerel) ile, spektrum ve zarf hesapları tarayıcıda gerçek zamanlı yapılır.

## Çalıştırma

- Kurulum gerekmez. Klasörü kopyalayıp `index.html` dosyasını Chrome, Edge veya Firefox ile açın.
- İnternet, Python, Node.js veya yerel sunucu gerekmez.
- **Kısayollar:** `←` / `→` (veya PageUp / PageDown) slayt değiştir · `Home` / `End` ilk / son slayt · `Boşluk` animasyonu durdur / oynat · `F` tam ekran · `G` slayt listesi · `Ctrl + P` PDF çıktı.
- Gezinme düğmeleri fare ekranın alt kenarına götürüldüğünde görünür.

## İçerik

| Slayt | Konu |
|---|---|
| 01 | Kapak |
| 02 | Titreşim dayanım testi ile titreşimle arıza tespiti arasındaki fark |
| 03 | Genel RMS normalken zarf spektrumunda rulman hasarı |
| 04 | İvme, hız ve yer değiştirme: frekans değişirken hangisi sabit kalır (x = a/(2πf)²) |
| 05 | Zaman sinyali, FFT, yan bantlar ve zarf (tek eksende hareket eden yaylı kütle, her tahrik frekansı ayrı açılıp kapatılabilir) |
| 06 | Motor 1/3: ateşleme, tekleme (0.5X), vuruntu, krank balansı |
| 07 | Motor 2/3: piston etek çarpması, yatak boşluğu, yağ filmi girdabı |
| 08 | Motor 3/3: supap / kam mekanizması, burulma titreşimi (TVD), motor takozu |
| 09 | Redüksiyon dişli kutusu: krank 29 diş → ara dişli 31 diş → pervane 49 diş (i = 49/29), GMF ve yan bantlar |
| 10 | Rulman arıza frekansları (BPFO, BPFI, BSF, FTF) ve zarf analizi |
| 11 | Pervane: kütle balansızlığı (radyal) ile hatve hatası (eksenel) ayrımı |
| 12 | Yardımcı ekipmanlar: turboşarj, pompa kavitasyonu, kayış / alternatör |
| 13 | Titreşimle çatlak tespiti: doğal frekans kayması ve dönen şaftta nefes alan çatlak (2X) |
| 14 | Arıza teşhis matrisi (filtrelenebilir) |
| 15 | Sensör yerleşimi: eksenel ve açısal titreşimin ayrı ölçülmesi, takometre dişlisi motor ile redüktör arasında |
| 16 | Beş adımlı teşhis akışı ve montaj tipine göre bant genişliği |
| 17 | Zorluklar ve sınırlar: elektrik motorlu makinelerle karşılaştırma, bilerek arızalandırılmış parçalarla bilgi birikimi |
| 18 | Vaka çalışmaları |
| 19 | Teşekkür |

Motor su soğutmalıdır (silindir gömleği, su ceketi); hava soğutma kanatçığı yoktur. Zaman alanı grafikleri osiloskop taraması gibi soldan sağa akar.

## Dosyalar

- `index.html` — slaytlar
- `css/styles.css` — sunum düzeni
- `js/app.js` — gezinme, ölçekleme, altbilgi
- `js/dsp.js` — FFT, Hilbert zarfı, akan sinyal yardımcıları
- `js/plots.js` — grafikler
- `js/engine3d.js`, `js/mech3d.js` — 3B sahne ve mekanik parçalar
- `js/slides-part1.js` … `js/slides-part4.js` — slayt etkileşimleri

## Logo

`assets/tei-logo.svg` sunum için çizilmiş bir yaklaşık logodur. Kurumsal logo dosyası varsa aynı adla (SVG) bu dosyanın yerine koymanız yeterlidir; PNG kullanılacaksa `js/app.js` ve `index.html` içindeki `tei-logo.svg` yollarını değiştirin.
