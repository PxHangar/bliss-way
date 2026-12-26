<?php
if(!defined('BLISS_ENTRY')||!$uid||!$db){http_response_code(403);exit;}
if($a==='journal_edit'){q('UPDATE journal SET body=? WHERE id=? AND user_id=?',[field('body',12000),(int)($_POST['entry']??0),$uid]);go('?p=journal');}
if($a==='journal_export'){header('Content-Type: application/json; charset=utf-8');header('Content-Disposition: attachment; filename="bliss-journal.json"');header('Cache-Control: no-store');echo json_encode(q('SELECT created_at,body FROM journal WHERE user_id=? ORDER BY id',[$uid])->fetchAll(),JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;}
if($a==='practice_save'){$minutes=filter_var($_POST['minutes']??null,FILTER_VALIDATE_INT);if(!in_array($minutes,[5,10,20],true))throw new RuntimeException('Durata non valida.');try{q('INSERT INTO practice_sessions(user_id,minutes) VALUES(?,?)',[$uid,$minutes]);}catch(PDOException $ex){throw new RuntimeException('Storico non disponibile: applica migration-05.sql.');}go('?p=space');}
