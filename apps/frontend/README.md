# 🎨 Frontend - Café POS

Interface utilisateur professionnelle pour le système de caisse Café POS.

## 🛠️ Stack Technique

- **Next.js 16** (App Router)
- **TypeScript** - Type safety
- **Tailwind CSS 4** - Styling moderne
- **shadcn/ui** - Composants UI
- **TanStack Query** - Gestion des données et cache
- **Lucide React** - Icônes

## 📁 Structure du Projet

```
apps/frontend/
├── app/
│   ├── layout.tsx          # Layout racine avec QueryProvider
│   ├── page.tsx             # Redirection vers /tables
│   ├── tables/
│   │   └── page.tsx         # 📋 Sélection de table
│   └── pos/[orderId]/
│       └── page.tsx         # 🛒 Interface POS principale
├── components/
│   ├── ui/                  # Composants shadcn/ui
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   └── dialog.tsx
│   ├── providers/
│   │   └── query-provider.tsx
│   ├── table-card.tsx       # Carte de table (disponible/occupée)
│   ├── category-list.tsx    # Liste des catégories
│   ├── product-grid.tsx     # Grille de produits
│   ├── cart.tsx             # Panier de commande
│   └── payment-dialog.tsx   # Modal de paiement
└── lib/
    ├── types.ts             # Types TypeScript
    ├── api.ts               # Client API
    └── utils.ts             # Utilitaires (cn, etc.)
```

## 🚀 Démarrage

### 1. Installation

```bash
cd apps/frontend
pnpm install
```

### 2. Configuration

Créer `.env.local`:

```env
# URL de l'API backend
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 3. Démarrage en développement

```bash
pnpm dev
```

L'application sera disponible sur [http://localhost:3001](http://localhost:3001)

### 4. Build de production

```bash
pnpm build
pnpm start
```

## 📱 Pages et Fonctionnalités

### 1. Page Sélection de Tables (`/tables`)

- **Affichage en grille** de toutes les tables actives
- **Indicateur visuel** de statut :
  - 🟢 Vert = Table disponible
  - 🟠 Orange = Table occupée (commande en cours)
- **Clic sur une table** :
  - Si disponible → Crée une nouvelle commande
  - Si occupée → Ouvre la commande existante

### 2. Page POS (`/pos/[orderId]`)

Interface en **3 colonnes** :

#### Colonne Gauche (2/3) - Produits
- **Filtres par catégorie** (boutons tactiles)
- **Grille de produits** (2-4 colonnes responsive)
- **Clic sur produit** → Ajout au panier

#### Colonne Droite (1/3) - Panier
- **Liste des articles** avec quantité et prix
- **Contrôles** :
  - ➕ ➖ Modifier quantité
  - 🗑️ Supprimer article
- **Total dynamique** (recalculé automatiquement)
- **Actions** :
  - ❌ Annuler (annule la commande)
  - 💰 Payer (ouvre le modal de paiement)

#### En-tête
- **Nom de la table** et numéro de commande
- **Total** affiché en badge
- **Bouton retour** vers les tables

### 3. Modal de Paiement

- **Affichage du total** en grand
- **Sélection du mode de paiement** :
  - 💵 Espèces
  - 💳 Carte Bancaire
- **Validation** → Marque la commande comme payée + Impression automatique du ticket

## 🔄 Gestion des Données

### TanStack Query

Le frontend utilise **TanStack Query** pour :

- **Cache intelligent** - Évite les requêtes redondantes
- **Invalidation automatique** - Rafraîchit les données après mutations
- **Optimistic updates** - UI réactive
- **Retry automatique** - Résilience réseau

### Requêtes principales

```typescript
// Tables
useQuery(['tables'], tablesAPI.getAll)

// Catégories
useQuery(['categories'], categoriesAPI.getAll)

// Produits
useQuery(['products'], productsAPI.getAll)

// Commande
useQuery(['order', orderId], () => ordersAPI.getById(orderId), {
  refetchInterval: 2000 // Refresh toutes les 2 secondes
})
```

### Mutations

```typescript
// Ajouter un article
useMutation(ordersAPI.addLine)

// Modifier quantité
useMutation(ordersAPI.updateLine)

// Supprimer article
useMutation(ordersAPI.deleteLine)

// Payer
useMutation(ordersAPI.pay)

// Annuler
useMutation(ordersAPI.cancel)
```

## 🎨 Design System

### Couleurs (Tailwind CSS Variables)

- **Background** : Blanc (`bg-background`)
- **Foreground** : Noir (`text-foreground`)
- **Primary** : Noir (`bg-primary`)
- **Secondary** : Gris clair (`bg-secondary`)
- **Muted** : Gris moyen (`bg-muted`)
- **Destructive** : Rouge (`bg-destructive`)
- **Success** : Vert (`bg-green-500`)
- **Warning** : Jaune (`bg-yellow-500`)

### Tailles de Boutons

- `size="default"` - h-10
- `size="sm"` - h-9
- `size="lg"` - h-11
- `size="xl"` - h-14 (tactile)
- `size="icon"` - h-10 w-10

### Composants UI

Tous les composants suivent le pattern **shadcn/ui** :

- **Button** - Boutons avec variantes (default, outline, ghost, destructive)
- **Card** - Cartes avec header/content/footer
- **Badge** - Badges de statut
- **Dialog** - Modales

## 📦 Build et Déploiement

### Build de production

```bash
pnpm build
```

Génère le build optimisé dans `.next/`

### Démarrage de production

```bash
pnpm start
```

### Variables d'environnement

- **`NEXT_PUBLIC_API_URL`** - URL de l'API backend (obligatoire)

## ⚡ Optimisations

- **Images non optimisées** - Pour simplifier le déploiement
- **Static Generation** - Pages /tables et / pré-rendues
- **Server-Side Rendering** - Page /pos/[orderId] rendue à la demande
- **Code Splitting** - Chargement lazy des pages
- **Tree Shaking** - Suppression du code inutilisé

## 🔧 Dépannage

### L'API ne répond pas

Vérifier que :
1. Le backend est démarré (`cd apps/backend && pnpm start:dev`)
2. L'URL dans `.env.local` est correcte
3. Le port 3000 est accessible

### Erreur de build

```bash
# Nettoyer le cache
rm -rf .next node_modules/.cache

# Réinstaller
pnpm install

# Rebuild
pnpm build
```

### Erreur TypeScript

```bash
# Vérifier les types
pnpm tsc --noEmit
```

## 📝 Scripts Disponibles

```bash
pnpm dev        # Démarrage développement (port 3001)
pnpm build      # Build de production
pnpm start      # Démarrage production
pnpm lint       # Linter ESLint
pnpm type-check # Vérification TypeScript
```

## 🎯 Prochaines Améliorations

- [ ] Mode offline avec Service Worker
- [ ] Export PDF des commandes
- [ ] Historique des commandes
- [ ] Statistiques en temps réel
- [ ] Support multi-utilisateurs
- [ ] Mode sombre

## 📄 Licence

Propriétaire - Café POS
