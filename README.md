# m3u-playlist

Playlist M3U publique pour lecteurs IPTV (VLC, TiviMate, IPTV Smarters).

Le fichier `playlist.m3u` ne garde que les flux qui répondent (test au build).

Adresse brute :

```
https://raw.githubusercontent.com/vladmir225/m3u-playlist/main/playlist.m3u
```

Chaînes gardées au dernier build : 1371, en 5 groupes.

- Côte d'Ivoire : 8
- France / francophone : 295
- Sport : 283
- Films : 452
- Séries : 333

Les flux viennent de listes publiques communautaires (iptv-org) et peuvent tomber à tout moment.
Le fichier est reconstruit à partir des listes iptv-org par GitHub Actions (`build.js`), avec déduplication par URL et test de chaque flux.
