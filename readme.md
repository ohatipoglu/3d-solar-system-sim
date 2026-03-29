# 🌍 3D Güneş Sistemi Simülasyonu (Dünya ve Ay)

Bu proje, Dünya'nın Güneş etrafındaki ve Ay'ın Dünya etrafındaki yörünge hareketlerini **gerçek zamanlı ve 3 boyutlu** olarak modelleyen, tarayıcı tabanlı interaktif bir astronomi simülasyonudur. Bilimsel doğruluk ile görsel estetiği bir araya getirmeyi hedefler.

Tamamen **tek bir HTML dosyası** içerisinde, hiçbir harici derleme aracına (Node.js, Webpack vb.) ihtiyaç duymadan çalışacak şekilde tasarlanmıştır.

## ✨ Temel Özellikler

* **Gerçek Zamanlı ve Hızlandırılabilir Simülasyon:** Simülasyon, bilgisayarınızın gerçek saatinden (veya seçtiğiniz herhangi bir tarihten) başlar. Hız kontrolcüsü sayesinde zamanı **1x'ten 1.000.000x'e kadar** hızlandırabilirsiniz.
* **Gelişmiş HUD (Bilgi Paneli):** Ekranın üst kısmında anlık olarak şu bilgileri gösterir:
  * Gerçek zamanlı UTC ve Yerel Saat
  * Kuzey Yarımküre için geçerli **Mevsim** (Dünya'nın konumuna göre hesaplanır)
  * Doğru **Ay Evresi** (Güneş, Dünya ve Ay arasındaki açıya göre hesaplanır)
  * Anlık Dünya-Güneş ve Dünya-Ay mesafeleri.
* **İki Farklı Ölçek Modu:** * **Görsel / Eğitici Mod:** Gezegen boyutlarının ve mesafelerin rahat görülebilmesi için orantısal olarak ayarlandığı mod (Varsayılan).
  * **Gerçek Fiziksel Ölçek:** Mesafe ve yarıçapların birebir astronomik gerçekliğe (1 birim = 6371 km) göre hesaplandığı, uzayın ne kadar boş olduğunu gösteren mod.
* **Dinamik Kamera Hedefleri:** Tek tıkla kamerayı Dünya'ya, Ay'a veya Güneş'e kilitleyebilir ya da serbest kamera modunda uzayda gezinebilirsiniz.
* **Zaman Yolculuğu:** Entegre takvim ve saat seçici ile geçmişteki veya gelecekteki herhangi bir tarihe (örneğin bir tutulma anına) anında gidebilirsiniz.
* **Görsel Detaylar:** Eksen eğikliği (23.44°), bulut katmanları, atmosfer parlaması, gelgit kilidi (Tidal Lock - Ay'ın hep aynı yüzünün Dünya'ya dönük olması), Güneş koronası ve samanyolu arka planı.

## 🛠 Kullanılan Teknolojiler

* **HTML5 & CSS3:** Modern, yarı şeffaf ve duyarlı (responsive) kullanıcı arayüzü.
* **JavaScript (ES6+):** Temel astronomik matematik, yörünge hesaplamaları ve UI mantığı.
* **[Three.js](https://threejs.org/):** 3D WebGL render motoru. (Harici kütüphane olarak CDN üzerinden içe aktarılmıştır).

## 🚀 Kurulum ve Çalıştırma

Proje hiçbir paket yöneticisi (npm, yarn) gerektirmez. Ancak 3D kaplamaların (texture) dışarıdan yüklenmesi sebebiyle tarayıcıların güvenlik politikalarına (CORS) takılmamak için yerel bir sunucuda çalıştırılması tavsiye edilir.

### Yöntem 1: VS Code ile (En Kolay)
1. Proje dosyalarını bilgisayarınıza indirin.
2. `index.html` dosyasını **Visual Studio Code** ile açın.
3. Eklentiler (Extensions) bölümünden **Live Server** eklentisini kurun.
4. Sağ alt köşedeki **"Go Live"** butonuna basın veya HTML dosyasına sağ tıklayıp **"Open with Live Server"** seçeneğini seçin. Tarayıcınız otomatik olarak açılacaktır.

### Yöntem 2: Python ile (Terminal/CMD)
1. Bilgisayarınızda Python yüklüyse, `index.html` dosyasının bulunduğu klasörde bir terminal açın.
2. Şu komutu çalıştırın:
   ```bash
   python -m http.server