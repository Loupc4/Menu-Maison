# 🍽️ Menu Maison

Application web auto-hébergée pour organiser la cuisine du foyer : **recettes**, **planning des repas (EDT)**, **liste de courses**, **réserve (garde-manger)** et **ustensiles/appareils** (Air Fryer, Thermomix TM7, four…).

Pensée pour tourner en **Docker sur un NAS** (Terramaster, Synology, etc.) et être utilisée à deux, depuis l'ordi ou le téléphone sur le réseau local.

---

## ✨ Fonctionnalités

- **Recettes** — créées à la main ou importées via un lien (URL source), avec ingrédients, étapes, durées, nombre de parts, image, tags, et les **ustensiles nécessaires**.
- **Planning / EDT** — calendrier par semaine, repas du **midi** et du **soir**, marquage des **jours de cuisine** 🧑‍🍳 et des **jours de courses** 🛒.
- **Liste de courses** — articles ajoutés à la main ou **générés automatiquement** depuis les repas planifiés, cochables, classés par catégorie.
- **Réserve / garde-manger** — ce qu'on a déjà à la maison, avec quantités et **dates de péremption** (alertes sur le tableau de bord).
- **Ustensiles** — inventaire des appareils possédés (pré-rempli : Air Fryer 🍟, Thermomix TM7 🌀, four, plaque, cocotte-minute…), utilisés pour filtrer/associer les recettes.
- **Multi-utilisateur** — comptes avec email + mot de passe (toi et ta copine), sessions de 30 jours.

## 🧱 Stack

SvelteKit (adapter-node) · TypeScript · SQLite via Drizzle ORM · Tailwind CSS + DaisyUI. Tout tient dans **un seul conteneur**, la base est **un seul fichier** facile à sauvegarder.

---

## 🚀 Déploiement sur NAS (Docker)

La base de données est stockée dans le dossier `./data` (monté en volume) — **c'est le seul dossier à sauvegarder**.

### Option A — via `docker compose` (recommandé)

1. Récupère le projet sur le NAS (clone git ou copie du dossier).
2. Ouvre `docker-compose.yml` et **règle la variable `ORIGIN`** sur l'adresse réelle d'accès, par ex. `http://192.168.1.50:3000` (l'IP de ton Terramaster). C'est important : sans ça, l'envoi des formulaires est bloqué.
3. Lance :

   ```sh
   docker compose up -d --build
   ```

4. Ouvre `http://IP_DU_NAS:3000`, va sur **/register** pour créer le premier compte, puis connecte-toi.

> 💡 Pour ne pas recompiler sur le NAS, tu peux utiliser l'image pré-construite publiée par GitHub Actions : dans `docker-compose.yml`, commente `build: .` et décommente la ligne `image: ghcr.io/loupc4/menu-maison:latest`, puis `docker compose up -d`.

### Option B — `docker run`

```sh
docker build -t menu-maison .
docker run -d \
  --name menu-maison \
  -p 3000:3000 \
  -e ORIGIN=http://192.168.1.50:3000 \
  -v /volume1/docker/menu-maison/data:/data \
  --restart unless-stopped \
  menu-maison
```

### Sur l'interface graphique du NAS Terramaster

Le NAS Terramaster propose une appli Docker (ou Portainer). La voie la plus simple : importer ce `docker-compose.yml` dans Portainer (« Stacks » → coller le contenu), régler `ORIGIN`, et déployer.

---

## 🔧 Variables d'environnement

| Variable          | Défaut          | Rôle |
|-------------------|-----------------|------|
| `DATABASE_URL`    | `/data/menu.db` (Docker) | Chemin du fichier SQLite |
| `ORIGIN`          | —               | **À définir en prod** : URL exacte d'accès (ex. `http://192.168.1.50:3000`) |
| `PORT`            | `3000`          | Port d'écoute |
| `BODY_SIZE_LIMIT` | `10M`           | Taille max d'une requête (uploads) |

## 💾 Sauvegarde

Toute la donnée est dans `data/menu.db` (+ fichiers `-wal`/`-shm`). Pour sauvegarder, copie le dossier `data/` (idéalement conteneur arrêté, ou via une tâche planifiée du NAS).

---

## 💻 Développement local

```sh
npm install
cp .env.example .env      # DATABASE_URL=local.db convient pour le dev
npm run db:push           # crée/migre la base locale
npm run dev               # http://localhost:5173
```

Scripts utiles : `npm run build` (build de prod), `npm run preview`, `npm run check` (types), `npm run db:studio` (explorer la base).

## 📄 Licence

Projet personnel — usage privé.
