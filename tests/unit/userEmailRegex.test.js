import { describe, test, expect } from '@jest/globals';
import User from '../../models/User.js';

/**
 * Copie figée de l'expression utilisée avant la correction du hotspot
 * javascript:S5852 (ReDoS). Elle sert uniquement de référence pour vérifier
 * que la correction ne change pas les emails acceptés / refusés.
 */
const ANCIEN_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

/** Expression réellement câblée dans le schéma Mongoose (source de vérité). */
const regexDuSchema = () => User.schema.path('email').options.match[0];

const mesurer = (regex, valeur) => {
  const debut = process.hrtime.bigint();
  regex.test(valeur);
  return Number(process.hrtime.bigint() - debut) / 1e6; // millisecondes
};

// Temps minimal sur plusieurs passes : insensible aux pics du système.
const tempsMinimal = (regex, valeur, passes = 5) => {
  let min = Infinity;
  for (let i = 0; i < passes; i += 1) {
    min = Math.min(min, mesurer(regex, valeur));
  }
  return min;
};

const EMAILS_VALIDES = [
  'student@example.com',
  'STUDENT@EXAMPLE.COM',
  'a@b.cd',
  'x@y.io',
  'user123@example.com',
  'first.last@example.com',
  'first-last@example.com',
  'first.last-second@example.com',
  'a.b_c-d@example.co',
  'prenom.nom@univ-paris.fr',
  'nom_prenom@entreprise-xyz.org',
  'a1_b2-c3@d4-e5.fr',
  'contact@sub.domain.org',
  'user@sub-domain.example.com',
];

const EMAILS_INVALIDES = [
  '',
  'invalid-email',
  'student',
  '@example.com',
  'student@',
  'a@@b.com',
  'a@b',
  'a@b.c',
  'a b@c.com',
  ' a@b.com',
  'a@b.com ',
  '.a@b.com',
  'a.@b.com',
  'a..b@c.com',
  'a@.com',
  'a@b..com',
  'a@b.com.',
  'a@-b.com',
  'a@b-.com',
  'a+b@c.com',
  'élève@example.com',
  'user@domain.travel', // TLD de plus de 3 lettres : refusé avant comme après
];

const CORPUS = [
  ...EMAILS_VALIDES,
  ...EMAILS_INVALIDES,
  'a.b@example.com',
  'a-b@example.com',
  'a_b@example.co',
  '1@2.34',
  'A.B@C.DE',
  'a@b_c.com',
  'test@test.ttt',
  'a@b.c.d',
  'a@b.co.uk',
  'aa.bb-cc@dd.ee-ff.gg',
  'a@b.',
  'a@.b',
  '-a@b.com',
  '_a@b.com',
  'a-@b.com',
  'a_@b.com',
];

describe("expression email du modèle User (hotspot S5852)", () => {
  test("le schéma expose une RegExp de validation de l'email", () => {
    const match = User.schema.path('email').options.match;

    expect(Array.isArray(match)).toBe(true);
    expect(match[0]).toBeInstanceOf(RegExp);
    expect(typeof match[1]).toBe('string');
  });

  test("l'ambiguité [.-]?\\w+ à l'origine du ReDoS a été retirée", () => {
    const source = regexDuSchema().source;

    expect(source).not.toContain('[.-]?');
    expect(source).toBe('^\\w+([.-]\\w+)*@\\w+([.-]\\w+)*(\\.\\w{2,3})+$');
  });

  test.each(EMAILS_VALIDES)('accepte %p', (email) => {
    expect(regexDuSchema().test(email)).toBe(true);
  });

  test.each(EMAILS_INVALIDES)('refuse %p', (email) => {
    expect(regexDuSchema().test(email)).toBe(false);
  });
});

describe('équivalence ancienne / nouvelle expression', () => {
  test('le corpus représentatif est jugé à l’identique', () => {
    const divergences = CORPUS.filter(
      (email) => ANCIEN_REGEX.test(email) !== regexDuSchema().test(email)
    );

    expect(divergences).toEqual([]);
  });

  test('les combinaisons générées local@domaine sont jugées à l’identique', () => {
    const locaux = ['a', 'ab', 'a.b', 'a-b', 'a_b', 'a.b-c', '.a', 'a.', 'a..b', 'a+b'];
    const domaines = ['b.co', 'b-c.co', 'b_c.co', 'b.c.d', 'b..c', '-b.co', 'b-.co', 'b.c', 'b', '.co'];
    const divergences = [];

    for (const local of locaux) {
      for (const domaine of domaines) {
        for (const tld of ['', '.fr', '.com', '.travel', '.']) {
          const email = `${local}@${domaine}${tld}`;
          if (ANCIEN_REGEX.test(email) !== regexDuSchema().test(email)) {
            divergences.push(email);
          }
        }
      }
    }

    expect(divergences).toEqual([]);
  });
});

describe('performance : le ReDoS est neutralisé', () => {
  test("l'ancienne expression croît de façon explosive (preuve du risque)", () => {
    const court = tempsMinimal(ANCIEN_REGEX, `${'a'.repeat(20)}!`);
    const long = tempsMinimal(ANCIEN_REGEX, `${'a'.repeat(24)}!`);

    // +4 caractères => temps multiplié par ~16 (montré : > 4 de façon stable).
    expect(long / court).toBeGreaterThan(4);
  });

  test("la nouvelle expression reste sous 50 ms sur une entrée hostile", () => {
    const regex = regexDuSchema();

    for (const taille of [32, 64, 200]) {
      const entree = `${'a'.repeat(taille)}!`;
      expect(mesurer(regex, entree)).toBeLessThan(50);
      expect(regex.test(entree)).toBe(false);
    }
  });

  test('la nouvelle expression reste linéaire quand la taille double', () => {
    const regex = regexDuSchema();
    const petit = tempsMinimal(regex, `${'a'.repeat(250)}!`, 20);
    const grand = tempsMinimal(regex, `${'a'.repeat(500)}!`, 20);

    // Marge large : on vérifie l'absence de croissance exponentielle, pas la vitesse brute.
    expect(grand).toBeLessThan(Math.max(petit * 20, 5));
  });

  test('un domaine pointillé long est traité rapidement', () => {
    const regex = regexDuSchema();
    const entree = `a@${'b.'.repeat(30)}!`;

    expect(mesurer(regex, entree)).toBeLessThan(50);
    expect(regex.test(entree)).toBe(false);
  });
});
