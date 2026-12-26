<?php
declare(strict_types=1);
define("BLISS_ENTRY", true);
ini_set('session.use_strict_mode','1');session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off','samesite'=>'Lax']);session_start();
header('X-Content-Type-Options: nosniff');header('Referrer-Policy: same-origin');header('X-Frame-Options: DENY');header('Content-Security-Policy: default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\'; frame-ancestors \'none\'; form-action \'self\'; base-uri \'none\'');
function e($s):string{return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}function go($p):never{header('Location: '.$p);exit;}function csrf():void{echo '<input type="hidden" name="csrf" value="'.e($_SESSION['csrf']).'">';}function q($sql,$args=[]){global $db;$s=$db->prepare($sql);$s->execute($args);return $s;}function field($name,$max){$v=trim((string)($_POST[$name]??''));if($v===''||strlen($v)>$max)throw new RuntimeException('Controlla la lunghezza dei campi.');return $v;}
$_SESSION['csrf']??=bin2hex(random_bytes(32));$uid=(int)($_SESSION['uid']??0);$page=$_GET['p']??'home';$id=max(0,(int)($_GET['id']??0));$cats=['Esperienze','Pratica quotidiana','Filosofie e tradizioni','Laboratorio','Ricerca'];$db=null;$error='';
if(is_file(__DIR__.'/config.php')){try{$c=require __DIR__.'/config.php';$db=new PDO('mysql:host='.$c['host'].';dbname='.$c['database'].';charset=utf8mb4',$c['user'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);}catch(Throwable $x){$error='Database non disponibile. Controllare la configurazione.';}}
require __DIR__.'/security.php';
$founder=false;$staff=false;$admin=false;$me=null;$ready=false;
function canRead($b):bool{global $uid,$staff;return $b && ($b['read_access']==='public'||($b['read_access']==='member'&&$uid)||$staff);}
function canPost($b):bool{global $uid,$staff;return $uid && canRead($b) && $b['active'] && ($b['post_access']==='member'||$staff);}
function boardFor($name){return q('SELECT * FROM boards WHERE name=?',[$name])->fetch();}
function topicBoard($id){return q('SELECT b.* FROM boards b JOIN topics t ON t.category=b.name WHERE t.id=?',[$id])->fetch();}

if($db){try{$cats=q('SELECT name FROM boards WHERE active=1 ORDER BY id')->fetchAll(PDO::FETCH_COLUMN);q('SELECT area,description,icon,sort_order,read_access,post_access FROM boards LIMIT 0');q('SELECT pinned FROM topics LIMIT 0');q('SELECT board_id FROM board_moderators LIMIT 0');q('SELECT role,suspended FROM users LIMIT 0');q('SELECT closed,hidden FROM topics LIMIT 0');q('SELECT hidden FROM replies LIMIT 0');q('SELECT id FROM reports LIMIT 0');q('SELECT id FROM admin_logs LIMIT 0');q('SELECT pattern FROM reserved_names LIMIT 0');q('SELECT bucket FROM auth_limits LIMIT 0');q('SELECT id FROM security_events LIMIT 0');$ready=true;if($uid){$me=q('SELECT id,name,role,suspended FROM users WHERE id=?',[$uid])->fetch();if(!$me||$me['suspended']){unset($_SESSION['uid']);$uid=0;$me=null;}else{$founder=$me['role']==='founder';$admin=$founder||$me['role']==='admin';$staff=$admin||$me['role']==='moderator';}}}catch(PDOException $x){$error='Aggiornamento database necessario: importa migration-03.sql e migration-04.sql.';$db=null;}}
// Retain the reader's destination through sign-in using only known local routes.
$returnPage = $_GET['next'] ?? '';
$journalSection = in_array($_GET['sezione'] ?? '', ['nota','riflessione'], true) ? $_GET['sezione'] : '';
$journalNext = '&next=journal'.($journalSection ? '&sezione='.$journalSection : '');
$afterLogin = match ($returnPage) {
    'journal' => '?p=journal'.($journalSection ? '#'.$journalSection : ''),
    'topic' => '?p=topic&id='.$id,
    default => '?p=forum',
};
$next = match ($page) {
    'journal' => $journalNext,
    'topic' => '&next=topic&id='.$id,
    'login', 'register' => match ($returnPage) {
        'journal' => $journalNext,
        'topic' => '&next=topic&id='.$id,
        default => '',
    },
    default => '',
};
if($_SERVER['REQUEST_METHOD']==='POST'){try{if(!hash_equals($_SESSION['csrf'],(string)($_POST['csrf']??'')))throw new RuntimeException('Sessione scaduta. Riprova.');$a=$_POST['action']??'';if($a==='logout'){$_SESSION=[];session_destroy();go('?');}if(!$db)throw new RuntimeException('Database non configurato.');if($a==='register'||$a==='login'){$name=field('name',60);authLimit($a);$pw=field('password',72);if($a==='register'){if(!validRegistrationName($name)||reservedName($name,q('SELECT pattern FROM reserved_names')->fetchAll(PDO::FETCH_COLUMN))) {securityEvent('registration_name_rejected');throw new RuntimeException('Nome non consentito o riservato. Usa lettere latine, numeri, spazi, punti, trattini o underscore.');}if(!validNewPassword($pw,$name))throw new RuntimeException('Usa almeno 10 caratteri, massimo 72 byte, e una password non comune.');q('INSERT INTO users(name,password_hash) VALUES(?,?)',[$name,password_hash($pw,PASSWORD_DEFAULT)]);$new=(int)$db->lastInsertId();}else{$u=q('SELECT * FROM users WHERE name=?',[$name])->fetch();if(!$u||$u['suspended']||!password_verify($pw,$u['password_hash'])){securityEvent('login_failed');sleep(1);throw new RuntimeException('Credenziali non valide.');}$new=(int)$u['id'];}session_regenerate_id(true);$_SESSION['uid']=$new;$_SESSION['csrf']=bin2hex(random_bytes(32));go($afterLogin);}if(!$uid)throw new RuntimeException('Accedi prima di continuare.');if(str_starts_with($a,'admin_')){require __DIR__.'/admin-actions.php';}if($a==='report'){if(!canRead(topicBoard($id))||!q('SELECT id FROM topics WHERE id=? AND hidden=0',[$id])->fetchColumn())throw new RuntimeException('Discussione non disponibile.');q('INSERT INTO reports(user_id,topic_id,reason) VALUES(?,?,?)',[$uid,$id,field('reason',500)]);go('?p=topic&id='.$id.'&reported=1');}if($a==='topic'){$cat=field('category',60);if(!canPost(boardFor($cat)))throw new RuntimeException('Categoria non valida.');q('INSERT INTO topics(user_id,category,title,body) VALUES(?,?,?,?)',[$uid,$cat,field('title',180),field('body',12000)]);go('?p=topic&id='.$db->lastInsertId());}if($a==='reply'){if(!canPost(topicBoard($id))||!q('SELECT id FROM topics WHERE id=? AND closed=0 AND hidden=0',[$id])->fetchColumn())throw new RuntimeException('Discussione chiusa o non disponibile.');q('INSERT INTO replies(topic_id,user_id,body) VALUES(?,?,?)',[$id,$uid,field('body',12000)]);go('?p=topic&id='.$id.'&pagina=ultima#risposta-'.$db->lastInsertId());}if($a==='journal_reflection'||$a==='journal_review'){require __DIR__.'/journal-actions.php';}if($a==='journal'){q('INSERT INTO journal(user_id,body) VALUES(?,?)',[$uid,field('body',12000)]);go('?p=journal');}if($a==='delete_journal'){q('DELETE FROM journal WHERE id=? AND user_id=?',[(int)($_POST['entry']??0),$uid]);go('?p=journal');}}catch(PDOException $x){$error='Operazione non riuscita. Il nome potrebbe essere gia utilizzato.';}catch(RuntimeException $x){$error=$x->getMessage();}}
$nav = [
    'home'=>'Home', 'practice'=>'Meditazione', 'evolution'=>'Evolution',
    'journal'=>'Diario', 'forum'=>'Community', 'manifesto'=>'Manifesto',
    'library'=>'Biblioteca', 'lab'=>'Lab', 'research'=>'Ricerca'
];
$title = $nav[$page] ?? (['topic'=>'Discussione','admin'=>'Amministrazione','login'=>'Accedi','register'=>'Registrati'][$page] ?? 'Bliss Way');
function navLink(string $key): void {
    global $nav, $page;
    $current = $key === $page || ($key === 'forum' && $page === 'topic');
    ?><a href="?p=<?=e($key)?>" <?=$current ? 'aria-current="page"' : ''?>><?=e($nav[$key])?></a><?php
}
function brand(): void { ?>
    <a class="brand" href="?p=home" aria-label="Bliss Way, home">
        <img class="mark" src="assets/symbol.svg?v=072" width="80" height="64" alt="">
        <span>Bliss Way</span>
    </a>
<?php } ?>
<!doctype html>
<html lang="it">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title><?=e($title)?> · Bliss Way</title>
    <link rel="icon" type="image/svg+xml" href="assets/symbol.svg?v=072">
    <link rel="preload" href="assets/fonts/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="assets/style.css?v=072">
    <link rel="stylesheet" href="assets/experience.css?v=072">
    <script defer src="assets/ux.js?v=071"></script>
    <?php if ($page==='forum' || $page==='topic'): ?><link rel="stylesheet" href="assets/community.css?v=071"><?php endif; ?>
    <?php if ($page==='practice'): ?><script defer src="assets/timer.js?v=071"></script><?php endif; ?>
    <?php if ($page==='home'): ?><script defer src="assets/flow.js?v=072"></script><?php endif; ?>
</head>
<body>
<a class="skip-link" href="#main-content">Vai al contenuto</a>
<header class="site-header">
    <div class="wrap header-inner">
        <?php brand(); ?>
        <button type="button" class="menu-toggle outline" aria-controls="primary-nav" aria-expanded="false" hidden>Menu</button>
        <nav id="primary-nav" aria-label="Navigazione principale">
            <?php foreach (['home','practice','evolution','journal','forum'] as $key) navLink($key); ?>
            <details class="more-nav">
                <summary>Esplora</summary>
                <div><?php foreach (['manifesto','library','lab','research'] as $key) navLink($key); ?></div>
            </details>
            <div class="account-tools">
                <?php if ($uid): ?>
                    <span class="account-name"><span><?=e($me['name']??'')?></span><?=staffBadge($me['role']??'member')?></span>
                    <?php if ($staff): ?><a href="?p=admin" <?=$page==='admin'?'aria-current="page"':''?>>Gestione</a><?php endif; ?>
                    <form class="inline" method="post"><?php csrf(); ?><button name="action" value="logout">Esci</button></form>
                <?php else: ?>
                    <a href="?p=login<?=e($next)?>" <?=$page==='login'?'aria-current="page"':''?>>Accedi</a>
                    <a class="btn" href="?p=register<?=e($next)?>">Registrati <span class="arrow ne" aria-hidden="true"></span></a>
                <?php endif; ?>
            </div>
        </nav>
    </div>
</header>
<main id="main-content" class="wrap <?=$page==='home'?'home':''?>" tabindex="-1">
    <?php if ($page!=='home'): ?>
        <nav class="breadcrumb" aria-label="Percorso">
            <a href="?p=home">Home</a>
            <?php if ($page==='topic' || ($page==='forum' && !empty($_GET['board']))): ?>
                <a href="?p=forum">Community</a>
            <?php endif; ?>
            <span aria-current="page"><?=e(($page==='forum' && !empty($_GET['board'])) ? 'Spazio' : $title)?></span>
        </nav>
    <?php endif; ?>
    <?php if ($error): ?><p class="notice error" role="alert"><?=e($error)?></p><?php endif; ?>
<?php if ($page==='home'): ?>
    <section class="hero" aria-labelledby="home-title">
        <div class="hero-copy">
            <div class="eyebrow"><span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>L’arte di vivere consapevolmente</div>
            <h1 id="home-title">Abita il<br><em>presente.</em></h1>
            <p>Meditazione, diario e dialogo per esplorare la tua esperienza quotidiana. Una via aperta, senza dogmi.</p>
            <div class="actions">
                <a class="btn" href="?p=evolution#percorso">Inizia il percorso <span class="arrow" aria-hidden="true"></span></a>
                <a class="outline" href="?p=practice#studio"><span class="play" aria-hidden="true"></span>Medita ora</a>
            </div>
        </div>
        <div class="sculpture" aria-hidden="true">
            <img class="mark" src="assets/symbol.svg?v=072" width="80" height="64" alt="">
            <canvas id="flow" width="650" height="500"></canvas>
        </div>
    </section>
    <nav class="pathways" aria-label="Spazi di Bliss Way">
        <div class="path-practice">
            <a class="path-title" href="?p=practice">
                <svg class="glyph" viewBox="0 0 52 48" aria-hidden="true">
                    <circle cx="26" cy="9" r="6"/>
                    <path d="M3 19C5 32 15 43 26 43S47 32 49 19M12 19C13 26 20 34 26 34S39 26 40 19M21 19Q26 30 31 19"/>
                </svg>
                <span class="arrow ne" aria-hidden="true"></span>
                Meditazione
            </a>
            <div class="quick-links">
                <?php foreach ([5,10,20] as $minutes): ?>
                    <a href="?p=practice&amp;min=<?=$minutes?>#studio" aria-label="Medita per <?=$minutes?> minuti"><?=$minutes?> min</a>
                <?php endforeach; ?>
            </div>
        </div>
        <div class="path-journal">
            <a class="path-title" href="?p=journal">
                <svg class="glyph" viewBox="0 0 52 48" aria-hidden="true">
                    <circle cx="39" cy="9" r="6"/>
                    <path d="M4 23C28 23 10 5 31 5M4 33C30 33 19 15 32 15M4 43C39 43 26 23 47 23"/>
                </svg>
                <span class="arrow ne" aria-hidden="true"></span>
                Diario personale
            </a>
            <div class="quick-links">
                <a href="?p=journal&amp;sezione=nota#nota">Nota libera</a>
                <a href="?p=journal&amp;sezione=riflessione#riflessione">Riflessione</a>
            </div>
        </div>
        <div class="path-forum">
            <a class="path-title" href="?p=forum">
                <svg class="glyph" viewBox="0 0 52 48" aria-hidden="true">
                    <circle cx="13" cy="12" r="6"/><circle cx="39" cy="12" r="6"/>
                    <path d="M2 32Q13 14 26 32T50 32M2 32Q13 50 26 32T50 32"/>
                </svg>
                <span class="arrow ne" aria-hidden="true"></span>
                Community
            </a>
            <div class="quick-links">
                <a href="?p=forum#elenco">Discussioni</a>
                <a href="?p=forum&amp;vista=spazi#elenco">Spazi</a>
            </div>
        </div>
    </nav>
    <section class="chapter">
        <div><small>Bliss Evolution</small><h2>90 giorni di pratica</h2></div>
        <div>
            <p>Parti da cinque minuti di attenzione al corpo. Ogni settimana trovi un esercizio da provare e una domanda per il diario. Segui il tuo ritmo.</p>
            <a class="text-link" href="?p=evolution">Scopri il metodo <span class="arrow" aria-hidden="true"></span></a>
        </div>
    </section>
    <section class="chapter">
        <div><small>Approfondimenti</small><h2>Oltre la pratica</h2></div>
        <div class="index-links">
            <a href="?p=manifesto">Il manifesto <span class="arrow ne" aria-hidden="true"></span></a>
            <a href="?p=library">Biblioteca <span class="arrow ne" aria-hidden="true"></span></a>
            <a href="?p=lab">Bliss Lab <span class="arrow ne" aria-hidden="true"></span></a>
            <a href="?p=research">Ricerca <span class="arrow ne" aria-hidden="true"></span></a>
        </div>
    </section>
    <section class="chapter">
        <h2>Domande frequenti</h2>
        <div>
            <details><summary>Bliss Way è una religione?</summary><p>È una via aperta di ricerca interiore, senza dogmi né culto del maestro. Ciascuno conserva la propria libertà di giudizio.</p></details>
            <details><summary>Serve un account per meditare?</summary><p>Puoi usare il timer e seguire il percorso liberamente. Accedi per scrivere nel diario o partecipare alle discussioni.</p></details>
            <details><summary>La pratica sostituisce le cure?</summary><p>No. Non sostituisce cure mediche o psicologiche.</p></details>
        </div>
    </section>
<?php elseif($page==='admin'&&$db):require __DIR__.'/admin.php';?>
<?php elseif($page==='manifesto'):?>
<section class="manifesto-hero section-panorama panorama-manifesto"><div><span class="eyebrow">BLISS WAY / MANIFESTO</span><h1>La pienezza<br>del presente.</h1><p>Una via aperta di ricerca interiore, senza dogmi né verità imposte.</p></div></section>
<section class="manifesto-intro"><span class="eyebrow">IL SIGNIFICATO DEL CAMMINO</span><h2>Un'essenza, un percorso, una pratica.</h2><div class="manifesto-three"><article><small>01 / ESSENZA</small><h3>BLISS</h3><p>La pienezza del presente.</p></article><article><small>02 / PERCORSO</small><h3>BLISS WAY</h3><p>Il cammino di ricerca interiore.</p></article><article><small>03 / PRATICA</small><h3>BLISS Meditation</h3><p>La pratica contemplativa.</p></article></div></section>
<section class="manifesto-principles"><span class="eyebrow">I NOSTRI PRINCIPI</span><h2>Una via senza dogmi.</h2><div class="principle-grid"><?php foreach(['Universalità'=>'Una ricerca aperta a tutti, oltre le appartenenze.','Libertà'=>'Nessuna verità imposta. Ogni idea può essere discussa.','Esperienza'=>'Osservare direttamente ciò che viviamo.','Discernimento'=>'Le esperienze soggettive non equivalgono a prove scientifiche.','Evoluzione'=>'Rimanere aperti alla revisione delle proprie idee.','Condivisione'=>'Confrontarsi nel rispetto reciproco.','Autonomia'=>'Nessun culto del maestro. Ciascuno conserva la propria libertà di giudizio.'] as $name=>$desc):?><article><h3><?=e($name)?></h3><p><?=e($desc)?></p></article><?php endforeach;?></div></section>
<section class="manifesto-end"><small>PRESENZA · PACE · CONNESSIONE · EVOLUZIONE</small><h2>Il cammino si arricchisce insieme.</h2><div class="actions"><a class="btn" href="?p=practice">Inizia la pratica</a><a class="outline" href="?p=forum">Esplora la community</a></div></section>
<?php elseif ($page==='practice'):
    $duration = match ($_GET['min'] ?? '') { '5'=>5, '10'=>10, default=>20 };
?><section class="practice-intro section-panorama panorama-practice"><small>BLISS WAY / PRATICA</small><h1>Bliss Meditation</h1><p>Cinque fasi, dal corpo alla vita quotidiana. Protocollo pilota 0.2, non clinicamente validato.</p></section><section id="studio" class="panel meditation-studio" aria-labelledby="studio-title"><div class="studio-copy"><small>LA TUA SESSIONE</small><h2 id="studio-title">Uno spazio per te.</h2><p>Scegli la durata. Puoi fermarti quando vuoi, soprattutto se provi disagio.</p><fieldset><legend>Durata</legend><div class="duration-options">
    <?php foreach ([5,10,20] as $minutes): ?>
        <label><input type="radio" name="duration" value="<?=$minutes?>" <?=$duration===$minutes?'checked':''?>><?=$minutes?> min</label>
    <?php endforeach; ?>
</div></fieldset><ol class="session-phases" id="session-phases"><li>Body · Centrarsi</li><li>Listen · Osservare</li><li>Investigate · Comprendere</li><li>Select · Accogliere e agire</li><li>Sustain · Dimorare e integrare</li></ol><p id="phase-instruction" aria-live="polite">Quando sei pronto, avvia la sessione. Puoi mantenere gli occhi aperti.</p></div><div class="studio-timer"><div class="timer-dial"><span id="phase-label">Pronto per iniziare</span><div id="clock" role="timer" aria-label="Tempo rimanente"><?=sprintf('%02d:00',$duration)?></div><small>Un momento alla volta</small></div><progress id="session-progress" max="<?=$duration*60?>" value="0" aria-label="Avanzamento della pratica"></progress><div class="actions"><button id="start" type="button">Avvia</button><button id="reset" type="button" class="outline">Azzera</button></div><noscript>Attiva JavaScript per utilizzare il timer.</noscript></div></section>
<section class="section"><small>PROTOCOLLO PILOTA 0.2</small><h2>Le cinque fasi della meditazione integrale</h2><div class="grid library-grid"><article><h3>Body · Centrarsi</h3><p>Siediti comodamente, occhi aperti o chiusi. Senti il contatto con la sedia e il pavimento. Lascia il respiro naturale; se concentrarti su di esso è sgradevole, osserva un oggetto o ascolta i suoni.</p></article><article><h3>Listen · Osservare</h3><p>Nota pensieri, emozioni, sensazioni e ambiente. Quando ti distrai, ritorna gentilmente. Non devi fermare la mente né distaccarti dal corpo.</p></article><article><h3>Investigate · Comprendere</h3><p>Se emerge un pensiero, riconoscilo come pensiero. Distingui quello che percepisci da quello che supponi. Non cercare ricordi dolorosi né risposte definitive sulla tua identità.</p></article><article><h3>Select · Accogliere e agire</h3><p>Lascia spazio a ciò che provi, senza obbligarti ad accettare situazioni dannose. Scegli un gesto concreto di cura, coraggio o gentilezza da compiere oggi.</p></article><article><h3>Sustain · Dimorare e integrare</h3><p>Rimani in ascolto senza cercare una sensazione speciale. Guarda intorno, muovi mani e piedi, poi torna alle attività. Ricorda l'azione scelta e verifica più tardi come è andata.</p></article></div><h3>Come praticare</h3><p>Inizia con 5 minuti al giorno per una settimana. Passa a 10 e poi, se utile e ben tollerato, a 20. Non serve aumentare la durata. Non usare apnea, iperventilazione, privazione del sonno o ricerca di stati alterati. Se avverti panico, disorientamento o disagio crescente, interrompi, orientati nell'ambiente e chiedi supporto qualificato se necessario. Non praticare mentre guidi. Non sostituisce cure mediche o psicologiche.</p><h3>La prova nella vita</h3><p>Nel diario annota la scelta concreta della quarta fase e il suo esito, compresi eventuali effetti indesiderati. Una sessione tranquilla non dimostra un cambiamento duraturo. Il protocollo integra elementi contemplativi e psicologici già esistenti; la sequenza BLISS è una proposta originale del progetto, non una tecnica di superiorità dimostrata.</p><div class="actions"><a class="btn" href="?p=evolution">Percorso Evolution</a><a class="outline" href="?p=journal">Journal</a><a class="outline" href="?p=lab">Lab</a></div></section>
<?php elseif($page==='library'):?><section class="editorial-intro section-panorama panorama-library"><small>BLISS WAY / CONOSCENZA</small><h1>Bliss Library</h1><p>Studiare le tradizioni nel loro contesto, senza confonderne le differenze.</p></section><div class="grid library-grid"><?php foreach([["Quarta Via","Attenzione e osservazione di sé"],["Buddhismo","Sofferenza, impermanenza e pratica"],["Zen","Presenza e pratica quotidiana"],["Taoismo","Armonia e non forzatura"],["Advaita Vedānta","Indagine sulla natura del sé"],["Stoicismo","Giudizio e azione consapevole"],["Mistica cristiana","Contemplazione e interiorità"],["Sufismo","Ricerca spirituale e trasformazione"],["Psicologia","Processi mentali ed esperienza"]] as $i=>$book):?><article><small>0<?=e($i+1)?> / PERCORSO</small><h2><?=e($book[0])?></h2><p><?=e($book[1])?></p><span class="editorial-note">Percorso in preparazione</span></article><?php endforeach;?></div>
<?php elseif($page==='evolution'):require __DIR__.'/evolution.php';?>
<?php elseif($page==='lab'):?><section class="editorial-intro section-panorama panorama-lab"><small>BLISS WAY / SPERIMENTAZIONE</small><h1>Bliss Lab</h1><p>Un metodo che impara dall’esperienza.</p></section><p><a href="?p=evolution">Esplora il protocollo Bliss Evolution →</a></p><p>Conoscere → sperimentare → osservare → comprendere → integrare → condividere → rivedere.</p><p>Documenta condizioni, durata, effetti e possibili difficoltà. Confronta anche le esperienze negative.</p><a class="btn" href="?p=forum">Discuti una pratica</a>
<?php elseif($page==='research'):?><section class="editorial-intro section-panorama panorama-research"><small>BLISS WAY / EVIDENZE</small><h1>Bliss Research</h1><p>Conoscere, distinguere, verificare.</p></section><p>Distinguere ipotesi filosofiche, testimonianze e risultati scientifici. La pratica non sostituisce cure mediche o psicologiche.</p><p><a href="https://pubmed.ncbi.nlm.nih.gov/?term=mindfulness+meditation+systematic+review">Ricerca bibliografica su PubMed</a></p>
<?php elseif ($page==='login' || $page==='register'): $login = $page==='login'; ?>
    <section class="auth">
        <h1><?=e($title)?></h1>
        <form method="post"><?php csrf(); ?>
            <label>Nome utente<input name="name" required maxlength="60" autocomplete="username" value="<?=e($_POST['name']??'')?>"></label>
            <label>Password<input type="password" name="password" required maxlength="72" <?=$login?'':'minlength="10"'?> autocomplete="<?=$login?'current-password':'new-password'?>"></label>
            <?php if (!$login): ?><p>Usa almeno 10 caratteri per la password. I nomi ufficiali e dello staff sono riservati.</p><?php endif; ?>
            <button name="action" value="<?=e($page)?>"><?=e($title)?></button>
        </form>
        <a href="?p=<?=$login?'register':'login'?><?=e($next)?>"><?=$login?'Crea un account':'Hai già un account? Accedi'?></a>
    </section>
<?php elseif ($page==='forum' || $page==='topic'): require __DIR__.'/community.php'; ?>
<?php elseif($page==='journal'):require __DIR__.'/journal.php';?>
<?php else: ?><h1>Pagina non disponibile</h1><?php endif; ?>
</main>
<footer>
    <div class="wrap">
        <?php brand(); ?>
        <span>Progetto contemplativo indipendente · Versione pilota</span>
        <nav aria-label="Piè di pagina">
            <a href="?p=manifesto">Manifesto</a>
            <a href="?p=forum">Community</a>
            <a href="?p=research">Ricerca</a>
            <a href="#main-content">Torna su ↑</a>
        </nav>
    </div>
</footer>
</body>
</html>
