Métrique / Indicateur |	V0 (avant)	|  V1 (P10)   |  Gain / Écart | Preuve
Taille image Docker (DISK USAGE)  | 1.88 GB (pfe-naive) | 305 MB (pfe-optimise)   | -83.8 %  | docker images pfe-naive / pfe-optimise
Taille image Docker (CONTENT SIZE) | 455 MB (pfe-naive) | 71.8 MB (pfe-optimise)  | -84.2 %	 | docker images pfe-naive / pfe-optimise
Temps de redémarrage stack (down → up -d)  | N/A (exécution locale + Atlas) | ~11.5 s (mongo healthy + app up) | Persistance mongo-data validée	 | docker compose up -d + POST /api/auth/signin