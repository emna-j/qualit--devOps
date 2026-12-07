import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

describe('Imports relatifs - casse', () => {
  test('tous les imports relatifs doivent correspondre a des fichiers suivis (casse comprise)', () => {
    const tracked = execSync('git ls-files', { encoding: 'utf8' })
      .split(/\r?\n/)
      .filter(Boolean);

    const jsFiles = tracked.filter(
      (f) =>
        f.endsWith('.js') &&
        !f.startsWith('node_modules/') &&
        !f.startsWith('coverage/')
    );

    const trackedSet = new Set(tracked.map((f) => f.replace(/\\/g, '/')));

    const erreurs = [];

    for (const fichier of jsFiles) {
      const content = fs.readFileSync(fichier, 'utf8');
      const lines = content.split(/\r?\n/);

      const regex = /(?:from\s+|import\s*\(\s*)["'](\.{1,2}\/[^"']+)["']/g;

      lines.forEach((line, index) => {
        regex.lastIndex = 0;
        let match;
        while ((match = regex.exec(line)) !== null) {
          const imp = match[1];
          const resolved = path.posix.normalize(
            path.posix.join(path.posix.dirname(fichier), imp)
          );
          if (!trackedSet.has(resolved)) {
            erreurs.push(`${fichier}:${index + 1} -> ${imp}`);
          }
        }
      });
    }

    expect(erreurs).toEqual([]);
  });
});
