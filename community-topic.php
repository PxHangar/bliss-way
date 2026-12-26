<?php
if (!defined('BLISS_ENTRY')) { http_response_code(404); exit; }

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
// A specific reply can move off the last page as the conversation grows.
$target = (int)($_GET['risposta']??0);
if ($target > 0) {
    $position = q("SELECT COUNT(*) FROM replies r WHERE $where AND r.id<=?", [$id,$target])->fetchColumn();
    $current = min($pages,max(1,(int)ceil($position / $perPage)));
}
$offset = ($current-1)*$perPage;
$replies = q("SELECT r.*,u.name,u.role FROM replies r JOIN users u ON u.id=r.user_id WHERE $where ORDER BY r.id LIMIT $perPage OFFSET $offset", [$id])->fetchAll();
forumHeading([], '', false, true);
?>
<div class="portal reading">
    <?php portalNav('', ''); ?>
    <section class="thread" id="inizio">
        <?php spaceLink($board['name']); ?>
        <h1><?=e($topic['title'])?></h1>
        <button type="button" class="copy-link" hidden aria-live="polite"><?php forumIcon('link'); ?><span>Copia link</span></button>
        <?php if ($topic['hidden']): ?><p class="notice">Discussione nascosta</p><?php endif; ?>
        <article class="post original">
            <div class="meta"><?php authorLabel($topic); ?><small><?=e(whenPosted($topic['created_at']))?></small></div>
            <p class="body"><?=e($topic['body'])?></p>
        </article>
        <div class="thread-tools" id="risposte">
            <h2><?=$count?> <?=$count===1?'risposta':'risposte'?></h2>
            <?php if ($canReply): ?><a href="#rispondi" class="btn">Rispondi ↓</a>
            <?php elseif ($topic['closed'] || !$board['active'] || $board['post_access']==='staff' || $topic['hidden']): ?><span class="tag">Sola lettura</span>
            <?php elseif (!$uid): ?><a href="?p=login&amp;next=topic&amp;id=<?=$id?>">Accedi per partecipare</a><?php endif; ?>
        </div>
        <?php if ($pages>1 && $current<$pages): ?>
            <a class="text-link" href="?p=topic&amp;id=<?=$id?>&amp;pagina=ultima#ultima">Vai all’ultima risposta ↓</a>
        <?php endif; ?>
        <?php foreach ($replies as $i=>$reply): ?>
            <?php if ($current===$pages && $i===count($replies)-1): ?><span id="ultima"></span><?php endif; ?>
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
    <aside class="rail">
        <nav class="jumps" aria-label="In questa discussione">
            <h2>In questa discussione</h2>
            <a href="#inizio">Messaggio iniziale</a>
            <?php if ($count): ?>
                <a href="#risposte">Risposte <span class="count"><?=$count?></span></a>
                <a href="?p=topic&amp;id=<?=$id?>&amp;pagina=ultima#ultima">Ultima risposta</a>
            <?php endif; ?>
            <?php if ($canReply): ?><a href="#rispondi">Scrivi una risposta</a><?php endif; ?>
        </nav>
    </aside>
</div>
