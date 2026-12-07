// Helper d'authentification pour tests d'intégration
// Utilise les modèles et config du projet

import User from "../../models/User.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

/**
 * Crée un utilisateur par rôle via le modèle User avec un mot de passe hashé bcrypt
 * @param {Object} options - Options de l'utilisateur
 * @param {string} options.email - Adresse email
 * @param {string} options.password - Mot de passe ( sera hashé )
 * @param {string} options.role - Rôle (student, company_supervisor, university_supervisor)
 * @returns {Promise<Object>} L'utilisateur créé
 */
export const createTestUser = async ({ email, password, role }) => {
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = await User.create({
    email,
    password: hashedPassword,
    role,
  });
  return newUser;
};

/**
 * Obtient un jeton JWT signé avec le process.env.JWT_SECRET de test
 * @param {Object} user - Objet utilisateur { _id, role }
 * @returns {string} JWT token signé
 */
export const signTestToken = (user) => {
  return jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET || "secret-de-test-p02",
    { expiresIn: "1h" }
  );
};