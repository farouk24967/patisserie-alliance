// Collez ici les 2 valeurs de votre projet Supabase (voir GUIDE.txt).
// Tant qu'elles sont vides, le site fonctionne en MODE ESSAI (données sur cet appareil seulement).
// N'utilisez JAMAIS la clé "secret" ou "service_role".
window.CONFIG = {
  SUPABASE_URL: "https://bzzugzmxijyqylbzahue.supabase.co",
  SUPABASE_KEY: "sb_publishable_VYrlTjChHkEkkgDYEpYu3w_wdinftKX"   // clé "publishable" (sb_publishable_...)
};

// Informations du magasin. Une valeur vide masque l'élément sur le site.
window.SITE = {
  TELEPHONE: "0541 41 30 42",
  EMAIL: "patisserieallince1@gmail.com",
  WHATSAPP: "213541413042",    // format international sans +, ex. 213XXXXXXXXX
  FACEBOOK: "",    // lien complet de la page
  INSTAGRAM: "",
  TIKTOK: "",
  AVIS_GOOGLE: "https://search.google.com/local/writereview?placeid=ChIJLQ1yK9MleQ0R5qGHKqDUvtw", // lien "laisser un avis"
  // Horaires : 0 = dimanche ... 6 = samedi. Exemple : { 0: [["09:00","12:30"],["14:00","20:00"]], 5: [] }
  HORAIRES: null
};

// Les magasins (position Google Maps). La première position correspond au 0541 41 30 42.
window.MAGASINS = [
  { nom: "Pâtisserie Alliance 1", adresse: "adr1", tel: "0541 41 30 42", lat: 35.3014464, lng: -1.3794176, placeId: "ChIJLQ1yK9MleQ0R5qGHKqDUvtw" },
  { nom: "Pâtisserie Alliance 2", adresse: "adr2", tel: "0652 30 76 06", lat: 35.3041953, lng: -1.3597135, placeId: "ChIJ3zAdf5MveQ0RciCdeYdfcPY" }
];
