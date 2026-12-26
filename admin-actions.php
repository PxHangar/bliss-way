<?php
if (!defined('BLISS_ENTRY')) { http_response_code(404); exit; }
if (!$staff) throw new RuntimeException('Accesso riservato.');
$target=(int)($_POST['target']??0); $tab='topics';
$db->beginTransaction();
try {
 switch($a){
 case 'admin_role': case 'admin_suspend':
  if(!$admin||$target===$uid)throw new RuntimeException('Operazione non autorizzata.');
  $tab='users';
  $old=q('SELECT role FROM users WHERE id=? FOR UPDATE',[$target])->fetchColumn();
  if(!$old||$old==='founder'||($old==='admin'&&!$founder))throw new RuntimeException('Account protetto.');
  if($a==='admin_role'){ $role=$_POST['role']??''; if(!in_array($role,$founder?['member','moderator','admin']:['member','moderator'],true))throw new RuntimeException('Ruolo non valido.'); q("UPDATE users SET role=? WHERE id=? AND role<>'founder'",[$role,$target]); }
  else q("UPDATE users SET suspended=1-suspended WHERE id=? AND role<>'founder'",[$target]); break;
 case 'admin_reserved_add': case 'admin_reserved_delete':
  if(!$founder)throw new RuntimeException('Accesso riservato al Founder.');
  $tab='security';$pattern=normalizeName(field('pattern',60));
  if(strlen($pattern)<2)throw new RuntimeException('Inserisci almeno due lettere.');
  if($a==='admin_reserved_add')q('INSERT IGNORE INTO reserved_names(pattern) VALUES(?)',[$pattern]);
  else q('DELETE FROM reserved_names WHERE pattern=?',[$pattern]);
  $target=$pattern;break;
 case 'admin_board_add': case 'admin_board_rename': case 'admin_board_toggle':
  if(!$admin)throw new RuntimeException('Operazione non autorizzata.'); $tab='boards';
  if($a==='admin_board_add'){q('INSERT INTO boards(name) VALUES(?)',[field('name',60)]);$target=(int)$db->lastInsertId();}
  elseif($a==='admin_board_rename'){ $old=q('SELECT name FROM boards WHERE id=? FOR UPDATE',[$target])->fetchColumn(); if($old===false)throw new RuntimeException('Board non trovata.');$name=field('name',60);q('UPDATE boards SET name=? WHERE id=?',[$name,$target]);q('UPDATE topics SET category=? WHERE category=?',[$name,$old]); }
  else q('UPDATE boards SET active=1-active WHERE id=?',[$target]);break;
 case 'admin_board_save':
  if(!$admin)throw new RuntimeException('Operazione non autorizzata.');$tab='boards';
  $name=field('name',60);$area=field('area',80);$desc=trim((string)($_POST['description']??''));$icon=field('icon',16);$order=filter_var($_POST['sort_order']??null,FILTER_VALIDATE_INT);$read=$_POST['read_access']??'';$post=$_POST['post_access']??'';
  if(strlen($desc)>255||$order===false||$order<0||$order>9999||!in_array($read,['public','member','staff'],true)||!in_array($post,['member','staff'],true))throw new RuntimeException('Impostazioni non valide.');
  if($target){$old=q('SELECT name FROM boards WHERE id=? FOR UPDATE',[$target])->fetchColumn();if($old===false)throw new RuntimeException('Board non trovata.');q('UPDATE boards SET name=?,area=?,description=?,icon=?,sort_order=?,read_access=?,post_access=? WHERE id=?',[$name,$area,$desc,$icon,$order,$read,$post,$target]);q('UPDATE topics SET category=? WHERE category=?',[$name,$old]);}
  else{q('INSERT INTO boards(name,area,description,icon,sort_order,read_access,post_access) VALUES(?,?,?,?,?,?,?)',[$name,$area,$desc,$icon,$order,$read,$post]);$target=(int)$db->lastInsertId();}
  q('DELETE FROM board_moderators WHERE board_id=?',[$target]);foreach(array_unique(array_map('intval',(array)($_POST['mods']??[]))) as $m){q("INSERT INTO board_moderators(board_id,user_id) SELECT ?,id FROM users WHERE id=? AND role IN ('admin','moderator','founder') AND suspended=0",[$target,$m]);}break;
 case 'admin_pin': q('UPDATE topics SET pinned=1-pinned WHERE id=?',[$target]);break;
 case 'admin_close': q('UPDATE topics SET closed=1-closed WHERE id=?',[$target]);break;
 case 'admin_hide': q('UPDATE topics SET hidden=1-hidden WHERE id=?',[$target]);break;
 case 'admin_reply_hide': q('UPDATE replies SET hidden=1-hidden WHERE id=?',[$target]);break;
 case 'admin_resolve': $tab='reports';q('UPDATE reports SET resolved=1 WHERE id=?',[$target]);break;
 default: throw new RuntimeException('Operazione non valida.');
 }
 q('INSERT INTO admin_logs(actor_id,action,target) VALUES(?,?,?)',[$uid,$a,(string)$target]);$db->commit();
} catch(Throwable $ex){$db->rollBack();throw $ex;}
go('?p=admin&tab='.$tab);
