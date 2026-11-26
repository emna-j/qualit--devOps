import multer from "multer";
import path from "path";

// -----------------------------
// 1) Storage : où enregistrer ?
// -----------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "storage/uploads"); // dossier où on stocke les fichiers
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}_${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

// -------------------------------------
// 2) File Filter : n’accepter que PDF/Word
// -------------------------------------
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return cb(
      new Error("Seuls les fichiers PDF ou Word sont autorisés"),
      false
    );
  }

  cb(null, true);
};

// -----------------------------
// 3) Limits : taille max
// -----------------------------
const limits = {
  fileSize: 10 * 1024 * 1024, // max 10 MB
};

// -----------------------------
// 4) Export Multer
// -----------------------------
const upload = multer({
  storage,
  fileFilter,
  limits,
});

export default upload;
