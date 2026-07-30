# StoryParty

## Introduzione

StoryParty è un browser game multiplayer dove i giocatori concorrono alla scrittura di storie: ognuno ne inizia una e, round dopo round, prosegue quelle degli altri. Al termine, le storie vengono lette tutti insieme e possono essere esportate.

## Regole del gioco

### Preparazione

Un giocatore (l'host) crea la partita e condivide il link di invito con gli altri. L'host partecipa alla partita come qualunque altro giocatore.

- Numero di giocatori: minimo 2, massimo 16.
- Non è possibile unirsi a una partita già iniziata né a una lobby piena: in entrambi i casi il link di invito mostra un messaggio di errore (vedi Schermata Invito). È l'host, autoritativo, ad accettare o rifiutare ogni ingresso: questo risolve anche eventuali corse sull'ultimo posto libero.

Prima di iniziare l'host imposta i seguenti parametri, visibili a tutti in lobby e sincronizzati in tempo reale:

- Numero di round (min: 1, max: 100, default: numero di giocatori)
- Numero di caratteri minimi per paragrafo (min: 0, max: 1000, default: 0)
- Numero di caratteri massimi per paragrafo (min: 1, max: 1000, default: 200)
- Numero di paragrafi precedenti visibili (min: 0, max: tutti, default: 2)
- Numero di secondi massimi per turno (min: 1, max: 3600, default: 120)

Vincoli e precisazioni:
- Il numero di caratteri massimi non può essere inferiore al numero di caratteri minimi.
- Finché l'host non modifica manualmente il numero di round, il default segue il numero di giocatori presenti in lobby.
- «Paragrafi precedenti visibili» è un campo numerico affiancato da un'opzione dedicata «tutti»; internamente «tutti» equivale a nessun limite.

### Svolgimento

La partita si svolge in *R* round, con *N* giocatori. In ogni round ogni giocatore connesso riceve esattamente una storia su cui scrivere, e ogni storia riceve al più un paragrafo.

**Round 1** — Ogni giocatore inizia una nuova storia scrivendone il primo paragrafo. Le storie sono quindi *N*, tante quante i giocatori. Ogni storia si intitola «La storia di {nickname}», dal giocatore che l'ha iniziata (il titolo è mostrato a ciascun giocatore nella propria lingua).

**Round successivi** — Ogni giocatore riceve randomicamente una storia da proseguire, con questi vincoli:
- mai la storia che gli è stata assegnata nel round precedente;
- finché il round corrente è ≤ *N*, mai due volte la stessa storia.

Implementazione suggerita: a inizio partita i giocatori vengono disposti in un ordine circolare casuale; al round *r* il giocatore in posizione *i* prosegue la storia iniziata dal giocatore in posizione *(i + r − 1) mod N* (dove *N* è il numero di giocatori, non il numero di round). Questo soddisfa entrambi i vincoli.

**Scrittura del paragrafo** — Durante il turno ogni giocatore vede il titolo della storia assegnata e i suoi ultimi *k* paragrafi (parametro «paragrafi precedenti visibili»; se la storia ne ha meno di *k*, tutti quelli disponibili). Se la storia non ha ancora alcun paragrafo — al round 1, o perché ha saltato tutti i turni precedenti — compare al suo posto un invito a iniziare una nuova storia.

**Timer** — L'host è l'unica autorità sul tempo: a inizio round comunica la scadenza a tutti; i countdown mostrati dai client sono indicativi. Allo scadere del proprio countdown ogni client auto-invia il testo presente nel campo, anche se sotto il minimo di caratteri. Dopo la propria scadenza l'host attende una finestra di grazia di 3 secondi: i paragrafi non ricevuti entro quel termine valgono come vuoti.

**Invio** —
- Il bottone di invio è abilitato solo se il testo raggiunge il minimo di caratteri. Con minimo 0 è quindi possibile inviare anche un paragrafo vuoto: equivale a scegliere di far saltare il turno alla storia. Il campo non permette di superare il massimo.
- Un paragrafo vuoto (invio manuale a campo vuoto con minimo 0, auto-invio a campo vuoto, mancata risposta o disconnessione) fa saltare il turno alla storia: in quel round non riceve alcun paragrafo.
- Un paragrafo ricevuto dall'host resta valido anche se il suo autore si disconnette subito dopo.
- Chi ha inviato passa alla schermata di attesa. Il round termina quando **tutti i giocatori connessi** hanno inviato (anche prima dello scadere del timer) oppure alla scadenza del timer più la finestra di grazia; il round successivo inizia subito.

### Lettura

Al termine dell'ultimo round l'host invia a tutti i giocatori le storie complete. Il criterio è per singolo client: chi ha già ricevuto le storie complete considera la partita conclusa e nessuna successiva perdita di connessione, host compreso, la termina più (vedi Disconnessioni).

Tutti i client passano automaticamente alla schermata Storia della prima storia, con nessun paragrafo rivelato (solo il titolo). Le storie vengono lette una alla volta, in modo sincronizzato su tutti gli schermi, nell'ordine di ingresso in lobby dei giocatori che le hanno iniziate (al momento dell'avvio della partita, comprese le storie dei giocatori poi disconnessi). Solo l'host controlla l'avanzamento:

