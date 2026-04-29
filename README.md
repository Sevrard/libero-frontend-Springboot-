# Libero Frontend - Angular App

![Angular](https://img.shields.io/badge/Angular-21-red)
![UI](https://img.shields.io/badge/UI-Tailwind%20v4-06B6D4)
![Calendar](https://img.shields.io/badge/Calendar-FullCalendar-3B82F6)
![Status](https://img.shields.io/badge/Status-Demo%20Ready-success)


Frontend Angular du projet Libero.  
Version orientee demo, connectee par defaut au backend Spring (`backend2`) via proxy `/api`.

- 🔗 **Demo live** : [https://libero.sevrard.fr](https://libero.sevrard.fr)
- 🔗 **Backend repo** : [https://github.com/Sevrard/libero-backend-Springboot](https://github.com/Sevrard/libero-backend-Springboot)

![Aperçu de l'application](./liberoFront.png)

## Sommaire

- [Points forts](#points-forts)
- [Stack](#stack)
- [Demarrage rapide](#demarrage-rapide)
- [Configuration API](#configuration-api)
- [Scripts npm](#scripts-npm)
- [Build production](#build-production)
- [Publication GitHub](#publication-github)

## Points forts

- Angular en standalone components
- Dashboard metier (patients, rendez-vous, recap)
- Gestion des motifs RDV/SMS et templates
- Agenda hebdo avec FullCalendar
- Flux auth complet (login/register/refresh/logout)
- Compatible backend Spring (`backend2`) en standard

## Stack

- Angular 21
- TypeScript 5.9
- Tailwind CSS v4
- FullCalendar (`@fullcalendar/angular`, `@fullcalendar/timegrid`, `@fullcalendar/interaction`)
- RxJS

## Demarrage rapide

### 1) Installer les dependances

```bash
cd frontend
npm install
```

### 2) Demarrer en mode Spring (defaut)

```bash
npm start
```

L'app est dispo sur [http://localhost:4200](http://localhost:4200).

## Configuration API

Le frontend passe par un proxy Angular et cible `/api`.

- `npm start` / `npm run start:spring` -> proxy vers `http://localhost:8081`

Fichiers utiles:

- `proxy.spring.conf.json`
- `src/environments/environment.spring.ts`
- `src/app/core/api-url.ts`

## Scripts npm

- `npm start` : lance le front avec backend Spring
- `npm run start:spring` : idem explicite
- `npm run build` : build standard
- `npm run build:prod` : build production
- `npm run serve:prod` : build prod + serveur statique local
- `npm test` : tests unitaires Angular

## Build production

```bash
cd frontend
npm run build:prod
```

Sortie generee dans `dist/frontend/browser`.

## Publication GitHub

Le dossier est pret pour publication:

- `node_modules/` ignore
- `dist/` ignore
- caches Angular ignores
- aucun `.env` requis pour le fonctionnement standard

Checklist avant push:

1. verifier que le build passe
2. verifier que `node_modules` et `dist` ne sont pas trackes

```bash
cd frontend
npm run build
```

Publier en repo dedie:

```bash
cd frontend
git init
git add .
git commit -m "Initial demo release: Libero frontend"
git branch -M main
git remote add origin <TON_URL_GITHUB_FRONTEND.git>
git push -u origin main
```
