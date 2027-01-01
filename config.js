// Yılbaşı etkinliğini tüm cihazlarda kapatmak için false yap.
export const NEW_YEAR = true;

// Sitenin yayındaki adresi. Oda bu bilgisayarda localhost ile açılsa da QR ve davet linkleri buraya gider;
// localhost başka telefonda açılmaz. Boşsa linkler açık olan adresi kullanır.
export const SITE = 'https://yavuzyunusoglu.github.io/LarpGames/';

// İsteğe bağlı: Firebase bağlantısını herkes için açmak istersen buraya kendi
// Firebase web yapılandırmanı yapıştır (README'de adım adım anlatılıyor).
// Boş bırakırsan site P2P ve Tek Telefon modlarıyla çalışmaya devam eder.
// Ayarlar sayfasından da (sadece o cihaz için) yapıştırabilirsin.

export const FIREBASE_CONFIG = null;

// İsteğe bağlı: P2P eşleştirmesi için kendi PeerJS sunucun. Boşsa PeerJS'in ücretsiz sunucusu kullanılır.
// Örnek: { host: 'peer.sitem.com', port: 443, path: '/', secure: true }
export const PEER_SERVER = null;

/* Örnek:
export const FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "projem.firebaseapp.com",
  databaseURL: "https://projem-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "projem",
  appId: "1:123:web:abc"
};
*/
