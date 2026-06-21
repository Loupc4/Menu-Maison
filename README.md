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
2. Lance :

   ```sh
   docker compose up -d --build
   ```

3. C'est tout. Ouvre **`http://IP_DU_NAS`** dans le navigateur (voir [Comment y accéder](#-comment-y-accéder) ci-dessous), va sur **/register** pour créer le premier compte, puis connecte-toi.

> Aucune variable d'environnement à régler pour un usage en réseau local. Grâce à `restart: unless-stopped`, le conteneur **redémarre tout seul** après un reboot du NAS — tu ne relances jamais rien.

> 💡 Pour ne pas recompiler sur le NAS, tu peux utiliser l'image pré-construite publiée par GitHub Actions : dans `docker-compose.yml`, commente `build: .` et décommente la ligne `image: ghcr.io/loupc4/menu-maison:latest`, puis `docker compose up -d`.

### Option B — `docker run`

```sh
docker build -t menu-maison .
docker run -d \
  --name menu-maison \
  -p 80:3000 \
  -v /volume1/docker/menu-maison/data:/data \
  --restart unless-stopped \
  menu-maison
```

### Sur l'interface graphique du NAS Terramaster

Le NAS Terramaster propose une appli Docker (ou Portainer). La voie la plus simple : importer ce `docker-compose.yml` dans Portainer (« Stacks » → coller le contenu) et déployer — rien à configurer.

---

## 🌐 Comment y accéder

Le but : **taper une adresse simple dans le navigateur**, depuis l'ordi ou le téléphone sur le réseau.

- **Le plus simple** : `http://IP_DU_NAS` (ex. `http://192.168.1.50`). Comme on utilise le port 80, **pas besoin de `:3000`**.
- **Sans nom de domaine, n'importe quelle adresse locale fonctionne** (IP, ou le nom `.local` de ton NAS type `http://mon-nas.local`) — aucune config nécessaire.
- 📌 **Pour que l'adresse ne change jamais**, donne une IP fixe à ton NAS : soit dans TOS (Panneau de configuration → Réseau → IP manuelle), soit via une « réservation DHCP » dans ton box/routeur. Tu peux alors mettre l'adresse en favori une bonne fois pour toutes.

> Pourquoi c'est si simple : l'app est servie en HTTP sur ton réseau privé, donc le contrôle d'origine CSRF est désactivé et le cookie de session n'exige pas HTTPS. La sécurité reste assurée par le cookie `SameSite=Lax`. Si un jour tu exposes le site sur Internet en HTTPS, voir le tableau ci-dessous.

---

## 🔧 Variables d'environnement

En réseau local, **rien à configurer**. Les variables ci-dessous ne servent que pour des cas avancés.

| Variable          | Défaut          | Rôle |
|-------------------|-----------------|------|
| `DATABASE_URL`    | `/data/menu.db` (Docker) | Chemin du fichier SQLite |
| `PORT`            | `3000`          | Port d'écoute interne |
| `BODY_SIZE_LIMIT` | `10M`           | Taille max d'une requête (uploads) |
| `COOKIE_SECURE`   | `false`         | Mettre `true` **seulement** si servi en HTTPS |
| `ORIGIN`          | —               | URL publique exacte, **seulement** en HTTPS derrière un domaine/reverse proxy |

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
