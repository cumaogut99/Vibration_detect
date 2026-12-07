# Titreşimle arıza tespiti — Python eğitim uygulaması

`egitim/` klasöründeki tarayıcı eğitiminin Python karşılığı: aynı beş ders, aynı fizik modelleri,
masaüstü penceresinde gerçek zamanlı 3B animasyon + canlı zaman sinyali + FFT.

| Katman | Kütüphane |
|---|---|
| 3B sahne (PBR metal malzeme, stüdyo ortam yansıması, döndürülebilir kamera) | PyVista / VTK |
| Pencere, sekmeler, kontroller, ders notları | PySide6 (ana uygulamayla aynı) |
| Zaman sinyali ve FFT (60 kare/s) | pyqtgraph |
| Sinyal üretimi, FFT, zarf (Hilbert) analizi | NumPy, SciPy |
| Video dışa aktarma | imageio + ffmpeg |

## Kurulum ve çalıştırma

```bash
pip install -r requirements.txt -r egitim_py/requirements.txt
python -m egitim_py                      # depo kök klasöründen
```

Faydalı seçenekler:

```bash
python -m egitim_py --scene rulman --set fault=ic --set mode=zarf   # doğrudan bir senaryo
python -m egitim_py --scene piston --set fault=misfire --record piston.mp4 --seconds 12 --size 1920x1080
python -m egitim_py --scene disli --shot disli.png                  # ekran görüntüsü alıp çık
```

Dersler: `kup`, `piston`, `disli`, `turbo`, `rulman`. Parametre adları her sahne dosyasındaki
`controls` listesindedir (ör. `rpm`, `fault`, `zoom`, `unb`, `mis`, `whirl`, `sev`, `mode`).

Pencerede: sürükle = döndür, tekerlek = yakınlaş, Boşluk = oynat/duraklat, FFT üzerinde fare = frekans/genlik okuma,
**Video kaydet** = pencereyi MP4 olarak kaydet (eğitim sunumları için).

## Yapı

```
egitim_py/
  app.py        pencere, döngü, kontroller, video kaydı
  engine.py     sahne ağacı (Node), PBR malzemeler, geometri üreticileri (dişli, torna profili, yay…), etiketler
  plots.py      pyqtgraph zaman/FFT grafikleri, işaretleyiciler, fareyle okuma
  dsp.py        genlik spektrumu, zarf, rezonatör
  scenes/       kup.py, piston.py, disli.py, turbo.py, rulman.py  (her biri: build / signal / animate / ders notu)
```

Yeni bir ders eklemek için `scenes/` altına aynı arayüzle bir sınıf yazıp `scenes/__init__.py` içindeki `SCENES` listesine ekleyin.

Not: Bazı sürücülerde yarı saydam parçaları bozduğu için VTK derinlik soyma (depth peeling) kullanılmıyor.
Sinyaller fiziksel modellerden sentezlenir; genlikler temsilidir, frekans ilişkileri gerçek formüllerle hesaplanır.
