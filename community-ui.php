<?php
if (!defined('BLISS_ENTRY')) { http_response_code(404); exit; }

function forumUrl(array $params = []): string {
    return '?' . http_build_query(['p'=>'forum'] + $params);
}
function whenPosted(?string $date): string {
    return $date ? date('d/m/Y · H:i', strtotime($date)) : '—';
}
function forumIcon(string $name): void {
    static $icons = [
        'feed'=>'M4 4h16v12H9l-5 4z M8 8h8 M8 12h5',
        'spaces'=>'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
        'mine'=>'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
        'search'=>'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 16l5 5',
        'plus'=>'M12 4v16 M4 12h16',
        'pin'=>'M14 3l7 7-3 1-4 4v4l-9-9h4l4-4z M9 15l-6 6',
        'lock'=>'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
        'reply'=>'M20.5 11.5a8.5 8.5 0 0 1-12 7.7L3 21l1.6-5.3a8.5 8.5 0 1 1 15.9-4.2z',
        'dense'=>'M3 5h18 M3 12h18 M3 19h18',
        'cards'=>'M3 3h18v7H3z M3 14h18v7H3z',
        'practice'=>'M4 12a8 8 0 1 0 8-8 M12 1v6 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
        'diary'=>'M5 20V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12v-4 M9 8h6',
        'next'=>'M5 12h14 M13 6l6 6-6 6',
        'pulse'=>'M2 12h4l3-7 5 14 3-7h5',
        'back'=>'M20 12H4 M10 6l-6 6 6 6',
        'link'=>'M10 14l4-4 M9 7l2-2a5.65 5.65 0 0 1 8 8l-2 2 M15 17l-2 2a5.65 5.65 0 0 1-8-8l2-2',
    ]; ?>
    <svg class="portal-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="<?=$icons[$name]?>"/></svg>
<?php }
function authorLabel(array $author): void {
    preg_match('/^./us', $author['name'], $initial); ?>
    <span class="byline">
        <span class="avatar tone-<?=(int)$author['user_id']%6?>" aria-hidden="true"><?=e($initial[0]??'')?></span>
        <span><?=e($author['name'])?><?=staffBadge($author['role'])?></span>
    </span>
<?php }
function areaTone(string $area): string {
    global $areas;
    return 'tone-'.(array_search($area,array_keys($areas)) % 6);
}
function spaceLink(string $name): void {
    global $byName; ?>
    <a class="category <?=areaTone($byName[$name]['area'])?>" href="<?=e(forumUrl(['board'=>$name]))?>"><?=e($name)?></a>
<?php }
function forumHeading(array $params, string $search, bool $write, bool $thread = false): void {
    global $uid, $next;
    $label = ($params['vista']??'') === 'spazi' ? 'Cerca uno spazio' : 'Cerca per titolo, testo, autore o spazio';
    $hint = match ($params['vista']??'') {
        'spazi'=>'Cerca uno spazio',
        'mie'=>'Cerca tra le tue conversazioni',
        default=>isset($params['board']) ? 'Cerca nello spazio' : (isset($params['area']) ? 'Cerca nell’area' : 'Cerca nella community'),
    }; ?>
    <div class="portal-head" id="elenco">
        <?php if ($thread): ?><a href="?p=forum" class="portal-title">Community<span>.</span></a>
        <?php else: ?><h1 class="portal-title">Community<span>.</span></h1><?php endif; ?>
        <form class="portal-search" method="get" action="#elenco" role="search">
            <input type="hidden" name="p" value="forum">
            <?php foreach ($params as $key=>$value): ?><input type="hidden" name="<?=$key?>" value="<?=e($value)?>"><?php endforeach; ?>
            <label for="query" class="sr-only"><?=$label?></label>
            <input id="query" type="search" name="q" value="<?=e($search)?>" maxlength="100" placeholder="<?=e($hint)?>" title="<?=e($label)?>">
            <kbd hidden>/</kbd>
            <button type="submit" aria-label="Cerca"><?php forumIcon('search'); ?></button>
        </form>
        <?php if ($write): ?>
            <a class="btn" href="#nuova" aria-label="Nuova discussione"><?php forumIcon('plus'); ?><span>Nuova <span class="wide">discussione</span></span></a>
        <?php elseif (!$uid): ?>
            <a class="btn" href="?p=login<?=e($next)?>"><span>Accedi<span class="wide"> e partecipa</span></span> <span class="arrow ne" aria-hidden="true"></span></a>
        <?php elseif ($thread): ?>
            <a class="outline" href="#risposte">Risposte ↓</a>
        <?php endif; ?>
    </div>
<?php }
function portalNav(string $view, string $area): void {
    global $boards, $areas, $uid;
    $areaParams = $view==='spazi' ? ['vista'=>'spazi'] : []; ?>
    <div class="portal-nav">
        <nav class="sections" aria-label="Viste della community">
            <a href="?p=forum" <?=$view==='feed'?'aria-current="page"':''?>><?php forumIcon('feed'); ?>Bacheca</a>
            <a href="?p=forum&amp;vista=spazi" <?=$view==='spazi'?'aria-current="page"':''?>><?php forumIcon('spaces'); ?>Spazi <span class="count"><?=count($boards)?></span></a>
            <?php if ($uid): ?>
                <a href="?p=forum&amp;vista=mie" aria-label="Le mie conversazioni" <?=$view==='mie'?'aria-current="page"':''?>><?php forumIcon('mine'); ?><span>Le mie<span class="wide"> conversazioni</span></span></a>
            <?php endif; ?>
        </nav>
        <?php if ($areas): ?>
            <details class="areas" open>
                <summary>Aree<span class="wide"> tematiche</span></summary>
                <nav aria-label="Aree tematiche">
                    <?php foreach ($areas as $key=>$items): ?>
                        <a href="<?=e(forumUrl($areaParams+['area'=>$key]))?>" <?=$area===(string)$key?'aria-current="page"':''?>>
                            <span class="area-mark <?=areaTone((string)$key)?>" aria-hidden="true"></span><?=e($key)?>
                        </a>
                    <?php endforeach; ?>
                </nav>
            </details>
        <?php endif; ?>
        <nav class="personal" aria-label="Pratica personale">
            <span class="kicker">La tua pratica</span>
            <a href="?p=practice"><?php forumIcon('practice'); ?>Meditazione</a>
            <a href="?p=journal"><?php forumIcon('diary'); ?>Diario privato</a>
        </nav>
    </div>
<?php }
function pageLinks(int $current, int $pages, array $params, string $anchor): void {
    if ($pages <= 1) return; ?>
    <nav class="pages" aria-label="Pagine">
        <?php if ($current > 1): ?>
            <a class="outline" href="?<?=e(http_build_query($params + ['pagina'=>$current-1]))?>#<?=$anchor?>">← Indietro</a>
        <?php endif; ?>
        <span><?=$current?> / <?=$pages?></span>
        <?php if ($current < $pages): ?>
            <a class="outline" href="?<?=e(http_build_query($params + ['pagina'=>$current+1]))?>#<?=$anchor?>">Avanti →</a>
        <?php endif; ?>
    </nav>
<?php }
function topicCard(array $topic): void {
    global $staff;
    $id = (int)$topic['id'];
    $count = (int)$topic['replies'];
    $last = '?p=topic&amp;id='.$id.'&amp;risposta='.(int)$topic['last_id'].'#risposta-'.(int)$topic['last_id']; ?>
    <article class="topicrow">
        <div class="meta">
            <?php authorLabel($topic); ?>
            <small><span class="sr-only">Pubblicata il </span><?=e(whenPosted($topic['created_at']))?></small>
            <?php if ($topic['pinned']): ?><span class="tag pinned" title="In evidenza"><?php forumIcon('pin'); ?><span>In evidenza</span></span><?php endif; ?>
            <?php if ($topic['closed']): ?><span class="tag"><?php forumIcon('lock'); ?>Chiusa</span><?php endif; ?>
        </div>
        <h2><a data-read href="?p=topic&amp;id=<?=$id?>"><?=e($topic['title'])?></a></h2>
        <p class="excerpt"><?=e($topic['preview'])?></p>
        <div class="topic-actions">
            <?php spaceLink($topic['category']); ?>
            <?php if ($count): ?>
                <details class="peek">
                    <summary><?php forumIcon('reply'); ?><?=$count?> <?=$count===1?'risposta':'risposte'?><span class="sr-only">, anteprima dell’ultima risposta</span></summary>
                    <div class="last-reply">
                        <div class="meta"><strong>Ultima risposta di <?=e($topic['last_author'])?></strong><small><?=e(whenPosted($topic['latest']))?></small></div>
                        <p><?=e($topic['last_body'])?></p>
                        <a data-read href="<?=$last?>">Vai alla risposta <span class="arrow" aria-hidden="true"></span></a>
                    </div>
                </details>
            <?php else: ?>
                <a class="no-replies" data-read href="?p=topic&amp;id=<?=$id?>#risposte"><?php forumIcon('reply'); ?><?=$topic['closed'] || !$topic['active'] || (!$staff && $topic['post_access']==='staff')?'0 risposte':'Rispondi'?></a>
            <?php endif; ?>
        </div>
    </article>
<?php }
function listeningPanel(array $voices): void { ?>
    <section class="listening" aria-label="In ascolto">
        <svg class="soundlines" viewBox="0 0 360 200" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="timbre" x1="0" x2="1" y1="0" y2="0">
                    <stop stop-color="#98a4ff" stop-opacity="0"/>
                    <stop offset=".46" stop-color="#a9ebff"/>
                    <stop offset=".8" stop-color="#edeeff"/>
                    <stop offset="1" stop-color="#ad99ff"/>
                </linearGradient>
            </defs>
            <g stroke="url(#timbre)" stroke-width=".95">
                <?php for ($i=0; $i<32; $i++): ?>
                    <path d="M0 <?=190-$i*2?> C96 <?=215-$i*5?> 112 <?=142+$i*3?> 174 <?=126-$i*2?> S255 <?=8+$i*7?> 302 <?=77+$i*3?> S367 <?=100-$i*4?> 398 36"/>
                <?php endfor; ?>
            </g>
            <circle cx="262" cy="50" r="8" fill="#eaff98"/>
        </svg>
        <div class="listen-top">
            <h2><?php forumIcon('pulse'); ?>In ascolto</h2>
            <?php if (count($voices)>1): ?>
                <div class="voice-controls" hidden>
                    <span class="voice-index">1 / <?=count($voices)?></span>
                    <button type="button" class="prev-voice" aria-label="Domanda precedente"><?php forumIcon('next'); ?></button>
                    <button type="button" class="next-voice" aria-label="Domanda successiva"><?php forumIcon('next'); ?></button>
                </div>
            <?php endif; ?>
        </div>
        <div aria-live="polite" aria-atomic="true">
            <?php foreach ($voices as $i=>$voice): ?>
                <div class="voice" <?=$i?'hidden':''?>>
                    <h3><?=e($voice['title'])?></h3>
                    <p><?=e($voice['name'])?> aspetta la prima risposta</p>
                    <a class="voice-action" data-read aria-label="Apri la discussione <?=e($voice['title'])?>" href="?p=topic&amp;id=<?=(int)$voice['id']?>">Apri la discussione <span class="arrow" aria-hidden="true"></span></a>
                </div>
            <?php endforeach; ?>
            <?php if (!$voices): ?>
                <div class="voice">
                    <h3>Cosa hai notato durante la pratica di oggi?</h3>
                    <p>Prendi un appunto nel tuo diario privato.</p>
                    <a class="voice-action" href="?p=journal">Apri il diario <span class="arrow" aria-hidden="true"></span></a>
                </div>
            <?php endif; ?>
        </div>
    </section>
<?php }
function activityLinks(array $topics): void {
    $activity = array_filter($topics, fn($t) => $t['last_id']!==null);
    if (!$activity) return;
    usort($activity, fn($a,$b)=>[$b['latest'],$b['last_id']] <=> [$a['latest'],$a['last_id']]); ?>
    <section class="activity">
        <h2>Ultime risposte</h2>
        <?php foreach (array_slice($activity,0,3) as $topic): ?>
            <a data-read href="?p=topic&amp;id=<?=(int)$topic['id']?>&amp;risposta=<?=(int)$topic['last_id']?>#risposta-<?=(int)$topic['last_id']?>">
                <span class="activity-name"><?=e($topic['last_author'])?></span>
                <small><?=e(whenPosted($topic['latest']))?></small>
                <span class="activity-title"><?=e($topic['title'])?></span>
            </a>
        <?php endforeach; ?>
    </section>
<?php }
function discussionReader(): void { ?>
    <dialog class="reader" aria-label="Lettura della discussione">
        <header class="reader-bar">
            <button type="button" class="close-reader" autofocus><?php forumIcon('back'); ?>Indietro</button>
            <a class="open-page">Pagina intera <span class="arrow ne" aria-hidden="true"></span></a>
        </header>
        <p role="status" class="reader-state">Apertura della discussione…</p>
        <div class="reader-content"></div>
    </dialog>
<?php }
