<?php if (!defined('BLISS_ENTRY')) { http_response_code(403); exit; } ?>
<section class="editorial-intro section-panorama panorama-journal"><small>BLISS WAY / AUTO-OSSERVAZIONE</small><h1>Bliss Journal</h1><p>Osserva la tua esperienza. Riconosci i cambiamenti, senza giudicarti.</p></section>
<p class="notice">Diario personale, accessibile dal tuo account ma non cifrato rispetto agli amministratori del server. Evita dati sensibili. Le schede sono facoltative: puoi eliminare ogni registrazione.</p>
<?php if($uid&&$db): $metrics=['Pace interiore','Presenza','Equilibrio emotivo','Gestione difficoltà','Autonomia','Relazioni','Libertà dagli automatismi','Senso e pienezza']; ?>
<nav class="subnav" aria-label="Sezioni del diario">
    <a href="#riflessione">Riflessione</a>
    <a href="#revisione">Revisione</a>
    <a href="#andamento">Andamento</a>
    <a href="#nota">Nota libera</a>
    <a href="#storico">Storico</a>
</nav>
<section id="riflessione" class="section"><h2>Riflessione quotidiana</h2><p>Compila solo ciò che è utile. Non cercare un risultato ideale.</p>
<form method="post" class="journal-form"><?php csrf();?>
<?php foreach(['intention'=>'Quale intenzione ho scelto?','event'=>'Che cosa è accaduto concretamente?','reaction'=>'Che cosa ho pensato, provato o desiderato fare?','response'=>'Come ho risposto?','outcome'=>'Quali conseguenze, difficoltà o effetti indesiderati ho notato?','next'=>'Che cosa vorrei mantenere o modificare?'] as $key=>$label):?>
<label><?=e($label)?><textarea name="<?=e($key)?>" maxlength="500" rows="3"></textarea></label><?php endforeach;?>
<button name="action" value="journal_reflection">Salva riflessione</button></form></section>
<section id="revisione" class="section"><h2>Revisione settimanale</h2><p>Valutazione soggettiva: 0 = molto bassa, 10 = molto alta. Non diagnostica, non misura il valore personale e non dimostra l'efficacia del metodo. Se non desideri rispondere, puoi saltare la scheda.</p>
<form method="post" class="journal-form"><?php csrf();?><fieldset><legend>Otto dimensioni</legend><div class="journal-review-grid">
<?php foreach($metrics as $i=>$metric):?><label><?=e($metric)?><select name="score_<?=e($i)?>" required><option value="">Scegli</option><?php for($n=0;$n<=10;$n++):?><option value="<?=$n?>"><?=$n?></option><?php endfor;?></select></label><?php endforeach;?>
</div></fieldset><label>Un episodio concreto, eventuali peggioramenti e fattori esterni<textarea name="review_note" maxlength="650" rows="4"></textarea></label><button name="action" value="journal_review">Salva revisione</button></form></section>
<?php $rows=q('SELECT id,body,created_at FROM journal WHERE user_id=? ORDER BY id DESC LIMIT 100',[$uid])->fetchAll(); $reviews=[];foreach($rows as $j){if(preg_match('/^BLISS_REVIEW_V1 ((?:[0-9]|10)(?:,(?:[0-9]|10)){7})\n/',$j['body'],$m))$reviews[]=[$j['created_at'],explode(',',$m[1])];}?>
<section id="andamento" class="section"><h2>Andamento personale</h2><p>Ultime 100 registrazioni del diario, incluse le revisioni. Confronta le date e i singoli indicatori, non un punteggio totale.</p>
<?php if($reviews):?><div class="journal-history" role="region" aria-label="Storico delle revisioni" tabindex="0"><table><thead><tr><th scope="col">Data</th><?php foreach($metrics as $m):?><th scope="col"><?=e($m)?></th><?php endforeach;?></tr></thead><tbody><?php foreach($reviews as [$date,$scores]):?><tr><th scope="row"><?=e($date)?></th><?php foreach($scores as $score):?><td><?=e($score)?></td><?php endforeach;?></tr><?php endforeach;?></tbody></table></div><?php else:?><p>Nessuna revisione salvata.</p><?php endif;?></section>
<section id="nota" class="section"><h2>Nota libera</h2><form method="post"><?php csrf();?><label>Che cosa ho osservato oggi?<textarea name="body" required maxlength="12000"></textarea></label><button name="action" value="journal">Salva nota</button></form></section>
<section id="storico" class="section"><h2>Il tuo diario</h2><?php if (!$rows): ?><p>Non hai ancora salvato una nota.</p><?php endif; ?><?php foreach($rows as $j):?><article class="journal-card"><small><?=e($j['created_at'])?></small><p class="body"><?=e(preg_replace('/^BLISS_REFLECTION_V1\n\n/','',$j['body']))?></p><form class="inline" method="post"><?php csrf();?><input type="hidden" name="entry" value="<?=e($j['id'])?>"><button name="action" value="delete_journal">Elimina</button></form></article><?php endforeach;?></section>
<?php else:?><a class="btn" href="?p=login<?=e($journalNext)?>">Accedi per usare il diario</a><?php endif;?>
