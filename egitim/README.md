# Titreşimle arıza tespiti — etkileşimli eğitim

Pistonlu motor ve yardımcı ekipmanında titreşim sinyali, FFT ve arıza imzalarını
ağır çekim 3B animasyonlarla anlatan tarayıcı tabanlı eğitim (Three.js + Canvas).

| Ders | İçerik |
|---|---|
| Küp: üç frekans | Üç sinüsün toplamı, zaman sinyali ↔ FFT, çözünürlük, vuru |
| Piston ve krank | Sıralı 4 silindir, 2. derece atalet kuvvetleri, 2× ateşleme, tekleme (½× order'lar), dengesizlik |
| Dişli kutusu | GMF = Z·f, kırık diş (GMF ± f₁ yan bantları), eksantriklik (GMF ± f₂), aşınma |
| Turbo dengesizliği | F = U·ω², 1× imzası, mil yörüngesi, eksen kaçıklığı (2×), yağ girdabı (~0,43×) |
| Alternatör rulmanı | BPFO / BPFI / BSF / FTF, darbe-rezonans, zarf (envelope) analizi |

## Çalıştırma

ES modülleri `file://` üzerinden yüklenmediği için klasörü küçük bir sunucuyla açın:

```bash
cd egitim
python -m http.server 8000
# tarayıcıda: http://localhost:8000
```

Three.js jsDelivr CDN'den yüklenir (internet bağlantısı gerekir).
Doğrudan bir derse gitmek için adrese `#kup`, `#piston`, `#disli`, `#turbo`, `#rulman` ekleyin.

Sinyaller fiziksel modellerden sentezlenir; genlikler temsilidir, frekans ilişkileri gerçek formüllerle hesaplanır.
