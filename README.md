# Portfolio — Komla André ZAMI

Site statique (HTML / CSS / JS, sans framework ni build) : portfolio d'ingénieur cybersécurité orienté IAM, Active Directory et sécurité Azure.

## Structure

```
portfolio-komla-andre-zami/
├── index.html                 # page d'accueil (hero, labs et write-ups, expérience, compétences, certifications, formation, autres projets, contact)
├── labs/                      # une page par repo de lab (8) : identite-hybride, ad-iam-pam, entra-id-iam, zero-trust-azure, key-vault, devsecops, terraform-security, vpn-fortigate
├── writeups/                  # write-ups : kerberoasting, jml-powershell
├── en/                        # version anglaise : en/index.html, en/labs/*.html et en/writeups/*.html
├── assets/
│   ├── css/style.css          # thème (variables en haut du fichier)
│   ├── fonts/                 # polices Space Grotesk, Inter, IBM Plex Mono (woff2, licences OFL)
│   ├── js/boot.js             # chargé dans le <head> : classe js et voile de l'animation d'ouverture
│   ├── js/main.js             # menu mobile, terminal du hero, schéma animé, frise, sommaire des labs, visionneuse, copie de l'e-mail
│   ├── img/portrait.jpg|.webp # photo de profil
│   ├── img/labs/<lab>/        # captures des labs (WebP)
│   ├── img/sites/             # captures de Cockpit, Mailflow (données de démonstration), DARKBOX et Wakil, photos de Smart Trash (WebP)
│   ├── img/og-fr.jpg, og-en.jpg # aperçus 1200×630 pour les partages (LinkedIn, WhatsApp)
│   ├── img/certs/             # aperçus des certificats et badges (WebP)
│   ├── certs/                 # les 10 PDF des 6 certifications retenues
│   └── cv/                    # CV_ZAMI_Andre_PFE_Cybersecurite.pdf (FR) et CV_ZAMI_Andre_PFE_Cybersecurity_EN.pdf (EN)
├── 404.html                   # page d'erreur (GitHub Pages)
├── CNAME, robots.txt, sitemap.xml, .nojekyll # fichiers pour l'hébergement (domaine andrezami.com)
├── .well-known/security.txt   # contact pour signaler une vulnérabilité (RFC 9116)
├── .github/workflows/rappel-security-txt.yml # e-mail de rappel avant l'expiration de security.txt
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

## Mettre en ligne sur andrezami.com (GitHub Pages, hébergement gratuit)

1. **Dépôt** : déjà en place, dépôt privé `Bradley0l/portfolio-komla-andre-zami`. GitHub Pages ne publie un dépôt privé qu'avec GitHub Pro, gratuit avec le GitHub Student Developer Pack ; sinon, passer le dépôt en public (Settings › General › Change visibility). Dans les deux cas le site publié est public, seul le code peut rester privé. `CLAUDE.md` et `A-COMPLETER.md` restent en local grâce au `.gitignore`.
2. **Activer Pages** : sur GitHub, Settings › Pages › Source : branche `main`, dossier `/ (root)`.
3. **DNS chez Spaceship** (Domain Manager › `andrezami.com` › enregistrements DNS) : supprimer d'abord les enregistrements par défaut (page de parking) sur `@` et `www`, puis ajouter :
   - domaine nu (`@`) : quatre enregistrements **A** vers `185.199.108.153`, `185.199.109.153`, `185.199.110.153` et `185.199.111.153` ;
   - domaine nu (`@`), pour IPv6 : quatre enregistrements **AAAA** vers `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153` et `2606:50c0:8003::153` ;
   - sous-domaine `www` : un enregistrement **CNAME** vers `bradley0l.github.io`.
4. **Relier le domaine** : Settings › Pages › Custom domain, saisir `andrezami.com` (le fichier `CNAME` est déjà dans le dépôt). Une fois le certificat émis (jusqu'à 24 h), cocher **Enforce HTTPS**. `www.andrezami.com` redirige alors vers `andrezami.com`.
5. **Sécuriser** (recommandé) : dans les paramètres de ton compte GitHub › Pages, vérifie le domaine avec l'enregistrement TXT proposé, pour que personne d'autre ne puisse l'utiliser.
6. **Référencement** : déjà prêt dans le code (balises `canonical`, liens de langue et images d'aperçu en adresses absolues, `sitemap.xml`, ligne `Canonical:` de `security.txt`). Une fois le site en ligne : ajouter `andrezami.com` dans Google Search Console et y soumettre `sitemap.xml` ; vérifier l'aperçu LinkedIn avec le Post Inspector (linkedin.com/post-inspector).

## Animations

- **Ouverture** : à la première visite (une fois par onglet), le nom s'écrit lettre par lettre, un trait et le titre apparaissent, puis le voile se lève sur l'accueil. Un clic, une touche ou la molette la passent ; elle est absente si « réduire les animations » est actif ou si l'écran d'attente est déjà affiché depuis plus de 3 s (réseau très lent).
- **Fond** : trame de points et réseau animé (nœuds, paquets qui circulent, « pings » sur les serveurs, liens vers le curseur), qui glisse en parallaxe au défilement.
- **Défilement** : fluide à la molette sur ordinateur ; liens du menu animés, indicateur qui glisse sous la section active.
- **Labs** : la bande des 7 labs défile seule en boucle (pause au survol, boutons, glisser).
- **Certifications** : cartes verticales dans une bande qui défile seule, comme les labs ; aperçu incliné qui se redresse en 3D au survol (à la souris), badges en éventail. Chaque certificat s'affiche en grand dans le site, au-dessus de la page grisée et floutée, en image nette (`assets/img/certs/hd/`). Pour le CCNA et Fortinet, « Voir les 3 certificats » ouvre une fenêtre avec les certificats en vignettes.
- **Bandes** : boucle sans fin dans les deux sens, au doigt (avec élan) ou à la souris ; elles reprennent seules après un temps d'arrêt et ne tournent pas hors de l'écran.
- **Langue** : le curseur du sélecteur FR/EN glisse, puis la page s'estompe avant de changer.
- **Hero** : entrée du nom en CSS pur, puis la carte PowerShell tape `Get-ADUser andre.zami` et affiche la fiche ligne par ligne (déclenchée quand la carte est visible).
- **Lab phare** : le schéma Okta → DC01 → Azure Arc → Sentinel s'allume, puis les 3 incidents passent de « Alerte levée » à leur remédiation. Bouton « Rejouer la séquence ».
- **Reste du site** : frise qui se remplit au défilement, barre de progression dans l'en-tête, apparition douce des cartes.

Le HTML contient toujours l'état final : sans JavaScript, ou avec « réduire les animations » activé dans le système, tout s'affiche directement.

## Sécurité du site

- **CSP** : chaque page déclare une politique de sécurité du contenu (`<meta http-equiv="Content-Security-Policy">`) qui n'autorise que les ressources du site lui-même : aucun script ni style en ligne, aucun objet, aucun formulaire. Une ressource externe ajoutée plus tard (police, image, vidéo) sera bloquée tant qu'elle n'est pas ajoutée à la politique.
- **Polices hébergées sur le site** (`assets/fonts/`) : aucune requête vers Google Fonts, donc aucune adresse IP de visiteur transmise à un tiers.
- **security.txt** (`/.well-known/security.txt`) : indique où signaler une vulnérabilité. Renouveler la date `Expires` avant le 30 novembre 2027 : une tâche GitHub Actions vérifie la date chaque lundi et, à moins de 30 jours, ouvre une issue et échoue, ce qui déclenche un e-mail de GitHub.
- Limite : GitHub Pages ne permet pas d'ajouter des en-têtes HTTP. La protection contre l'intégration du site dans une autre page (`frame-ancestors`) n'est donc pas possible.

## Changer la couleur d'accent

Dans `assets/css/style.css`, variable `--accent` (turquoise `#5FD4C0` par défaut ; `#F2B33D` ambre, `#7AA2F7` bleu).
