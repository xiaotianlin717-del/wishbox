-- WishBox 初始种子数据（与 lib/server/db.ts 的 seed 保持一致）
insert into products (id, name, price_cents, description, features, kind) values
  ('theme-heart', '心动主题包', 690, '解锁原创情侣纪念主题，让每一次抽取都更有心动质感。',
    array['4 款情侣专属纪念卡主题','抽取动画主题皮肤','永久保留在已购权益'], 'theme'),
  ('memory-premium', '高级纪念包', 990, '更精致的纪念卡片排版与高清导出，收藏每一段共同回忆。',
    array['高级纪念卡排版','手机壁纸尺寸导出','无水印高清 PNG'], 'memory'),
  ('multi-memory', '多人纪念包', 1990, '为友情盒与家庭盒解锁多人纪念卡与高级回忆功能。',
    array['多人纪念卡模板','家庭 / 友情专属主题','成员贡献纪念页'], 'multi')
on conflict (id) do nothing;

insert into categories (box_id, name, icon) values
  (null, '旅行', '✈'), (null, '美食', '🍜'), (null, '运动', '🏃'), (null, '娱乐', '🎬'),
  (null, '学习', '📚'), (null, '生活', '🌿'), (null, '挑战', '⚡'), (null, '特别纪念', '✳')
on conflict do nothing;
