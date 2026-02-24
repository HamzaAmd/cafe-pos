# 🖨️ Documentation - Impression de tickets

## Configuration

### 1. Trouver le nom de votre imprimante Windows

**Méthode PowerShell:**
```powershell
Get-Printer | Select-Object Name, DriverName, PortName | Format-Table
```

**Méthode GUI:**
1. Ouvrez **Paramètres Windows** > **Périphériques** > **Imprimantes et scanners**
2. Notez le nom exact de votre imprimante (ex: `POS80(2)`)

### 2. Configuration .env

Modifiez le fichier `apps/backend/.env`:

```env
# Printer Configuration
CAFE_NAME="Café Deluxe"
PRINTER_NAME="POS80(2)"  # <- Remplacez par le nom de votre imprimante
FOOTER_TEXT="Merci de votre visite !"
AUTO_PRINT_ON_PAY="true"  # true = impression automatique au paiement
```

## Endpoints

### POST /api/print/test
Imprime un ticket de test

**PowerShell:**
```powershell
curl -X POST http://localhost:3000/api/print/test `
  -H "Content-Type: application/json"
```

**Résultat attendu:**
```json
{
  "message": "Ticket de test envoyé vers POS80(2)"
}
```

### POST /api/print/ticket/:orderId
Imprime le ticket d'une commande

**PowerShell:**
```powershell
# Imprimer le ticket de la commande #1
curl -X POST http://localhost:3000/api/print/ticket/1 `
  -H "Content-Type: application/json"
```

**Résultat attendu:**
```json
{
  "message": "Ticket 20260224-0001 envoyé vers POS80(2)"
}
```

**Erreurs possibles:**
- `404` - Commande inexistante
- `400` - Commande sans lignes
- `500` - Échec d'impression (imprimante déconnectée, etc.)

## Auto-print au paiement

Lorsque `AUTO_PRINT_ON_PAY=true`, l'impression est automatiquement déclenchée lors du paiement:

```powershell
# Payer une commande (déclenche l'auto-print)
curl -X POST http://localhost:3000/api/orders/1/pay `
  -H "Content-Type: application/json" `
  -d '{\"paymentMethod\": \"cash\"}'
```

**Comportement:**
- ✅ Si l'impression réussit: log de succès dans la console
- ⚠️ Si l'impression échoue: warning dans les logs, **le paiement est quand même validé**
- L'impression se fait en arrière-plan (n'impacte pas le temps de réponse)

## Contenu du ticket

```
================================
      Café Deluxe
================================
Date: 24/02/2026 16:30:15
N° Commande: 20260224-0001
Table: Table 1
--------------------------------
Espresso
  2 x 2.50€             5.00€
Croissant
  1 x 2.00€             2.00€
--------------------------------
TOTAL:                  7.00€

   Merci de votre visite !
================================
```

## Dépannage

### L'imprimante n'imprime pas

1. **Vérifier le nom de l'imprimante:**
   ```powershell
   Get-Printer | Select-Object Name
   ```

2. **Tester l'imprimante Windows:**
   - Imprimez une page de test depuis les paramètres Windows

3. **Vérifier les logs:**
   - Regardez la console du serveur NestJS pour les erreurs d'impression

4. **Vérifier les fichiers temporaires:**
   - Les PDFs sont générés dans `apps/backend/temp/`
   - Ils sont supprimés 5 secondes après l'impression

### Désactiver l'auto-print

Dans `.env`:
```env
AUTO_PRINT_ON_PAY="false"
```

Redémarrez le serveur pour appliquer les changements.

## Architecture technique

1. **Génération PDF** avec `pdfkit`
   - Format: 80mm de large (tickets thermiques)
   - Fichier temporaire dans `temp/`

2. **Impression Windows** avec `pdf-to-printer`
   - Utilise les imprimantes installées sur Windows
   - Supporte tous les drivers Windows

3. **Nettoyage automatique**
   - Suppression des fichiers PDF temporaires après 5 secondes

## Tests complets

```powershell
# 1. Démarrer le serveur
cd apps/backend
pnpm start:dev

# 2. Tester l'impression de test
curl -X POST http://localhost:3000/api/print/test

# 3. Créer une commande
$order = curl -X POST http://localhost:3000/api/orders `
  -H "Content-Type: application/json" `
  -d '{\"tableId\": 1}' | ConvertFrom-Json

# 4. Ajouter des lignes
curl -X POST "http://localhost:3000/api/orders/$($order.id)/lines" `
  -H "Content-Type: application/json" `
  -d '{\"productId\": 1, \"qty\": 2}'

# 5. Imprimer le ticket manuellement
curl -X POST "http://localhost:3000/api/print/ticket/$($order.id)"

# 6. Payer (déclenche l'auto-print si activé)
curl -X POST "http://localhost:3000/api/orders/$($order.id)/pay" `
  -H "Content-Type: application/json" `
  -d '{\"paymentMethod\": \"cash\"}'
```

## Notes importantes

- ⚠️ L'imprimante doit être **installée et configurée** dans Windows
- ⚠️ Le serveur doit avoir les **permissions d'accès** à l'imprimante
- ✅ L'auto-print est en **best effort**: ne bloque jamais le paiement
- ✅ Les logs indiquent le succès ou l'échec de chaque impression
