# La glissade de Manon

Un petit jeu de luge jouable dans le navigateur. Personnalise la couleur de la planche, puis aide Manon à éviter les rochers le plus longtemps possible.

## Jouer

Ouvre `index.html` dans un navigateur récent, ou lance un serveur local dans ce dossier :

```sh
python -m http.server 8000
```

Puis visite <http://localhost:8000>.

- Clique sur **Allons glisser avec Manon** et attends le décompte.
- Dirige la luge avec les flèches gauche/droite ou les touches **A** et **D**. Sur mobile, utilise les boutons à l'écran.
- Le chronomètre s'arrête lorsque Manon percute un rocher.
- Toutes les 10 secondes, la pente accélère et les rochers apparaissent plus souvent, jusqu'au niveau maximal.
- Après 60 secondes, Manon descend de sa luge et affronte Antoine : évite les bijoux, puis appuie sur **Espace** (ou le bouton à l'écran) pour crier « Glissade ! ». Trois bijoux touchés mettent fin au combat; cinq cris vainquent Antoine.
