# StoryParty

## Introduzione

StoryParty è un browser game dove i giocatori concorrono alla scrittura di storie.

## Regole del gioco

### Preparazione

Prima di iniziare una partita vengono scelti i seguenti parametri:
- Numero di round (min: 1, max: 100, default: numero di giocatori)
- Numero di caratteri minimi per paragrafo (min: 0, max: 1000, default: 0)
- Numero di caratteri massimi per paragrafo (min 0, max: 1000, default: 200)
- Numero di paragrafi precedenti visibili (min: 0, max: tutti, default: 2)
- Numero di secondi massimi per turno (min: 1, max: 3600, default: 120)

### Svolgimento

Nel primo turno ogni giocatore inizia scrivendo un paragrafo di una nuova storia.

Nei successivi turni ogni giocatore riceve randomicamente una storia da proseguire.

### Conclusione

Il gioco termina dopo n round.

Successivamente, tali storie vengono mostrate/lette ai giocatori, una alla volta.

## Interfaccia

Lo stile è moderno, informale e giocoso.

### Schermata Host

La pagina si compone di:
- Un campo di testo dove inserire il proprio nickname (prepopolato con un nickname random)
- Un bottone per hostare una partita (va alla schermata Lobby)

### Schermata Lobby

La pagina si compone di:
- L'elenco dei giocatori (sulla destra)
- I parametri della partita (sulla sinistra)
- Un bottone per copiare il link di invito
- Un bottone per iniziare la partita (visibile solo all'host)

### Schermata Invito

La pagina si compone di:
- Un campo di testo dove inserire il proprio nickname (prepopolato con un nickname random)
- Un bottone per partecipare alla partita (va alla schermata Lobby)

### Schermata Paragrafo

La pagina si compone di:
- Un timer con i secondi residui
- I paragrafi precedenti visibili
- Un campo di testo dove scrivere il proprio paragrafo
- Un bottone per inviare il proprio paragrafo

### Schermata Attesa

La pagina si compone di:
- Un timer con i secondi residui
- L'elenco dei giocatori che hanno inviato il proprio paragrafo
- L'elenco dei giocatori che non hanno inviato il proprio paragrafo

### Schermata Storia

La pagina si compone di:
- Una storia per intero
- Un bottone per andare alla storia successiva (visibile solo all'host)

### Schermata Riepilogo

La pagina si compone di:
- Un menù orizzontale per cambiare storia
- La storia per intero selezionata
- Un bottone per esportare la storia (formato txt)
- Un bottone per esportare tutte le storie (formato zip)

## Stack tecnologico

Sul piano tecnico l'applicazione sarà unicamente una web app Angular, senza backend.

Framework:
- Angular 22
- Angular Material 22
- Tailwind
- NgRx Signals

Librerie aggiuntive:
- Libreria per gestire il multiplayer p2p
- Libreria per gestire i file zip
