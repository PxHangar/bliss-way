<?php
if (!defined('BLISS_ENTRY')) { http_response_code(404); exit; }
require __DIR__.'/community-ui.php';

if (!$db): ?>
    <h1 class="portal-title">Community<span>.</span></h1>
    <p class="notice" role="status">Discussioni temporaneamente non disponibili. Riprova più tardi.</p>
    <a class="text-link" href="?p=practice">Vai alla meditazione <span class="arrow" aria-hidden="true"></span></a>
    <?php return;
endif;

$perPage = 15;
$requested = max(1, (int)($_GET['pagina'] ?? 1));
$boards = array_values(array_filter(q('SELECT * FROM boards ORDER BY sort_order,id')->fetchAll(), 'canRead'));
$byName = array_column($boards, null, 'name');
$areas = [];
foreach ($boards as $b) $areas[$b['area']][] = $b;

if ($page==='topic') {
    require __DIR__.'/community-topic.php';
    return;
}

$filter = is_string($_GET['board']??null) ? $_GET['board'] : '';
$selected = $filter!=='' ? ($byName[$filter]??null) : null;
$area = !$selected && is_string($_GET['area']??null) ? $_GET['area'] : '';
if (($filter!=='' && !$selected) || ($area!=='' && !isset($areas[$area]))): ?>
    <h1>Spazio non disponibile</h1><a href="?p=forum">Torna alla community</a>
    <?php return;
endif;

$spaces = !$selected && ($_GET['vista']??'')==='spazi';
$mine = $uid && !$selected && $area==='' && ($_GET['vista']??'')==='mie';
$search = is_string($_GET['q']??null) ? trim($_GET['q']) : '';
$tabs = ['recenti'=>'Recenti','discusse'=>'Più discusse','aperte'=>'Senza risposta'];
$order = is_string($_GET['ordine']??null) && isset($tabs[$_GET['ordine']]) ? $_GET['ordine'] : 'recenti';
$scope = $selected ? [$selected] : ($area!=='' ? $areas[$area] : $boards);
$writable = array_filter($scope, 'canPost');
$params = $selected ? ['board'=>$filter] : ($spaces ? ['vista'=>'spazi'] : ($mine ? ['vista'=>'mie'] : []));
if ($area!=='') $params['area'] = $area;
$searchParams = $params;
if (!$spaces && $order!=='recenti') $searchParams['ordine']=$order;
if ($search!=='') $params['q']=$search;
$names = array_column($scope, 'name');
$marks = implode(',',array_fill(0,count($names),'?'));
$stats = $voices = $mods = $directory = $topics = [];
$total = 0;
$overview = !$params && $order==='recenti' && $requested===1;

