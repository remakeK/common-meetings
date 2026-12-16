-- Demo accounts share the local test password DemoMeetings2026!
BEGIN;

SELECT pg_advisory_xact_lock(58102605);
LOCK TABLE events IN SHARE ROW EXCLUSIVE MODE;

INSERT INTO users (name, email, password_hash)
SELECT account.name, account.email,
       '$argon2id$v=19$m=65536,t=3,p=4$qTX/tIOgbz/yILid0acZtA$cXsAGPL5WbPZihXVrxj/87EqbS40KUhCd8rZJRyw5CI'
FROM (VALUES
    ('Анна Волкова', 'demo.anna@example.com'),
    ('Илья Соколов', 'demo.ilya@example.com'),
    ('Мария Ким', 'demo.maria@example.com')
    UNION ALL
    SELECT full_name, 'demo.user' || lpad(number::text, 2, '0') || '@example.com'
    FROM unnest(ARRAY[
        'Алексей Орлов', 'Софья Лебедева', 'Михаил Кузнецов', 'Елена Попова',
        'Павел Смирнов', 'Виктория Козлова', 'Роман Новиков', 'Алина Морозова',
        'Кирилл Петров', 'Ольга Фёдорова', 'Никита Волков', 'Дарья Павлова',
        'Артём Семёнов', 'Полина Белова', 'Иван Зайцев', 'Ксения Васильева',
        'Денис Егоров', 'Анастасия Мельникова', 'Максим Макаров', 'Ирина Титова',
        'Даниил Андреев', 'Юлия Громова', 'Сергей Белов', 'Вера Николаева'
    ]) WITH ORDINALITY AS people(full_name, number)
) AS account(name, email)
ON CONFLICT (email) DO NOTHING;

CREATE TEMP TABLE seed_events ON COMMIT DROP AS
SELECT sample.*, users.id AS creator_id
FROM (VALUES
    ('[Демо] Настольные игры', 'Вечер настольных игр. Новички тоже могут присоединиться.',
     'Антикафе на Пятницкой', now() + interval '2 days', 6, 'demo.anna@example.com'),
    ('[Демо] Прогулка по парку', 'Встречаемся у главного входа и гуляем около часа.',
     'Парк Горького', now() + interval '4 days', 2, 'demo.ilya@example.com'),
    ('[Демо] Книжный клуб', 'Обсуждаем любимые книги и выбираем следующую.',
     'Читальный зал', now() + interval '7 days', 8, 'demo.maria@example.com'),
    ('[Демо] Киновечер', 'Смотрели фильм и обсуждали его после сеанса.',
     'Киноклуб на Арбате', now() - interval '3 days', 10, 'demo.anna@example.com'),
    ('[Демо] Встреча новых участников', 'Открытая встреча сообщества с пустым чатом.',
     'Коворкинг на Тульской', now() + interval '5 days', 8, 'demo.maria@example.com')
) AS sample(name, description, location, date, max_participants, email)
JOIN users ON users.email = sample.email;

INSERT INTO seed_events (name, description, location, date, max_participants, email, creator_id)
SELECT '[Демо] ' || topics.title || ' №' || edition.number,
       topics.description, topics.location,
       now() + make_interval(days => (edition.number - 2) * 10 + topics.number::int),
       8 + topics.number::int % 5, creator.email, creator.id
FROM unnest(
    ARRAY['Фотопрогулка', 'Волейбол', 'Разговорный английский', 'Квиз', 'Джазовый вечер',
          'Выставка', 'Беговая тренировка', 'Керамика', 'Велопрогулка', 'Открытый микрофон'],
    ARRAY['Снимаем архитектуру и городские детали.', 'Играем смешанными командами.',
          'Обсуждаем путешествия на английском.', 'Собираем команды для викторины.',
          'Слушаем живую музыку.', 'Смотрим работы молодых художников.',
          'Бежим в спокойном темпе.', 'Лепим небольшие изделия из глины.',
          'Едем по набережной с остановкой на кофе.', 'Читаем тексты и слушаем выступления.'],
    ARRAY['Чистые пруды', 'Стадион у метро', 'Библиотека', 'Арт-кафе', 'Джаз-клуб',
          'Галерея', 'Лужники', 'Мастерская', 'Крымская набережная', 'Культурный центр']
) WITH ORDINALITY AS topics(title, description, location, number)
CROSS JOIN generate_series(1, 3) AS edition(number)
JOIN users AS creator ON creator.email =
    'demo.user' || lpad(((topics.number + 7 * (edition.number - 1) - 1) % 24 + 1)::text, 2, '0') || '@example.com';

-- Reserve the empty chat at the literal ID 30 without replacing an existing event.
INSERT INTO events (id, name, description, location, date, max_participants, creator_id)
SELECT 30, name, description, location, date, max_participants, creator_id
FROM seed_events
WHERE name = '[Демо] Встреча новых участников'
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('events', 'id'),
              greatest((SELECT max(id) FROM events), nextval(pg_get_serial_sequence('events', 'id'))));

INSERT INTO events (name, description, location, date, max_participants, creator_id)
SELECT seed.name, seed.description, seed.location, seed.date, seed.max_participants, seed.creator_id
FROM seed_events AS seed
WHERE seed.name <> '[Демо] Встреча новых участников' AND NOT EXISTS (
    SELECT 1 FROM events
    WHERE events.name = seed.name AND events.creator_id = seed.creator_id
);

CREATE TEMP VIEW seed_event_ids AS
SELECT DISTINCT ON (seed.name) seed.name, events.id, events.creator_id
FROM seed_events AS seed
JOIN events ON events.name = seed.name AND events.creator_id = seed.creator_id
ORDER BY seed.name, events.id;

