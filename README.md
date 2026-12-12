# Portfolio — Komla André ZAMI

Site statique (HTML / CSS / JS, sans framework ni build) : portfolio d'ingénieur cybersécurité orienté IAM, Active Directory et sécurité Azure.

## Structure

```
portfolio-komla-andre-zami/
├── index.html                 # page d'accueil (hero, labs, expérience, compétences, certifications, formation, autres projets, contact)
├── labs/                      # une page par repo de lab (8) : identite-hybride, ad-iam-pam, entra-id-iam, zero-trust-azure, key-vault, devsecops, terraform-security, vpn-fortigate
├── en/                        # version anglaise : en/index.html et en/labs/*.html
├── assets/
│   ├── css/style.css          # thème (variables en haut du fichier)
│   ├── js/main.js             # menu mobile, terminal du hero, schéma animé, compteurs, frise, sommaire des labs, visionneuse, copie de l'e-mail
│   ├── img/portrait.jpg|.webp # photo de profil
│   ├── img/labs/<lab>/        # captures des labs (WebP)
│   ├── img/sites/             # captures de DARKBOX et Wakil, photos de Smart Trash (WebP)
│   ├── img/og.jpg             # aperçu pour les partages (LinkedIn, WhatsApp)
│   ├── img/certs/             # aperçus des certificats et badges (WebP)
│   ├── certs/                 # les 10 PDF des 6 certifications retenues
│   └── cv/                    # CV_ZAMI_Andre_PFE_Cybersecurite.pdf (FR) et CV_ZAMI_Andre_PFE_Cybersecurity_EN.pdf (EN)
├── 404.html                   # page d'erreur (GitHub Pages)
├── robots.txt, .nojekyll       # fichiers pour l'hébergement
├── .gitignore                 # exclut les notes internes du dépôt public
├── CLAUDE.md                  # contexte pour Claude Code (non publié)
└── README.md
```

## Voir le site en local

Double-clique sur `index.html`, ou lance un petit serveur :

```bash
python -m http.server 8000
# puis http://localhost:8000
```

En ouvrant directement `index.html`, les boutons « Télécharger le CV » ouvrent le PDF au lieu de l'enregistrer : les navigateurs ignorent le téléchargement pour les fichiers locaux. Avec le petit serveur, et une fois le site en ligne, le téléchargement fonctionne.

## Mettre en ligne sur ton nom de domaine (GitHub Pages, hébergement gratuit)

1. **Dépôt** : dans GitHub Desktop, crée un dépôt public (par exemple `portfolio`) à partir de ce dossier, puis Commit et Push. `CLAUDE.md` et `A-COMPLETER.md` restent en local grâce au `.gitignore`.
2. **Activer Pages** : sur GitHub, Settings › Pages › Source : branche `main`, dossier `/ (root)`.
3. **DNS chez ton registraire** (là où tu achètes le domaine) :
   - domaine nu (`exemple.com`) : quatre enregistrements **A** vers `185.199.108.153`, `185.199.109.153`, `185.199.110.153` et `185.199.111.153` ;
   - sous-domaine `www` : un enregistrement **CNAME** vers `bradley0l.github.io`.
4. **Relier le domaine** : Settings › Pages › Custom domain, saisis ton domaine. GitHub ajoute un fichier `CNAME` au dépôt. Une fois le certificat émis (jusqu'à 24 h), coche **Enforce HTTPS**.
5. **Sécuriser** (recommandé) : dans les paramètres de ton compte GitHub › Pages, vérifie le domaine avec l'enregistrement TXT proposé, pour que personne d'autre ne puisse l'utiliser.
6. **Finaliser le référencement** : une fois le domaine connu, passer en adresses absolues l'image d'aperçu (`og:image`), les liens de langue (`hreflang`) et la balise `canonical`, ajouter `sitemap.xml` et sa ligne dans `robots.txt`.

## Animations

- **Ouverture** : à la première visite (une fois par onglet), le nom s'écrit lettre par lettre, un trait et le titre apparaissent, puis le voile se lève sur l'accueil. Un clic, une touche ou la molette la passent ; elle est absente si « réduire les animations » est actif ou si la page a mis plus de 1,5 s à charger.
- **Fond** : trame de points et réseau animé (nœuds, paquets qui circulent, « pings » sur les serveurs, liens vers le curseur), qui glisse en parallaxe au défilement.
- **Défilement** : fluide à la molette sur ordinateur ; liens du menu animés, indicateur qui glisse sous la section active.
- **Labs** : la bande des 7 labs défile seule en boucle (pause au survol, boutons, glisser).
- **Certifications** : aperçu incliné qui se redresse en 3D au survol, badges en éventail, PDF dans une visionneuse.
- **Langue** : le curseur du sélecteur FR/EN glisse, puis la page s'estompe avant de changer.
- **Hero** : entrée du nom en CSS pur, puis la carte PowerShell tape `Get-ADUser andre.zami` et affiche la fiche ligne par ligne (déclenchée quand la carte est visible).
- **Lab phare** : le schéma Okta → DC01 → Azure Arc → Sentinel s'allume, puis les 3 incidents passent de « Alerte levée » à leur remédiation. Bouton « Rejouer la séquence ».
- **Reste du site** : compteurs, frise qui se remplit au défilement, barre de progression dans l'en-tête, apparition douce des cartes.

Le HTML contient toujours l'état final : sans JavaScript, ou avec « réduire les animations » activé dans le système, tout s'affiche directement.

## Changer la couleur d'accent

Dans `assets/css/style.css`, variable `--accent` (turquoise `#5FD4C0` par défaut ; `#F2B33D` ambre, `#7AA2F7` bleu).
