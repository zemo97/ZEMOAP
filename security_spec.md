# Spécification de Sécurité Firestore — ZEMOAP

## 1. Invariants de Sécurité & d'Intégrité des Données

1. **Isolation stricte par utilisateur (Zero Cross-Tenant Access)** : Toute lecture (`get`, `list`) ou écriture (`create`, `update`, `delete`) sous `/users/{userId}/...` exige `request.auth != null`, `request.auth.uid == userId` et `request.auth.token.email_verified == true`.
2. **Intégrité d'identité** : Tout document créé ou mis à jour doit contenir `ownerId == request.auth.uid`, et `ownerId` ainsi que `createdAt` sont immuables après création.
3. **Intégrité référentielle & Anti-orphelin** :
   - Lors de la création d'une `TransitOrder`, `StockEntry` ou `StockExit`, le champ `productId` doit référencer un document existant dans `/users/{userId}/products/{productId}` (vérifié via `exists()` ou `existsAfter()` lors des batches d'initialisation/restauration).
   - Lors d'un transfert Transit -> Entrée, `TransitOrder.transferredEntryId` ne peut passer de `""` à un ID non vide que si l'entrée correspondante existe après le batch (`existsAfter`), et `TransitOrder` transféré est verrouillé contre toute modification ultérieure (sauf annulation atomique où l'entrée liée n'existe plus après le batch).
4. **Validation stricte des clés et types (Anti-Update-Gap)** : Chaque entité possède sa fonction `isValid*()` imposant `keys().hasAll(...)`, `keys().hasOnly(...)`, bornes `.size()` sur toutes les chaînes et tableaux, formats regex sur les IDs, dates (`YYYY-MM-DD`) et codes couleur hex (`#RRGGBB`), et valeurs numériques positives/bornées.
5. **Intégrité temporelle** : `createdAt == request.time` à la création, `updatedAt == request.time` à la mise à jour.

## 2. Les 12 Payloads Malveillants ("Dirty Dozen")

1. **Lecture inter-comptes** : Utilisateur B (`uid_B`) tente `get` ou `list` sur `/users/uid_A/products`. -> `PERMISSION_DENIED`.
2. **Usurpation d'identité (`ownerId` forgé)** : Utilisateur A crée un produit dans `/users/uid_A/products/p1` avec `ownerId: "uid_B"`. -> `PERMISSION_DENIED`.
3. **Email non vérifié** : Utilisateur avec `email_verified: false` tente une écriture sur `/users/uid_A/entries/e1`. -> `PERMISSION_DENIED`.
4. **Champ fantôme (Shadow Write)** : Utilisateur A crée un produit avec une clé supplémentaire non déclarée `isAdmin: true`. -> `PERMISSION_DENIED`.
5. **Empoisonnement d'ID (1.5 Ko / caractères invalides)** : Utilisateur A tente de créer `/users/uid_A/products/bad$id!...`. -> `PERMISSION_DENIED`.
6. **Produit orphelin dans Sortie** : Utilisateur A crée une `StockExit` avec un `productId: "produit_inexistant"`. -> `PERMISSION_DENIED`.
7. **Double transfert Transit -> Entrée** : Utilisateur A tente de modifier `transferredEntryId` d'une `TransitOrder` déjà transférée (`existing().transferredEntryId != ""`) vers un autre ID. -> `PERMISSION_DENIED`.
8. **Transfert factice sans Entrée créée** : Utilisateur A met à jour `TransitOrder.transferredEntryId = "fake_entry"` sans créer `/users/uid_A/entries/fake_entry` dans le même batch. -> `PERMISSION_DENIED`.
9. **Falsification d'horodatage (`createdAt` rétrodaté)** : Utilisateur A crée une `AdSpend` avec un `createdAt` client arbitraire au lieu de `request.time`. -> `PERMISSION_DENIED`.
10. **Mutation de champ immuable (`createdAt` ou `ownerId`)** : Utilisateur A met à jour un `Product` en tentant de changer `createdAt`. -> `PERMISSION_DENIED`.
11. **Dépassement de taille / DoW (`logoDataUrl` > 180 Ko ou `chartAccents` > 4 éléments)** : Utilisateur A envoie 50 couleurs dans `chartAccents` ou un logo de 900 Ko. -> `PERMISSION_DENIED`.
12. **Quantité négative / Prix négatif** : Utilisateur A tente d'enregistrer une `StockEntry` avec `quantity: -10` ou `unitPurchasePrice: -500`. -> `PERMISSION_DENIED`.