if ($names && !$selected) {
    $totals = q("SELECT b.name AS category, COUNT(DISTINCT t.id) AS topics, COUNT(r.id) AS replies,
                 GREATEST(MAX(t.created_at),COALESCE(MAX(r.created_at),MAX(t.created_at))) AS latest
                 FROM topics t JOIN boards b ON b.name=t.category LEFT JOIN replies r ON r.topic_id=t.id AND r.hidden=0
                 WHERE t.hidden=0 AND t.category IN ($marks) GROUP BY b.name
                 ORDER BY latest DESC, b.name".($spaces?'':' LIMIT 5'), $names)->fetchAll();
    $stats = array_column($totals, null, 'category');
}

if ($names && $spaces) {
    $moderators = q("SELECT m.board_id,u.name FROM board_moderators m
                     JOIN users u ON u.id=m.user_id JOIN boards b ON b.id=m.board_id
                     WHERE u.role IN ('moderator','admin','founder') AND u.suspended=0 AND b.name IN ($marks)
                     ORDER BY u.name", $names)->fetchAll();
    foreach ($moderators as $m) $mods[$m['board_id']][] = $m['name'];
    $matches = $search === '' ? $scope : q("SELECT * FROM boards WHERE name IN ($marks)
        AND LOCATE(?,CONCAT_WS(' ',name,area,description))>0 ORDER BY sort_order,id", [...$names,$search])->fetchAll();
    foreach ($matches as $b) {
        if (canRead($b)) $directory[$b['area']][] = $b;
    }
} elseif ($names) {
    // Keep moderated replies out of previews, counts and personal activity.
    $from = 'FROM topics t JOIN users u ON u.id=t.user_id JOIN boards b ON b.name=t.category';
    $where = "WHERE t.hidden=0 AND t.category IN ($marks)";
    $args = $names;
    $unanswered = 't.closed=0 AND b.active=1 AND NOT EXISTS
                   (SELECT 1 FROM replies r WHERE r.topic_id=t.id AND r.hidden=0)';
    if (!$staff) $unanswered .= " AND b.post_access='member'";
    if ($overview) {
        $voices = q("SELECT t.id,t.title,u.name $from $where AND $unanswered AND t.user_id<>?
                     ORDER BY t.created_at DESC,t.id DESC LIMIT 5",[...$names,$uid])->fetchAll();
    }
    if ($order==='aperte') $where .= " AND $unanswered";
    if ($mine) {
        $where .= ' AND (t.user_id=? OR EXISTS
                   (SELECT 1 FROM replies r WHERE r.topic_id=t.id AND r.user_id=? AND r.hidden=0))';
        array_push($args,$uid,$uid);
    }
    if ($search!=='') {
        $where .= " AND LOCATE(?,CONCAT_WS(' ',t.title,t.body,u.name,t.category))>0";
        $args[] = $search;
    }
    $total = (int)q("SELECT COUNT(*) $from $where",$args)->fetchColumn();
    $pages = max(1,(int)ceil($total/$perPage));
    $current = min($pages,$requested);
    $offset = ($current-1)*$perPage;
    $sort = $order==='discusse' ? 'replies DESC' : 't.pinned DESC';
    $topics = q("SELECT t.id,t.user_id,t.title,t.created_at,t.pinned,t.closed,b.active,b.post_access,b.name AS category,u.name,u.role,
        SUBSTR(t.body,1,300) AS preview,
        (SELECT COUNT(*) FROM replies r WHERE r.topic_id=t.id AND r.hidden=0) AS replies,
        COALESCE(lr.created_at,t.created_at) AS latest, lr.id AS last_id,
        SUBSTR(lr.body,1,350) AS last_body, lu.name AS last_author
        $from LEFT JOIN replies lr ON lr.id=(SELECT MAX(r.id) FROM replies r WHERE r.topic_id=t.id AND r.hidden=0)
        LEFT JOIN users lu ON lu.id=lr.user_id
        $where ORDER BY $sort,latest DESC,t.id DESC LIMIT $perPage OFFSET $offset",$args)->fetchAll();
}

forumHeading($searchParams, $search, (bool)$writable);
?>
<div class="portal <?=$spaces?'directory':($overview?'overview':'')?>">
    <?php portalNav($spaces?'spazi':($mine?'mie':($area!==''||$selected?'':'feed')), $area); ?>
    <div class="stream">
        <?php if ($overview) listeningPanel($voices); ?>
        <?php if ($selected || $area!=='' || $mine): ?>
            <div class="scope">
                <a href="<?=$spaces?'?p=forum&amp;vista=spazi':'?p=forum'?>">← <?=$spaces?'Tutti gli spazi':'Bacheca'?></a>
                <h2><?=e($selected['name']??($mine?'Le mie conversazioni':$area))?></h2>
                <?php if ($selected): ?><p><?=e($selected['description'])?></p>
                <?php elseif ($mine): ?><p>Discussioni che hai iniziato o a cui hai risposto.</p><?php endif; ?>
            </div>
        <?php endif; ?>
        <?php if ($selected && !$selected['active']): ?><p class="notice">Spazio archiviato. Puoi leggere le discussioni esistenti.</p>
        <?php elseif ($selected && !$staff && $selected['post_access']==='staff'): ?><p class="notice">In questo spazio può scrivere solo lo staff.</p><?php endif; ?>
        <?php if ($search!==''):
            $matchesCount = $spaces ? array_sum(array_map('count',$directory)) : $total; ?>
            <p class="search-term" role="status"><span><?=$matchesCount?> <?=$matchesCount===1?'risultato':'risultati'?> per “<?=e($search)?>”</span> <a href="<?=e(forumUrl($searchParams))?>#elenco">Cancella ricerca</a></p>
        <?php endif; ?>
        <?php if ($spaces): ?>
            <?php foreach ($directory as $group=>$items): ?>
                <section class="boardgroup <?=areaTone((string)$group)?>">
                    <h2><span class="area-mark" aria-hidden="true"></span><?=e($group)?></h2>
                    <div class="boardgrid">
                        <?php foreach ($items as $b): $row=$stats[$b['name']]??[]; ?>
                            <a class="boardcard" href="<?=e(forumUrl(['board'=>$b['name']]))?>">
                                <span class="boardicon" aria-hidden="true"><?=e($b['icon'])?></span>
                                <span class="arrow ne" aria-hidden="true"></span>
                                <h3><?=e($b['name'])?></h3>
                                <p><?=e($b['description'])?></p>
                                <?php if (!$b['active']): ?><small>Archivio</small><?php endif; ?>
                                <?php if (!empty($mods[$b['id']])): ?><small>Referenti · <?=e(implode(', ', $mods[$b['id']]))?></small><?php endif; ?>
                                <small>Discussioni <?=e($row['topics']??0)?> · Risposte <?=e($row['replies']??0)?></small>
                                <?php if (!empty($row['latest'])): ?><small>Ultima attività · <?=e(whenPosted($row['latest']))?></small><?php endif; ?>
                            </a>
                        <?php endforeach; ?>
                    </div>
                </section>
            <?php endforeach; ?>
            <?php if (!$directory): ?><p class="empty">Nessuno spazio trovato.</p><?php endif; ?>
        <?php else: ?>
            <div class="feed-tools">
                <nav aria-label="Ordina e filtra discussioni">
                    <?php foreach ($tabs as $key=>$label): ?>
                        <a href="<?=e(forumUrl($key==='recenti'?$params:$params+['ordine'=>$key]))?>#elenco" <?=$order===$key?'aria-current="page"':''?>><?=$label?></a>
                    <?php endforeach; ?>
                </nav>
                <button hidden type="button" class="density" aria-pressed="false" aria-label="Vista compatta" title="Vista compatta"><?php forumIcon('dense'); forumIcon('cards'); ?></button>
            </div>
            <?php if ($topics): ?>
                <div class="topics">
                    <?php foreach ($topics as $topic) topicCard($topic); ?>
                </div>
                <?php pageLinks($current,$pages,['p'=>'forum','ordine'=>$order]+$params,'elenco'); ?>
            <?php else: ?>
                <div class="empty">
                    <h2><?=$search!==''?'Nessun risultato':($order==='aperte'?'Nessuna domanda in attesa':($mine?'Non hai ancora partecipato':'Nessuna discussione pubblicata'))?></h2>
                    <?php if ($search!==''): ?><p>Prova con un altro titolo, autore o spazio.</p><?php endif; ?>
                    <a class="text-link" href="?p=forum&amp;vista=spazi#elenco">Esplora gli spazi <span class="arrow" aria-hidden="true"></span></a>
                </div>
            <?php endif; ?>
        <?php endif; ?>
    </div>
    <?php if (!$spaces): ?>
        <aside class="rail" aria-label="Scopri la community">
            <?php if (!$selected && $stats): ?>
                <div class="active-spaces">
                    <h2>Spazi attivi</h2>

                    <?php foreach ($stats as $name=>$row): ?>
                        <a href="<?=e(forumUrl(['board'=>$name]))?>" class="<?=areaTone($byName[$name]['area'])?>">
                            <span class="boardicon" aria-hidden="true"><?=e($byName[$name]['icon'])?></span>
                            <?=e($name)?><span class="count"><?=(int)$row['topics']?><span class="sr-only"> discussioni</span></span>
                        </a>
                    <?php endforeach; ?>
                    <a class="all" href="?p=forum&amp;vista=spazi">Tutti gli spazi <span class="arrow" aria-hidden="true"></span></a>
                </div>
            <?php endif; ?>
            <?php activityLinks($topics); ?>
            <?php if ($selected): ?>
                <a class="all" href="?p=forum&amp;vista=spazi">Tutti gli spazi <span class="arrow" aria-hidden="true"></span></a>
            <?php endif; ?>
        </aside>
        <?php discussionReader(); ?>
    <?php endif; ?>
</div>

<?php if ($writable): ?>
    <form class="compose" id="nuova" method="post" aria-labelledby="compose-title"><?php csrf(); ?>
        <h2 id="compose-title">Nuova discussione</h2>
        <label>Spazio<select name="category" required>
            <?php foreach ($writable as $b): ?><option <?=($_POST['category']??'')===$b['name']?'selected':''?>><?=e($b['name'])?></option><?php endforeach; ?>
        </select></label>
        <label>Titolo<input placeholder="Di cosa vuoi parlare?" name="title" value="<?=e($_POST['title']??'')?>" required maxlength="180"></label>
        <label>Messaggio<textarea placeholder="Condividi una domanda o un’esperienza…" name="body" required maxlength="12000" rows="6"><?=e($_POST['body']??'')?></textarea></label>
        <div class="compose-tools" hidden>
            <button type="button" aria-pressed="false">Anteprima</button>
            <span class="length"></span>
        </div>
        <article class="compose-preview" hidden>
            <small></small><h3></h3><p class="body"></p>
        </article>
        <button name="action" value="topic">Pubblica discussione <span class="arrow" aria-hidden="true"></span></button>
    </form>
<?php endif; ?>
