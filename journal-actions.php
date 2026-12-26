<?php
if (!defined('BLISS_ENTRY')) { http_response_code(403); exit; }
if (!$uid || !$db) { throw new RuntimeException('Accedi prima di continuare.'); }
if ($a === 'journal_reflection') {
    $labels = ['intention'=>'Intenzione','event'=>'Fatto osservato','reaction'=>'Pensieri, emozioni e impulsi','response'=>'Risposta scelta','outcome'=>'Esito e difficoltà','next'=>'Prossimo passo'];
    $lines = ['BLISS_REFLECTION_V1'];
    foreach ($labels as $key=>$label) {
        $raw = $_POST[$key] ?? '';
        if (!is_string($raw) || strlen($raw)>1500) throw new RuntimeException('Controlla la lunghezza dei campi.');
        $value=trim($raw);
        if ($value!=='') $lines[]=$label.': '.$value;
    }
    if(count($lines)===1) throw new RuntimeException('Compila almeno un campo.');
    q('INSERT INTO journal(user_id,body) VALUES(?,?)',[$uid,implode("\n\n",$lines)]);
} elseif ($a === 'journal_review') {
    $scores=[];
    for($i=0;$i<8;$i++){
        $v=$_POST['score_'.$i]??'';
        if(!is_string($v)||!preg_match('/^(?:[0-9]|10)$/D',$v))throw new RuntimeException('Seleziona tutti gli otto punteggi oppure non salvare la revisione.');
        $scores[]=(int)$v;
    }
    $note=$_POST['review_note']??'';
    if(!is_string($note)||strlen($note)>2000)throw new RuntimeException('Controlla la lunghezza della nota.');
    $body='BLISS_REVIEW_V1 '.implode(',',$scores)."\n".trim($note);
    q('INSERT INTO journal(user_id,body) VALUES(?,?)',[$uid,$body]);
}
go('?p=journal');