INSERT INTO user_events (user_id, event_id, attendance_status)
SELECT creator_id, id, 'PRESENT' FROM seed_event_ids
UNION ALL
SELECT users.id, events.id, sample.status
FROM (VALUES
    ('[Демо] Настольные игры', 'demo.ilya@example.com', 'UNKNOWN'),
    ('[Демо] Прогулка по парку', 'demo.maria@example.com', 'UNKNOWN'),
    ('[Демо] Киновечер', 'demo.ilya@example.com', 'UNKNOWN'),
    ('[Демо] Киновечер', 'demo.maria@example.com', 'ABSENT')
) AS sample(event_name, email, status)
JOIN seed_event_ids AS events ON events.name = sample.event_name
JOIN users ON users.email = sample.email
ON CONFLICT (user_id, event_id) DO NOTHING;

INSERT INTO user_events (user_id, event_id, attendance_status)
SELECT participants.id, seed.id,
       CASE
           WHEN events.date > now() THEN 'UNKNOWN'
           WHEN participants.id % 3 = 0 THEN 'ABSENT'
           ELSE 'PRESENT'
       END
FROM seed_event_ids AS seed
JOIN events ON events.id = seed.id
CROSS JOIN LATERAL (
    SELECT users.id
    FROM users
    WHERE users.email LIKE 'demo.user%@example.com' AND users.id <> seed.creator_id
    ORDER BY md5(seed.id::text || ':' || users.id::text)
    LIMIT greatest(0, least(5, events.max_participants -
        (SELECT count(*) FROM user_events WHERE event_id = seed.id)))
) AS participants
ON CONFLICT (user_id, event_id) DO NOTHING;

INSERT INTO chats (event_id)
SELECT id FROM seed_event_ids
ON CONFLICT (event_id) DO NOTHING;

INSERT INTO messages (sender_id, chat_id, content, created_at)
SELECT users.id, events.id, sample.content, now() - sample.age
FROM (VALUES
    ('[Демо] Настольные игры', 'demo.anna@example.com', 'Я принесу две игры.', interval '2 hours'),
    ('[Демо] Настольные игры', 'demo.ilya@example.com', 'Отлично! Я принесу ещё одну.', interval '1 hour'),
    ('[Демо] Киновечер', 'demo.anna@example.com', 'Спасибо всем, кто пришёл!', interval '2 days')
) AS sample(event_name, email, content, age)
JOIN seed_event_ids AS events ON events.name = sample.event_name
JOIN users ON users.email = sample.email
WHERE events.id <> 30 AND NOT EXISTS (
    SELECT 1 FROM messages
    WHERE chat_id = events.id AND sender_id = users.id AND content = sample.content
);

WITH chat_members AS (
    SELECT seed.id AS event_id, array_agg(user_events.user_id ORDER BY user_events.user_id) AS senders
    FROM seed_event_ids AS seed
    JOIN user_events ON user_events.event_id = seed.id
    WHERE seed.id <> 30
    GROUP BY seed.id
), dialogue AS (
    SELECT *
    FROM unnest(ARRAY[
        'Всем привет! Кто уже участвовал в такой встрече?',
        'Я впервые, но давно хотел присоединиться.',
        'Я уже был на похожей встрече. Можно смело приходить без опыта.',
        'Где удобнее собраться перед началом?',
        'Предлагаю встретиться у главного входа.',
        'Отлично, я буду немного заранее.',
        'Сколько времени закладываем на встречу?',
        'Давайте ориентироваться на полтора часа.',
        'Будет возможность присоединиться чуть позже?',
        'Да, просто напиши сюда, когда будешь рядом.',
        'Нужно ли что-нибудь принести?',
        'Вода точно пригодится. Остальное обсудим на месте.',
        'Кто добирается на общественном транспорте?',
        'Я поеду на метро. Можем встретиться у выхода.',
        'Какой выход удобнее?',
        'Тот, который ближе к главному входу. Уточню по карте.',
        'Если кто-то изменит планы, напишите заранее, пожалуйста.',
        'Хорошо. Пока всё в силе.',
        'Можно ли позвать знакомого, если есть свободные места?',
        'Да, пусть запишется через страницу события.',
        'Будем делать перерыв?',
        'Если понадобится, сделаем короткую паузу в середине.',
        'Давайте сверим место по адресу в карточке.',
        'Сверил, всё понятно. Спасибо!',
        'Если я приеду первым, напишу, где стою.',
        'Договорились. У меня уведомления включены.',
        'После встречи можно будет поделиться впечатлениями здесь?',
        'Конечно. Так будет проще придумать следующую встречу.',
        'План понятен, вопросов больше нет.',
        'Тогда до встречи!'
    ]) WITH ORDINALITY AS lines(content, number)
)
INSERT INTO messages (sender_id, chat_id, content, created_at)
SELECT chat_members.senders[1 + (dialogue.number - 1) % cardinality(chat_members.senders)],
       chat_members.event_id, dialogue.content,
       least(now(), events.date) - (31 - dialogue.number) * interval '5 minutes'
FROM chat_members
JOIN events ON events.id = chat_members.event_id
CROSS JOIN dialogue
WHERE NOT EXISTS (
    SELECT 1 FROM messages
    WHERE chat_id = chat_members.event_id AND content = dialogue.content
);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM messages WHERE chat_id = 30) THEN
        RAISE NOTICE 'Event 30 already has messages. Existing messages have been kept.';
    END IF;
END
$$;

DROP VIEW seed_event_ids;
COMMIT;
