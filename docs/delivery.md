# Livraison et vérification

## Développement

Le workspace requiert Node.js 24 LTS et pnpm 9.15.1. Le développement local et la CI utilisent les mêmes scripts et le même lockfile. Les dépendances sont installées sans scripts de cycle de vie lors des builds automatisés. Le serveur de développement écoute sur l’interface locale par défaut.

```bash
node --version
corepack enable
corepack prepare pnpm@9.15.1 --activate
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Le navigateur ouvre `http://127.0.0.1:5173`. La configuration publique sert uniquement la démonstration. La section `modules` détermine quels écrans sont disponibles et la navigation est ensuite filtrée par profil.

## Reproduire les contrôles

| Étape                                | Commande                                                                                   | Preuve                                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Analyse statique                     | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`                                         | Lint non modifiant, format uniforme et TypeScript vérifié                                                                  |
| Tests de composants et d’intégration | `pnpm test:coverage`                                                                       | Résultats Vitest et couverture LCOV/HTML                                                                                   |
| Vérifications de sécurité ciblées    | `pnpm test:security`                                                                       | Contrôles de profil, configuration, session, rendu et export                                                               |
| Inventaire des dépendances           | `pnpm audit --audit-level=moderate`                                                        | Résultat pour le lockfile réellement installé                                                                              |
| Tests navigateur                     | `pnpm exec playwright install --with-deps`, puis `pnpm test:e2e`                           | Parcours sur Chromium, Firefox et WebKit                                                                                   |
| Artefact public                      | `pnpm build`, puis `pnpm verify:dist`                                                      | Ressources relatives, configuration démo et absence de sourcemaps ou de fichiers d’environnement                           |
| Conteneur                            | `docker build --pull -t bankui-ci .`, puis `bash scripts/test-demo-container.sh bankui-ci` | Tests du serveur Go, démarrage en lecture seule et sans capacités Linux, UID non privilégié, santé, en-têtes et ressources |
| Dépendances du conteneur             | Job `Container runtime and audit`                                                          | Audit Trivy et inventaire CycloneDX                                                                                        |

En CI, Playwright exécute aussi les scénarios fonctionnels sur le bundle compilé et le routeur de livraison. Les tests de navigateur utilisent des configurations et identités synthétiques. Le rapport de couverture indique les chemins réellement exercés. Les tests d’interface et d’accessibilité automatisés complètent la revue clavier et visuelle.

## Publier la démonstration

Les workflows CI n’ont que la lecture du dépôt. Les révisions des actions sont verrouillées à des commits complets. La publication Pages ne commence qu’après la réussite du workflow CI d’un push sur `main` du dépôt. Elle vérifie que le commit est encore en tête de `main`, rebâtit et vérifie l’artefact, puis élève les permissions dans le seul job de publication. Les versions issues de pull requests n’alimentent pas Pages. [Référence GitHub sur la sécurité des workflows](https://docs.github.com/en/actions/reference/security/secure-use)

Pour publier une modification, ouvrir une pull request, examiner les résultats des jobs, fusionner le commit testé et contrôler la CI de `main` et le job de publication. Protéger `main` avec les contrôles de la matrice, l’audit des dépendances et la revue appropriée relève des réglages du dépôt.

## Exploiter le conteneur de démo

```bash
docker build --pull -t bankui-demo .
docker run --rm --read-only \
  --cap-drop=ALL --security-opt no-new-privileges -p 127.0.0.1:8080:8080 bankui-demo
curl --fail http://127.0.0.1:8080/healthz
```

Les sondes utilisent `/healthz`. Le conteneur sert le même dossier `dist` que Pages. Les deux images de compilation sont verrouillées par digest. L’image d’exécution `scratch` contient uniquement le binaire Go statique et les fichiers publics. Le serveur, ses en-têtes et ses tests sont dans `docker/`. Cette image sert les données fictives. Une version intégrée est construite et prévalidée séparément avec ses en-têtes, sa configuration, son IdP et sa passerelle.

## Diagnostiquer et revenir en arrière

- **Échec dépendances.** Vérifier l’alerte, mettre à jour le lockfile et rejouer lint, types, audit, tests et build. Conserver le seuil d’audit.
- **Échec navigateur.** Lire l’artefact de la matrice concernée, reproduire avec sa configuration et vérifier en développement puis sur le build.
- **Échec du conteneur.** Lire les logs et reprendre le script avec les mêmes digests. Examiner notamment l’UID, le système de fichiers en lecture seule et les en-têtes HTTP.
- **Échec de publication.** Vérifier le commit courant et le workflow CI de ce commit. Pour revenir en arrière, rétablir le dernier état validé dans un nouveau commit, puis laisser CI et Pages le publier. Le [guide d’incident](security-incident-playbook.md) couvre les procédures d’escalade.
