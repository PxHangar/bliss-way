<?php
if (!defined('BLISS_ENTRY')) { http_response_code(404); exit; }

function forumUrl(array $params = []): string {
    return '?' . http_build_query(['p'=>'forum'] + $params);
}
function whenPosted(?string $date): string {
    return $date ? date('d/m/Y · H:i', strtotime($date)) : '—';
}
function authorLabel(array $author): void { ?>
    <span class="byline">
        <span class="avatar" aria-hidden="true"><?=e(strtoupper(substr($author['name'], 0, 1)))?></span>
        <span><?=e($author['name'])?><?=staffBadge($author['role'])?></span>
    </span>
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
function forumHeader(string $heading, string $description, bool $write = false): void {
    global $uid, $db; ?>
    <section class="forum-head">
        <div>
            <h1><?=e($heading)?><em>.</em></h1>
            <p><?=e($description)?></p>
        </div>
        <?php if ($write): ?>
            <a class="btn" href="#nuova"><span aria-hidden="true">＋</span> Nuova discussione</a>
        <?php elseif (!$uid && $db): ?>
            <a class="btn" href="?p=login">Accedi per partecipare <span class="arrow ne" aria-hidden="true"></span></a>
        <?php endif; ?>
    </section>
<?php }

$intro = 'Fai una domanda o racconta la tua esperienza di meditazione.';
if (!$db) {
    forumHeader('Community', $intro); ?>
    <p class="notice" role="status">Discussioni temporaneamente non disponibili. Riprova più tardi.</p>
    <a class="text-link" href="?p=practice">Vai alla meditazione <span class="arrow" aria-hidden="true"></span></a>
    <?php return;
}
$perPage = 15;
$requested = max(1, (int)($_GET['pagina'] ?? 1));
if ($page === 'topic'):
    $board = topicBoard($id);
    $topic = canRead($board) ? q('SELECT t.*,u.name,u.role FROM topics t JOIN users u ON u.id=t.user_id WHERE t.id=?', [$id])->fetch() : false;
    if (!$topic || ($topic['hidden'] && !$staff)): ?>
        <h1>Discussione non disponibile</h1><a href="?p=forum">Torna alla community</a>
        <?php return;
    endif;
    $canReply = canPost($board) && !$topic['closed'] && !$topic['hidden'];
    $where = 'r.topic_id=?' . ($staff ? '' : ' AND r.hidden=0');
    $count = (int)q("SELECT COUNT(*) FROM replies r WHERE $where", [$id])->fetchColumn();
    $pages = max(1, (int)ceil($count / $perPage));
    $current = ($_GET['pagina'] ?? '') === 'ultima' ? $pages : min($pages, $requested);
    $offset = ($current-1)*$perPage;
    $replies = q("SELECT r.*,u.name,u.role FROM replies r JOIN users u ON u.id=r.user_id WHERE $where ORDER BY r.id LIMIT $perPage OFFSET $offset", [$id])->fetchAll();
    ?>
    <section class="thread">
        <a class="text-link" href="<?=e(forumUrl(['board'=>$board['name']]))?>">← <?=e($board['name'])?></a>
        <h1><?=e($topic['title'])?></h1>
        <?php if ($topic['hidden']): ?><p class="notice">Discussione nascosta</p><?php endif; ?>
        <article class="post original">
            <div class="meta"><?php authorLabel($topic); ?><small><?=e(whenPosted($topic['created_at']))?></small></div>
            <p class="body"><?=e($topic['body'])?></p>
        </article>
        <div class="thread-tools" id="risposte">
            <h2><?=$count?> <?=$count===1?'risposta':'risposte'?></h2>
            <?php if ($canReply): ?><a href="#rispondi" class="btn">Rispondi ↓</a>
            <?php elseif ($topic['closed'] || !$board['active']): ?><span class="tag">Sola lettura</span>
            <?php elseif (!$uid): ?><a href="?p=login&amp;next=topic&amp;id=<?=$id?>">Accedi per partecipare</a><?php endif; ?>
        </div>
        <?php foreach ($replies as $reply): ?>
            <article class="post" id="risposta-<?=(int)$reply['id']?>">
                <div class="meta"><?php authorLabel($reply); ?><small><?=e(whenPosted($reply['created_at']))?></small></div>
                <?php if ($reply['hidden']): ?><small>Risposta nascosta</small><?php endif; ?>
                <p class="body"><?=e($reply['body'])?></p>
                <?php if ($staff): ?>
                    <form class="inline" method="post"><?php csrf(); ?>
                        <input type="hidden" name="target" value="<?=(int)$reply['id']?>">
                        <button class="outline" name="action" value="admin_reply_hide"><?=$reply['hidden']?'Mostra risposta':'Nascondi risposta'?></button>
                    </form>
                <?php endif; ?>
            </article>
        <?php endforeach; ?>
        <?php pageLinks($current,$pages,['p'=>'topic','id'=>$id],'risposte'); ?>
        <?php if ($canReply): ?>
            <form method="post" id="rispondi"><?php csrf(); ?>
                <label>La tua risposta<textarea name="body" required maxlength="12000"><?=e($_POST['body']??'')?></textarea></label>
                <button name="action" value="reply">Pubblica risposta <span class="arrow" aria-hidden="true"></span></button>
            </form>
        <?php endif; ?>
        <?php if ($uid && !$topic['hidden']): ?>
            <?php if (isset($_GET['reported'])): ?><p class="notice" role="status">Segnalazione inviata.</p><?php endif; ?>
            <details <?=($_POST['action']??'')==='report'?'open':''?>>
                <summary>Segnala discussione</summary>
                <form method="post"><?php csrf(); ?>
                    <label>Motivo<textarea name="reason" maxlength="500" required><?=e($_POST['reason']??'')?></textarea></label>
                    <button class="outline" name="action" value="report">Invia segnalazione</button>
                </form>
            </details>
        <?php endif; ?>
    </section>
    <?php return;
endif;

$boards = array_values(array_filter(q('SELECT * FROM boards ORDER BY sort_order,id')->fetchAll(), 'canRead'));
$filter = is_string($_GET['board']??null) ? $_GET['board'] : '';
$selected = $filter !== '' ? boardFor($filter) : null;
if ($filter !== '' && !canRead($selected)): ?>
    <h1>Spazio non disponibile</h1><a href="?p=forum">Torna alla community</a>
    <?php return;
endif;
$spaces = !$selected && ($_GET['vista']??'') === 'spazi';
$search = is_string($_GET['q']??null) ? trim($_GET['q']) : '';
$scope = $selected ? [$selected] : $boards;
$writable = array_filter($scope, 'canPost');
$params = $selected ? ['board'=>$selected['name']] : ($spaces ? ['vista'=>'spazi'] : []);
forumHeader($selected['name']??'Community', $selected['description']??$intro, (bool)$writable);
if ($selected && !$selected['active']): ?><p class="notice">Spazio archiviato. Puoi leggere le discussioni esistenti.</p><?php endif; ?>

<div class="forum-bar" id="elenco">
    <nav aria-label="Viste della community">
        <?php if ($selected): ?><a href="?p=forum&amp;vista=spazi#elenco">← Tutti gli spazi</a><?php endif; ?>
        <a href="<?=e(forumUrl($selected ? $params : []))?>#elenco" <?=$spaces?'':'aria-current="page"'?>>Discussioni</a>
        <?php if (!$selected): ?>
            <a href="?p=forum&amp;vista=spazi#elenco" <?=$spaces?'aria-current="page"':''?>>Spazi <span><?=count($boards)?></span></a>
        <?php endif; ?>
    </nav>
    <form method="get" action="#elenco" role="search">
        <input type="hidden" name="p" value="forum">
        <?php foreach ($params as $key=>$value): ?><input type="hidden" name="<?=$key?>" value="<?=e($value)?>"><?php endforeach; ?>
        <label for="query" class="sr-only"><?=$spaces?'Cerca uno spazio':'Cerca per titolo, autore o spazio'?></label>
        <input id="query" type="search" name="q" value="<?=e($search)?>" maxlength="100" placeholder="<?=$spaces?'Cerca uno spazio':'Titolo, autore o spazio'?>">
        <button type="submit" aria-label="Cerca"></button>
    </form>
</div>
<?php if ($search !== ''): ?>
    <p class="search-term">Risultati per “<?=e($search)?>” <a href="<?=e(forumUrl($params))?>#elenco">Cancella ricerca</a></p>
<?php endif; ?>
<?php
$names = array_column($scope, 'name');
$marks = implode(',',array_fill(0,count($names),'?'));
if ($spaces):
    $areas = $stats = $mods = [];
    if ($names) {
        $totals = q("SELECT t.category, COUNT(DISTINCT t.id) AS topics, COUNT(r.id) AS replies,
                     GREATEST(MAX(t.created_at),COALESCE(MAX(r.created_at),MAX(t.created_at))) AS latest
                     FROM topics t LEFT JOIN replies r ON r.topic_id=t.id AND r.hidden=0
                     WHERE t.hidden=0 AND t.category IN ($marks) GROUP BY t.category", $names)->fetchAll();
        $stats = array_column($totals, null, 'category');
        $moderators = q("SELECT m.board_id,u.name FROM board_moderators m
                         JOIN users u ON u.id=m.user_id JOIN boards b ON b.id=m.board_id
                         WHERE u.role IN ('moderator','admin','founder') AND u.suspended=0 AND b.name IN ($marks)
                         ORDER BY u.name", $names)->fetchAll();
        foreach ($moderators as $m) $mods[$m['board_id']][] = $m['name'];
        $matches = $search === '' ? $boards : q("SELECT * FROM boards WHERE name IN ($marks)
            AND LOCATE(?,CONCAT_WS(' ',name,area,description))>0 ORDER BY sort_order,id", [...$names,$search])->fetchAll();
        foreach ($matches as $b) {
            if (canRead($b)) $areas[$b['area']][] = $b;
        }
    }
    foreach ($areas as $area=>$items): ?>
        <section class="boardgroup">
            <h2><?=e($area)?></h2>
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
    <?php endforeach;
    if (!$areas): ?><p class="empty">Nessuno spazio trovato.</p><?php endif;
else:
    $topics = [];
    $total = 0;
    if ($names) {
        $where = "FROM topics t JOIN users u ON u.id=t.user_id WHERE t.hidden=0 AND t.category IN ($marks)";
        $args = $names;
        if ($search !== '') {
            $where .= " AND LOCATE(?,CONCAT_WS(' ',t.title,u.name,t.category))>0";
            $args[] = $search;
        }
        $total = (int)q("SELECT COUNT(*) $where",$args)->fetchColumn();
        $pages = max(1,(int)ceil($total/$perPage));
        $current = min($pages,$requested);
        $offset = ($current-1)*$perPage;
        $topics = q("SELECT t.id,t.title,t.pinned,t.closed,t.category,u.name,u.role,
            (SELECT COUNT(*) FROM replies r WHERE r.topic_id=t.id AND r.hidden=0) AS replies,
            COALESCE((SELECT MAX(r.created_at) FROM replies r WHERE r.topic_id=t.id AND r.hidden=0),t.created_at) AS latest
            $where ORDER BY t.pinned DESC,latest DESC,t.id DESC LIMIT $perPage OFFSET $offset",$args)->fetchAll();
    }
    if ($topics): ?>
        <div class="topic-head"><span>Discussioni · <?=$total?></span><span>Risposte</span><span>Ultima attività</span></div>
        <?php foreach ($topics as $topic): ?>
            <article class="topicrow">
                <div>
                    <div class="meta">
                        <?php if ($topic['pinned']): ?><span class="tag pinned">In evidenza</span><?php endif; ?>
                        <?php if ($topic['closed']): ?><span class="tag">Chiusa</span><?php endif; ?>
                        <?php if (!$selected): ?><a class="category" href="<?=e(forumUrl(['board'=>$topic['category']]))?>"><?=e($topic['category'])?></a><?php endif; ?>
                    </div>
                    <h2><a href="?p=topic&amp;id=<?=(int)$topic['id']?>"><?=e($topic['title'])?></a></h2>
                    <?php authorLabel($topic); ?>
                </div>
                <span class="reply-count"><span>Risposte </span><?=(int)$topic['replies']?></span>
                <a class="last" href="?p=topic&amp;id=<?=(int)$topic['id']?>&amp;pagina=ultima#risposte"><span class="sr-only">Ultima attività </span><?=e(whenPosted($topic['latest']))?></a>
            </article>
        <?php endforeach; ?>
        <?php pageLinks($current,$pages,['p'=>'forum','q'=>$search]+$params,'elenco'); ?>
    <?php else: ?>
        <div class="empty">
            <h2><?=$search!==''?'Nessun risultato':'Nessuna discussione pubblicata'?></h2>
            <?php if ($search!==''): ?><p>Prova con un altro titolo, autore o spazio.</p><?php endif; ?>
            <a class="text-link" href="?p=forum&amp;vista=spazi#elenco">Esplora gli spazi <span class="arrow" aria-hidden="true"></span></a>
        </div>
    <?php endif;
endif; ?>
<?php if ($writable): ?>
    <form class="compose" id="nuova" method="post" aria-labelledby="compose-title"><?php csrf(); ?>
        <h2 id="compose-title">Nuova discussione</h2>
        <label>Spazio<select name="category" required>
            <?php foreach ($writable as $b): ?><option <?=($_POST['category']??'')===$b['name']?'selected':''?>><?=e($b['name'])?></option><?php endforeach; ?>
        </select></label>
        <label>Titolo<input name="title" value="<?=e($_POST['title']??'')?>" required maxlength="180"></label>
        <label>Messaggio<textarea name="body" required maxlength="12000" rows="6"><?=e($_POST['body']??'')?></textarea></label>
        <button name="action" value="topic">Pubblica discussione <span class="arrow" aria-hidden="true"></span></button>
    </form>
<?php endif; ?>
