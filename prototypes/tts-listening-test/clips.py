# The same clip set for every engine: (id, group, text, pinyin, German)
CLIPS = [
    ("w-shui", "Wort", "水", "shuǐ", "Wasser"),
    ("w-cha", "Wort", "茶", "chá", "Tee"),
    ("w-zhege", "Wort", "这个", "zhège", "dieses hier"),
    ("w-maidan", "Phrase", "买单", "mǎidān", "Die Rechnung, bitte"),
    ("w-bula", "Phrase", "不辣", "bú là", "nicht scharf"),
    ("w-xiexie", "Phrase", "谢谢", "xièxie", "Danke"),
    ("w-nihao", "Phrase", "你好", "nǐ hǎo", "Hallo"),
    ("w-chuzuche", "Wort", "出租车", "chūzūchē", "Taxi"),
    ("w-duoshaoqian", "Phrase", "多少钱", "duōshao qián", "Wie viel kostet das?"),
    ("s-1", "Satz", "你好！我要这个。", "Nǐ hǎo! Wǒ yào zhège.", "Hallo! Ich möchte das hier."),
    ("s-2", "Satz", "不辣，谢谢。我要茶。", "Bú là, xièxie. Wǒ yào chá.", "Nicht scharf, danke. Ich möchte Tee."),
    ("s-3", "Satz", "请问，厕所在哪儿？", "Qǐngwèn, cèsuǒ zài nǎr?", "Entschuldigung, wo ist die Toilette?"),
    ("s-4", "Satz", "这个多少钱？", "Zhège duōshao qián?", "Wie viel kostet das?"),
    ("s-5", "Satz", "我是德国人。", "Wǒ shì Déguó rén.", "Ich bin Deutsche(r)."),
    ("t-ma1", "Ton", "妈", "mā (1. Ton)", "Mama"),
    ("t-ma2", "Ton", "麻", "má (2. Ton)", "Hanf / taub"),
    ("t-ma3", "Ton", "马", "mǎ (3. Ton)", "Pferd"),
    ("t-ma4", "Ton", "骂", "mà (4. Ton)", "schimpfen"),
    ("t-cha", "Ton", "茶", "chá (2. Ton)", "Tee"),
    ("t-mai", "Ton", "买", "mǎi (3. Ton)", "kaufen"),
    ("t-la", "Ton", "辣", "là (4. Ton)", "scharf"),
    ("a-xing", "Mehrdeutig", "行", "erwartet: xíng (allein) – oder háng?", "gehen / okay"),
    ("a-yinhang", "Mehrdeutig", "银行", "yínháng", "Bank"),
    ("a-chang", "Mehrdeutig", "长", "erwartet: cháng (allein) – oder zhǎng?", "lang"),
    ("a-changcheng", "Mehrdeutig", "长城", "Chángchéng", "Große Mauer"),
]

# Only for engines that can take phonemes (Kokoro): tone/reading forced explicitly
CLIPS += [
    ("a-chang-forced", "Erzwungen", "长", "cháng (erzwungen)", "lang"),
    ("a-xing-forced", "Erzwungen", "行", "xíng (erzwungen)", "gehen / okay"),
    ("w-bula-forced", "Erzwungen", "不辣", "bú là (Tonänderung erzwungen)", "nicht scharf"),
]
