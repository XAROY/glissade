# La glissade de Manon

Un petit jeu de luge jouable dans le navigateur. Personnalise la couleur de la planche, puis aide Manon à éviter les rochers le plus longtemps possible.

## Jouer

Ouvre `index.html` dans un navigateur récent, ou lance un serveur local dans ce dossier :

```sh
python -m http.server 8000
```

Puis visite <http://localhost:8000>.

- Clique sur **Allons glisser avec Manon** et attends le décompte.
- Avant la course, clique sur **Personnaliser Manon** pour modifier sa coiffure, son chapeau, ses yeux, ses vêtements ou sa barbe. L'apparence est conservée dans le navigateur.
- Dirige la luge avec les flèches gauche/droite ou les touches **A** et **D**. Sur mobile, utilise les boutons à l'écran.
- Le chronomètre s'arrête lorsque Manon percute un rocher. Le meilleur temps est conservé dans le navigateur.
- Toutes les 10 secondes, la pente accélère et les rochers apparaissent plus souvent, jusqu'au niveau maximal.
- Après 60 secondes, une fiche explique le combat contre Antoine. Quand tu es prête, démarre le combat avec **Affronter Antoine**.
- Évite les bijoux avec les flèches ou **A/D**. Antoine vise ta position et accélère ses tirs quand il faiblit. Appuie sur **Espace** (ou le bouton à l'écran) pour crier « Glissade ! » jusqu'à huit fois, avec une seconde entre les cris. Trois bijoux touchés mettent fin au combat.
- Après la victoire, continue sur la piste sans fin et bats ton record. Les effets sonores s'activent au premier clic.
- À 150 secondes, Manon fait un grand saut animé; le chronomètre et les obstacles font une courte pause, puis la descente reprend.
