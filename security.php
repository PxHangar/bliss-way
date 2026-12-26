<?php
if(!defined('BLISS_ENTRY')){http_response_code(404);exit;}
function normalizeName(string $name): string {
 return preg_replace('/[^a-z]/','',strtr(strtolower($name),['0'=>'o','1'=>'i','3'=>'e','4'=>'a','5'=>'s','7'=>'t','8'=>'b','9'=>'g','@'=>'a','$'=>'s','!'=>'i']));
}
function reservedName(string $name,array $extra=[]): bool {
 $n=normalizeName($name);
 foreach(array_merge(['bliss','blisway','bllssway','admin','administrator','founder','fondatore','moderator','moderatore','staff','official','ufficiale','support','assistenza','webmaster','superuser','system','sistema','root'], $extra) as $p){if($p!==''&&str_contains($n,$p))return true;}
 return false;
}
function validRegistrationName(string $name): bool {return preg_match('/\A[A-Za-z0-9][A-Za-z0-9 _.-]{1,59}\z/D',$name)===1 && normalizeName($name)!=='';}
function validNewPassword(string $pw,string $name): bool {
 if(strlen($pw)>72 || !preg_match('//u',$pw) || str_contains($pw,"\0") || preg_match_all('/./us',$pw)<10)return false;
 $p=strtolower($pw);$n=strtolower($name);
 return !in_array($p,['password123','password1234','1234567890','12345678901','qwerty12345','qwertyuiop','blissway123','administrator','admin12345','123456789012','iloveyou123'],true) && $p!==$n && !preg_match('/^(.)\1+$/s',$p);
}
function authLimit(string $action): void {
 $key=hash('sha256',$action.'|'.($_SERVER['REMOTE_ADDR']??'unknown'));
 $now=time();$max=$action==='register'?5:15;
 q('INSERT INTO auth_limits(bucket,attempts,expires_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE attempts=IF(expires_at<=?,1,attempts+1),expires_at=IF(expires_at<=?,VALUES(expires_at),expires_at)',[$key,$now+900,$now,$now]);
 if((int)q('SELECT attempts FROM auth_limits WHERE bucket=?',[$key])->fetchColumn()>$max){throw new RuntimeException('Troppi tentativi. Riprova tra 15 minuti.');}
}
function securityEvent(string $event):void {q('INSERT INTO security_events(event) VALUES(?)',[$event]);}
function staffBadge(string $role):string {return isset(['founder'=>1,'admin'=>1,'moderator'=>1][$role])?' <span class="staffbadge">'.e(['founder'=>'Founder','admin'=>'Admin','moderator'=>'Moderatore'][$role]).'</span>':'';}

function memberLimit(string $action,int $uid): void {
 $limits=['topic'=>8,'reply'=>30,'report'=>10];if(!isset($limits[$action]))return;
 $key=hash('sha256','member|'.$action.'|'.$uid);$now=time();
 q('INSERT INTO auth_limits(bucket,attempts,expires_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE attempts=IF(expires_at<=?,1,attempts+1),expires_at=IF(expires_at<=?,VALUES(expires_at),expires_at)',[$key,$now+900,$now,$now]);
 if((int)q('SELECT attempts FROM auth_limits WHERE bucket=?',[$key])->fetchColumn()>$limits[$action])throw new RuntimeException('Limite temporaneo raggiunto. Riprova tra 15 minuti.');
}
