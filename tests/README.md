# Tests d'Accords

Scripts Playwright qui ouvrent `app.html` (tablette et téléphone simulés) et vérifient les gestes : roue, grille, retouche, sélection, verrou de scène, menus…

```
npm i playwright && npx playwright install chromium   # une fois
pip install pillow                                     # pour la comparaison visuelle
./tests/run.sh          # tests fonctionnels
./tests/run.sh --vis    # + compare l'apparence avec tests/vis/base
./tests/run.sh --vis-ref  # refait les captures de référence (après un changement voulu)
```

Chaque test affiche `erreurs: []` quand tout va bien. Les captures produites vont dans `tests/shots/` (ignoré).
