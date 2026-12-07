// Infrastructure d'intégration MongoDB
// Utilise process.env.MONGO_URI_TEST pour la connexion de test

const MONGO_URI_TEST = process.env.MONGO_URI_TEST;

// Si MONGO_URI_TEST est absent, exporte une constante booléenne
// Pour que les tests d'intégration utilisent describe.skip avec un message clair
export const MOCK_MODE = !MONGO_URI_TEST;

if (MOCK_MODE) {
  // En mode mock, on exporte juste un drapeau pour que les tests sautent
  export const connectDB = () => {
    console.log("⚠️  MONGO_URI_TEST non définie - mode mock activé");
  };

  export const closeDB = async () => {
    console.log("⚠️  Mode mock - aucune connexion MongoDB à fermer");
  };

  export const clearCollections = async () => {
    console.log("⚠️  Mode mock - aucune collection à vider");
    return;
  };
} else {
  // Mode normal : connexion réelle
  let dbConnected = false;

  export const connectDB = async () => {
    if (dbConnected) return;

    try {
      const mongoose = require("mongoose");
      await mongoose.connect(MONGO_URI_TEST);
      dbConnected = true;
      console.log("✅ Connexion MongoDB de test établie");
    } catch (err) {
      console.error("❌ Erreur de connexion MongoDB :", err.message);
      process.exit(1);
    }
  };

  export const closeDB = async () => {
    if (!dbConnected) return;

    try {
      const mongoose = require("mongoose");
      await mongoose.connection.close();
      dbConnected = false;
      console.log("🔌 Connexion MongoDB de test fermée");
    } catch (err) {
      console.error("❌ Erreur fermeture MongoDB :", err.message);
    }
  };

  export const clearCollections = async () => {
    if (!dbConnected) return;

    try {
      const mongoose = require("mongoose");
      const collections = mongoose.connection.collections;

      for (const key of Object.keys(collections)) {
        await collections[key].deleteMany({});
      }
      console.log("🧹 Collections nettoyées");
    } catch (err) {
      console.error("❌ Erreur nettoyage collections :", err.message);
    }
  };
}