- ogni click su «Prossimo paragrafo» rivela il paragrafo successivo (effetto "lettura ad alta voce");
- ogni paragrafo mostra il nickname del suo autore;
- rivelati tutti i paragrafi, il bottone diventa «Prossima storia» (o «Vai al riepilogo» sull'ultima storia);
- una storia rimasta senza paragrafi mostra il messaggio «Questa storia è rimasta senza paragrafi» e il bottone è direttamente «Prossima storia»;
- dopo l'ultima storia, tutti i giocatori passano alla schermata di riepilogo.

### Riepilogo ed esportazione

Tutti i giocatori accedono al riepilogo, dove possono rileggere ogni storia ed esportare:
- la singola storia in formato .txt — file «{titolo}.txt» (nome sanificato dai caratteri non ammessi nei nomi file). Formato: il titolo sulla prima riga; poi, per ogni paragrafo, una riga vuota, una riga con «{nickname}:» e il testo del paragrafo. Una storia senza paragrafi si esporta con il solo titolo;
- tutte le storie in un archivio «storyparty.zip» contenente i singoli file .txt.

### Disconnessioni e casi particolari

- È sempre l'host, autoritativo, a dichiarare disconnesso un giocatore (evento peer-leave) e a propagarlo nello stato.
- Se un giocatore si disconnette a partita in corso, la partita continua senza di lui: la sua posizione nella rotazione resta, e le storie che gli vengono assegnate saltano il turno. Se si disconnette a metà round senza aver inviato, la storia assegnatagli salta immediatamente il turno e il round può chiudersi subito se tutti gli altri hanno già inviato.
- Nella schermata di attesa i giocatori disconnessi compaiono marcati come «disconnessi».
- Ricaricare la pagina equivale a disconnettersi: non è prevista riconnessione. Qualunque route aperta senza uno stato di partita attivo (refresh, deep-link) reindirizza alla Schermata Host, a eccezione dei link di invito `#/join/{roomId}`.
- Per un client che non ha ancora ricevuto le storie complete, la perdita del collegamento con l'host equivale alla fine della partita: viene avvisato («Connessione persa: la partita è terminata») e riportato alla Schermata Host. Un guest non può distinguere la caduta dell'host dalla propria: il trattamento è lo stesso.
- Un client che ha già ricevuto le storie complete (fase di lettura e oltre) gestisce invece qualunque successiva perdita di collegamento — host compreso — passando direttamente alla schermata di riepilogo, che funziona su dati locali.
- Se un giocatore si disconnette dalla lobby, viene semplicemente rimosso dall'elenco.
- Nickname duplicati: a chi entra in lobby con un nickname già in uso viene aggiunto un suffisso numerico (es. «Marco (2)»).

## Interfaccia

Lo stile è moderno, informale e giocoso. L'interfaccia è disponibile in italiano e inglese: di default la lingua segue quella del browser, con un selettore (visibile su ogni schermata) per cambiarla; la scelta è salvata in locale. I testi scritti dai giocatori non vengono tradotti; il titolo delle storie («La storia di X») è invece generato nella lingua di ciascun giocatore.

L'interfaccia è pienamente responsive, mobile-first: il gioco deve essere comodo da telefono. I layout a colonne affiancate valgono da tablet/desktop in su; su mobile gli stessi blocchi si impilano verticalmente.

L'interfaccia supporta tema chiaro e scuro: di default segue le preferenze di sistema, con un interruttore (visibile su ogni schermata) per forzare chiaro o scuro; la scelta è salvata in locale sul dispositivo.

I nickname random prepopolati sono combinazioni buffe nella lingua attiva (es. «TassoBirichino» in italiano, «CheekyBadger» in inglese). Un nickname non può essere vuoto (i bottoni di conferma sono disabilitati) e ha una lunghezza massima di 20 caratteri.

### Schermata Host

È la pagina iniziale dell'app, su cui si atterra anche al termine o all'interruzione di una partita. Si compone di:
- Un campo di testo dove inserire il proprio nickname (prepopolato con un nickname random)
- Un bottone per hostare una partita (va alla schermata Lobby)

### Schermata Lobby

La pagina si compone di:
- L'elenco dei giocatori (sulla destra; su mobile sotto i parametri)
- I parametri della partita (sulla sinistra), modificabili solo dall'host e sincronizzati in tempo reale per tutti
- Un bottone per copiare il link di invito
- Un bottone per iniziare la partita (visibile solo all'host, abilitato solo con almeno 2 giocatori)

### Schermata Invito

Raggiunta tramite il link di invito. La pagina si compone di:
- Un campo di testo dove inserire il proprio nickname (prepopolato con un nickname random)
- Un bottone per partecipare alla partita (va alla schermata Lobby)

Al posto del form compare un messaggio di errore dedicato in questi casi:
- **Partita non trovata** — nessuna risposta dall'host entro il timeout dell'handshake di join
- **Partita già iniziata** — l'host rifiuta l'ingresso perché il gioco è in corso
- **Partita piena** — l'host rifiuta l'ingresso perché in lobby ci sono già 16 giocatori
- **Impossibile connettersi** — la connessione WebRTC verso l'host non si stabilisce (problema di rete)

### Schermata Paragrafo

La pagina si compone di:
- Un timer con i secondi residui
- Il titolo della storia assegnata e i paragrafi precedenti visibili (o l'invito a iniziare una nuova storia, se la storia non ha ancora alcun paragrafo)
- Un campo di testo dove scrivere il proprio paragrafo, con contatore dei caratteri (minimo e massimo)
- Un bottone per inviare il proprio paragrafo (disabilitato sotto il minimo di caratteri)

### Schermata Attesa

Mostrata a chi ha già inviato il paragrafo, finché il round non termina. La pagina si compone di:
- Un timer con i secondi residui
- L'elenco dei giocatori che hanno inviato il proprio paragrafo
- L'elenco dei giocatori che non hanno inviato il proprio paragrafo (con i disconnessi marcati come tali)

### Schermata Storia

La pagina si compone di:
- Il titolo della storia
- I paragrafi rivelati fino a quel momento, ognuno con il nickname dell'autore (o il messaggio «Questa storia è rimasta senza paragrafi»)
- Un bottone (visibile solo all'host): «Prossimo paragrafo» finché la storia non è completa, poi «Prossima storia» (o «Vai al riepilogo» sull'ultima storia)

### Schermata Riepilogo

La pagina si compone di:
- Un menù orizzontale per cambiare storia
- La storia selezionata per intero, con il nickname dell'autore accanto a ogni paragrafo
- Un bottone per esportare la storia (formato txt)
- Un bottone per esportare tutte le storie (formato zip)
- Un bottone per tornare alla lobby (visibile solo all'host): riporta tutti i giocatori connessi in lobby per una nuova partita con gli stessi parametri; i giocatori disconnessi vengono rimossi e il link di invito torna a funzionare
- Un bottone per tornare alla Schermata Host (per iniziare una nuova partita da zero)

## Stack tecnologico

L'applicazione è unicamente una web app Angular, senza backend, distribuita come sito statico (GitHub Pages). Il routing è hash-based, così i link di invito (`…/#/join/{roomId}`) funzionano su hosting statico.

Framework:
- Angular 22 (ultima stable)
- Angular Material 22
- Tailwind
- NgRx Signals

Librerie aggiuntive:
- **Trystero** per il multiplayer P2P (WebRTC; strategia di signaling Nostr — il default — su relay pubblici, nessun server proprio)
- **JSZip** per l'esportazione zip
- **Transloco** per l'internazionalizzazione (italiano e inglese)

### Architettura multiplayer

- **Topologia** — A livello di trasporto Trystero connette i peer in full-mesh; la stella host-autoritativa è realizzata a livello applicativo: i peer inviano le proprie azioni solo all'host (send mirato al suo peerId), lo stato è emesso solo dall'host, e ogni messaggio o evento proveniente da peer non-host viene ignorato.
- **roomId** — Generato dal client host con entropia crittografica (`crypto.getRandomValues`, ≥ 64 bit, alfabeto URL-safe). È l'unico segreto d'accesso alla stanza: la route `#/join/{roomId}` ne valida solo il formato; l'ammissione effettiva è decisa dall'host.
- **Handshake di join** — Il client entra nella room Trystero e attende l'annuncio dell'host: se non arriva entro 10 secondi mostra «Partita non trovata». L'host risponde con accept (includendo il proprio peerId e lo stato della lobby) oppure reject motivato (partita iniziata, lobby piena). Anche a partita avviata l'host continua a rispondere alle richieste di join con un reject motivato; ignora invece ogni altro messaggio dei peer non ammessi e non invia loro lo stato di gioco.
- **Affidabilità** — Lo stato dell'host è l'unico registro: un messaggio non ricevuto dall'host è come mai inviato (nessun ack/retry applicativo). I client rilevano la caduta dell'host tramite l'evento peer-leave sul suo peerId.
- **Limiti di rete** — La configurazione RTC include server STUN pubblici ma nessun TURN: si accetta che una minoranza di reti (NAT simmetrico, CGNAT, blocco UDP) non possa giocare; il caso è coperto dall'errore «Impossibile connettersi», distinto da «Partita non trovata».
- **Mobile** — Durante la partita l'app richiede la Screen Wake Lock API per tenere lo schermo attivo (nessun fallback dove non supportata). Il passaggio prolungato in background può comportare la caduta delle connessioni WebRTC e quindi la disconnessione definitiva, coerentemente con la policy «refresh = disconnessione».
