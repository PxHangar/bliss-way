begin;
-- INSERT ... RETURNING must evaluate the new row directly, before it is
-- visible to the stable can_read_topic lookup used by replies.
alter policy topics_read on public.topics using (
 public.can_read_board(board_id) and (not hidden or public.staff_member())
);
commit;
