const TONE_MARKS = ['\u0304', '\u0301', '\u030c', '\u0300'];

function plainPinyin(text) {
  return text.toLowerCase().normalize('NFD')
    .replace(/u(?:[\u0300-\u030f])*\u0308/g, 'v').replace(/u:/g, 'v')
    .replace(/[\u0300-\u036f]/g, '').replace(/[\s'’\-。，、！？!?.,;:]+/g, '');
}

function entry(hanzi, pinyin, russian, kind = 'word', topic = 'lesson', alternatives = {}) {
  const syllables = pinyin.split(' ');
  return {
    id: hanzi,
    hanzi, pinyin, russian, kind, topic,
    syllables: syllables.map(plainPinyin),
    tones: syllables.map(syllable => {
      const index = TONE_MARKS.findIndex(mark => syllable.normalize('NFD').includes(mark));
      return index + 1;
    }),
    alternatives
  };
}

function entries(text, kind, topic) {
  return text.trim().split('\n').map(line => entry(...line.split('|'), kind, topic));
}

const WORDS = entries(`
早上|zǎo shang|утром
晚上|wǎn shang|вечером
晚|wǎn|поздний, поздно
晚饭|wǎn fàn|ужин
上午|shàng wǔ|в первой половине дня
中午|zhōng wǔ|в полдень
下午|xià wǔ|после полудня
今天|jīn tiān|сегодня
昨天|zuó tiān|вчера
明天|míng tiān|завтра
现在|xiàn zài|сейчас
几点|jǐ diǎn|во сколько, который час
是|shì|быть, являться
在|zài|быть где-то, в
家|jiā|дом
不|bù|не
没|méi|не было, не сделал
中国|zhōng guó|Китай
小|xiǎo|маленький
大|dà|большой
学生|xué sheng|ученик, студент
吃|chī|есть
好|hǎo|хорошо, хороший
好的|hǎo de|хорошо, договорились
半|bàn|половина
点|diǎn|час на часах
分|fēn|минута на часах
天气|tiān qì|погода
热|rè|горячий, жарко
冷|lěng|холодный, холодно
还是|hái shi|или в вопросе с выбором
写汉字|xiě hàn zì|писать иероглифы
汉语|hàn yǔ|китайский язык
中文|zhōng wén|китайский язык
吗|ma|вопросительная частица в конце фразы
女生|nǚ shēng|девушка, ученица
男生|nán shēng|парень, ученик
女人|nǚ rén|женщина
男人|nán rén|мужчина
女朋友|nǚ péng you|девушка (в отношениях)
男朋友|nán péng you|парень (в отношениях)
朋友|péng you|друг
喜欢|xǐ huan|нравиться, любить
上班|shàng bān|идти на работу, работать
下班|xià bān|заканчивать работу
上次|shàng cì|в прошлый раз
下次|xià cì|в следующий раз
见|jiàn|видеть, увидеться
见面|jiàn miàn|встречаться, видеться
你们|nǐ men|вы
我们|wǒ men|мы
班|bān|класс, учебная группа
多少|duō shao|сколько
个|gè|счётное слово для штук и людей
两|liǎng|два перед счётным словом
几|jǐ|сколько (о небольшом количестве)
看电视|kàn diàn shì|смотреть телевизор
看书|kàn shū|читать книгу
睡觉|shuì jiào|спать
打电话|dǎ diàn huà|звонить по телефону
做饭|zuò fàn|готовить еду
学习|xué xí|учиться, заниматься
听音乐|tīng yīn yuè|слушать музыку
喝茶|hē chá|пить чай
看电影|kàn diàn yǐng|смотреть фильм
爱好|ài hào|увлечение
有|yǒu|иметь, есть
没有|méi yǒu|не иметь, нет
有没有|yǒu méi yǒu|есть или нет
妈妈|mā ma|мама
爸爸|bà ba|папа
姐姐|jiě jie|старшая сестра
起床|qǐ chuáng|вставать после сна
平时|píng shí|обычно
多|duō|много
少|shǎo|мало
小时|xiǎo shí|час как длительность
年|nián|год
楼|lóu|этаж, здание
课|kè|урок
作业|zuò yè|домашнее задание
星期|xīng qī|неделя
出租车|chū zū chē|такси
健身房|jiàn shēn fáng|спортзал
生活|shēng huó|жизнь, жить
学校|xué xiào|школа
回家|huí jiā|возвращаться домой
上学|shàng xué|ходить в школу, учиться
放学|fàng xué|заканчивать школьные занятия на сегодня
上课|shàng kè|быть на занятии
下课|xià kè|закончить занятие
上车|shàng chē|садиться в транспорт
下车|xià chē|выходить из транспорта
上楼|shàng lóu|подниматься наверх
下楼|xià lóu|спускаться вниз
楼上|lóu shàng|наверху
楼下|lóu xià|внизу
上去|shàng qù|подняться туда
上来|shàng lái|подняться сюда
下去|xià qù|спуститься туда
下来|xià lái|спуститься сюда
上大学|shàng dà xué|учиться в университете
上床|shàng chuáng|лечь в кровать
下床|xià chuáng|встать с кровати
听不懂|tīng bu dǒng|не понимаю на слух
听得懂|tīng de dǒng|могу понять на слух
超市|chāo shì|супермаркет
书|shū|книга
水|shuǐ|вода
法国人|fǎ guó rén|француз, француженка
韩国人|hán guó rén|кореец, кореянка
外国人|wài guó rén|иностранец, иностранка
从|cóng|с, от
到|dào|до, прибывать
想|xiǎng|хотеть
觉得|jué de|считать, думать
好玩|hǎo wán|интересно, весело
岁|suì|лет (о возрасте)
号|hào|число месяца
月|yuè|месяц
几月|jǐ yuè|какой месяц
元|yuán|юань
块|kuài|юань (разг.)
角|jiǎo|1/10 юаня
毛|máo|1/10 юаня (разг.)
钱|qián|деньги
多少钱|duō shao qián|сколько стоит
叫|jiào|звать, называться
喝|hē|пить
去|qù|идти, ехать
来|lái|приходить, приезжать
后|hòu|после
和|hé|и, с
一起|yì qǐ|вместе
出门|chū mén|выходить из дома
今年|jīn nián|в этом году
图书馆|tú shū guǎn|библиотека
厨房|chú fáng|кухня
英语|yīng yǔ|английский язык
打游戏|dǎ yóu xì|играть в видеоигры
旅游|lǚ yóu|путешествовать
北京|běi jīng|Пекин
公园|gōng yuán|парк
拍照|pāi zhào|фотографировать
我|wǒ|я
你|nǐ|ты
他|tā|он
她|tā|она
他们|tā men|они
她们|tā men|они (о женщинах)
它|tā|оно, он или она (о предмете или животном)
它们|tā men|они (о предметах или животных)
您|nín|вы (вежливо)
也|yě|тоже
的|de|частица принадлежности
了|le|частица завершённого действия или изменения ситуации
很|hěn|очень
早饭|zǎo fàn|завтрак
好吃|hǎo chī|вкусный, вкусно
汉字|hàn zì|китайские иероглифы
写|xiě|писать
说|shuō|говорить
听|tīng|слушать, слышать
懂|dǒng|понимать
看|kàn|смотреть
买|mǎi|покупать
学|xué|учить, учиться
要|yào|хотеть, нужно
对|duì|правильно, верно
累|lèi|устать, уставший
漂亮|piào liang|красивый
客气|kè qi|быть церемонным
上网|shàng wǎng|выходить в интернет
新鲜|xīn xiān|свежий
知道|zhī dao|знать
开门|kāi mén|открывать дверь
最|zuì|самый, больше всего
认识|rèn shi|знать, быть знакомым
都|dōu|все, оба
什么|shén me|что
做|zuò|делать
这|zhè|это, этот
这个|zhè ge|вот это, этот
这些|zhè xiē|эти
词|cí|слово
人|rén|человек
法国|fǎ guó|Франция
韩国|hán guó|Корея
澳门|ào mén|Макао
你好|nǐ hǎo|привет, здравствуйте
谢谢|xiè xie|спасибо
看动漫|kàn dòng màn|смотреть аниме
牛奶|niú nǎi|молоко
香蕉|xiāng jiāo|банан
商店|shāng diàn|магазин
公司|gōng sī|компания, место работы
拍视频|pāi shì pín|снимать видео
`, 'word', 'lesson');

const PHRASES = entries(`
我的书|wǒ de shū|моя книга
我妈妈的书|wǒ mā ma de shū|книга моей мамы
你的水|nǐ de shuǐ|твоя вода
现在几点？|xiàn zài jǐ diǎn|Который сейчас час?
听得懂吗？|tīng de dǒng ma|Понимаешь на слух?
你说中文|nǐ shuō zhōng wén|ты говоришь по-китайски
你说中文吗？|nǐ shuō zhōng wén ma|Ты говоришь по-китайски?
下次见！|xià cì jiàn|До следующей встречи!
明天见！|míng tiān jiàn|До завтра!
我一天的生活|wǒ yì tiān de shēng huó|Один день из моей жизни
早上八点|zǎo shang bā diǎn|в восемь утра
我来晚了。|wǒ lái wǎn le|Я пришёл поздно.
他来晚了。|tā lái wǎn le|Он пришёл поздно.
我今天来晚了。|wǒ jīn tiān lái wǎn le|Сегодня я пришёл поздно.
现在很晚。|xiàn zài hěn wǎn|Сейчас уже поздно.
太晚了。|tài wǎn le|Слишком поздно.
这个多少钱？|zhè ge duō shao qián|Сколько это стоит?
早上七点半|zǎo shang qī diǎn bàn|в половине восьмого утра
早上八点半|zǎo shang bā diǎn bàn|в половине девятого утра
晚上八点|wǎn shang bā diǎn|в восемь вечера
下午三点|xià wǔ sān diǎn|в три часа дня
晚上七点半|wǎn shang qī diǎn bàn|в половине восьмого вечера
我在家看书。|wǒ zài jiā kàn shū|Я читаю книгу дома.
昨天我回家。|zuó tiān wǒ huí jiā|Вчера я вернулся домой.
我在中国上学。|wǒ zài zhōng guó shàng xué|Я учусь в Китае.
我是学生。|wǒ shì xué sheng|Я ученик.
我是妈妈。|wǒ shì mā ma|Я мама.
超市在楼上。|chāo shì zài lóu shàng|Супермаркет наверху.
我想睡觉。|wǒ xiǎng shuì jiào|Я хочу спать.
我觉得中国很好玩。|wǒ jué de zhōng guó hěn hǎo wán|Мне кажется, в Китае интересно.
你们班有几个学生？|nǐ men bān yǒu jǐ ge xué sheng|Сколько учеников в вашем классе?
你们班有多少个学生？|nǐ men bān yǒu duō shao ge xué sheng|Сколько учеников в вашем классе?
你们班有没有外国人？|nǐ men bān yǒu méi yǒu wài guó rén|В вашем классе есть иностранцы?
你们班有外国人吗？|nǐ men bān yǒu wài guó rén ma|В вашем классе есть иностранцы?
你们班有几个法国人？|nǐ men bān yǒu jǐ ge fǎ guó rén|Сколько французов в вашем классе?
你们班有韩国人吗？|nǐ men bān yǒu hán guó rén ma|В вашем классе есть корейцы?
我们班有两个法国人。|wǒ men bān yǒu liǎng ge fǎ guó rén|В нашем классе двое французов.
有几个韩国人？|yǒu jǐ ge hán guó rén|Сколько корейцев?
有四个韩国人。|yǒu sì ge hán guó rén|Есть четверо корейцев.
今天是九号。|jīn tiān shì jiǔ hào|Сегодня девятое число.
星期一|xīng qī yī|понедельник
星期二|xīng qī èr|вторник
星期三|xīng qī sān|среда
星期四|xīng qī sì|четверг
星期五|xīng qī wǔ|пятница
星期六|xīng qī liù|суббота
星期天|xīng qī tiān|воскресенье
上个星期|shàng ge xīng qī|на прошлой неделе
下个星期|xià ge xīng qī|на следующей неделе
上个月|shàng ge yuè|в прошлом месяце
下个月|xià ge yuè|в следующем месяце
一小时|yì xiǎo shí|один час
一次|yí cì|один раз
一天|yì tiān|один день
一年|yì nián|один год
一小时后|yì xiǎo shí hòu|через час
下课后|xià kè hòu|после занятия
四十九分|sì shí jiǔ fēn|сорок девять минут (на часах)
十六岁|shí liù suì|шестнадцать лет
十六个|shí liù ge|шестнадцать штук или человек
去学校|qù xué xiào|идти в школу
坐出租车|zuò chū zū chē|ехать на такси
我和朋友见面|wǒ hé péng you jiàn miàn|я встречаюсь с другом
说中文|shuō zhōng wén|говорить по-китайски
我五岁|wǒ wǔ suì|мне пять лет
两小时|liǎng xiǎo shí|два часа
做作业|zuò zuò yè|делать домашнее задание
吃早饭|chī zǎo fàn|завтракать
吃午饭|chī wǔ fàn|обедать
吃晚饭|chī wǎn fàn|ужинать
去超市|qù chāo shì|идти в супермаркет
学生在学校学习|xué sheng zài xué xiào xué xí|ученик учится в школе
中国很好玩|zhōng guó hěn hǎo wán|в Китае очень интересно
来我家|lái wǒ jiā|приходи ко мне домой
出租车来了。|chū zū chē lái le|Такси приехало.
到了学校|dào le xué xiào|по прибытии в школу
我的学校很大。|wǒ de xué xiào hěn dà|Моя школа большая.
早饭很好吃。|zǎo fàn hěn hǎo chī|Завтрак вкусный.
这是我一天的生活。|zhè shì wǒ yì tiān de shēng huó|Вот один день из моей жизни.
不喝|bù hē|не пить
不吃|bù chī|не есть
不多|bù duō|немного, мало
不学|bù xué|не учить
不想|bù xiǎng|не хотеть
不小|bù xiǎo|немаленький
不买|bù mǎi|не покупать
不看|bú kàn|не смотреть
不去|bú qù|не идти
不对|bú duì|неправильно
不累|bú lèi|не устать
不要|bú yào|не хотеть, не надо
不漂亮|bú piào liang|некрасивый
不客气|bú kè qi|пожалуйста, не за что
不上网|bú shàng wǎng|не выходить в интернет
不新鲜|bù xīn xiān|несвежий
不知道|bù zhī dao|не знать
不开门|bù kāi mén|не открывать дверь
`, 'phrase', 'lesson');

WORDS.find(word => word.id === '听不懂').alternatives = {1: [4]};
WORDS.find(word => word.id === '学生').alternatives = {1: [1]};
WORDS.find(word => word.id === '还是').alternatives = {1: [4]};
for (const form of ['楼上','楼下','上来','下来','上去','下去']) {
  WORDS.find(word => word.id === form).alternatives = {1: [0]};
}
PHRASES.find(word => word.id === '超市在楼上。').alternatives = {4: [0]};

const DIGITS = '零一二三四五六七八九';
const DIGIT_PINYIN = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];

function numeral(n) {
  if (n < 10) return [DIGITS[n], DIGIT_PINYIN[n]];
  const tens = Math.floor(n / 10), ones = n % 10;
  return [
    (tens === 1 ? '' : DIGITS[tens]) + '十' + (ones ? DIGITS[ones] : ''),
    (tens === 1 ? '' : DIGIT_PINYIN[tens] + ' ') + 'shí' + (ones ? ' ' + DIGIT_PINYIN[ones] : '')
  ];
}

function clockTime(hour, minute) {
  const [h, hp] = hour === 2 ? ['两', 'liǎng'] : numeral(hour);
  const label = hour + ':' + String(minute).padStart(2, '0');
  if (minute === 0) return entry(h + '点', hp + ' diǎn', label, 'time', 'numbers');
  if (minute === 30) return entry(h + '点半', hp + ' diǎn bàn', label, 'time', 'numbers');
  const [m, mp] = numeral(minute);
  const zero = minute < 10;
  return entry(h + '点' + (zero ? '零' : '') + m + '分', hp + ' diǎn ' + (zero ? 'líng ' : '') + mp + ' fēn', label, 'time', 'numbers');
}

const NUMBERS = Array.from({length: 100}, (_, n) => entry(...numeral(n), String(n), 'number', 'numbers'));
const TIMES = Array.from({length: 12}, (_, i) =>
  [0, 5, 10, 15, 25, 30, 35, 40, 45, 49, 50].map(m => clockTime(i + 1, m))
).flat();
const TIME_WORDS = WORDS.filter(word => [
  '早上','晚上','上午','中午','下午','今天','昨天','明天','现在','几点','半','点','分','两','小时','星期'
].includes(word.id));

function yuanPrice(whole, tenth = 0) {
  const [amount, pronunciation] = whole === 2 ? ['两','liǎng'] : whole === 1 ? ['一','yí'] : numeral(whole);
  const [change, changePinyin] = tenth ? numeral(tenth) : ['', ''];
  const label = '¥ ' + whole + (tenth ? ',' + tenth + '0' : '');
  return entry(amount + '块' + change, pronunciation + ' kuài' + (tenth ? ' ' + changePinyin : ''), label, 'price', 'prices');
}

const PRICE_WORDS = WORDS.filter(word => ['元','块','角','毛','钱','多少钱'].includes(word.id));
const PRICE_EXAMPLES = [[2,0],[5,5],[2,5],[8,2],[10,0],[12,8]].map(args => yuanPrice(...args));
const PRICES = [...new Map(PRICE_EXAMPLES.concat(
  [1,2,3,4,5,6,7,8,9,10,11,12,15,18,20].flatMap(whole => Array.from({length:10}, (_, tenth) => yuanPrice(whole,tenth)))
).map(price => [price.id,price])).values()];

const MONTH_WORDS = WORDS.filter(word => ['月','几月','年','今年'].includes(word.id));
const MONTHS = [
  'январь','февраль','март','апрель','май','июнь',
  'июль','август','сентябрь','октябрь','ноябрь','декабрь'
].map((russian,index) => {
  const [month,pinyin] = numeral(index + 1);
  return entry(month + '月',pinyin + ' yuè',russian,'month','months');
});

const DAYS = [
  {zh:'昨天', ru:'вчера', first:'Вчера'},
  {zh:'今天', ru:'сегодня', first:'Сегодня'},
  {zh:'明天', ru:'завтра', first:'Завтра'}
];
const PERIODS = [
  {zh:'早上', ru:'утром', hours:[7,8,9]},
  {zh:'上午', ru:'в первой половине дня', hours:[10,11]},
  {zh:'中午', ru:'в полдень', hours:[12]},
  {zh:'下午', ru:'после полудня', hours:[2,3,4]},
  {zh:'晚上', ru:'вечером', hours:[7,8,9]}
];
const PEOPLE = [
  {zh:'我', ru:'я', first:'Я', verb:0},
  {zh:'我妈妈', ru:'моя мама', first:'Моя мама', verb:1},
  {zh:'我爸爸', ru:'мой папа', first:'Мой папа', verb:1},
  {zh:'我姐姐', ru:'моя старшая сестра', first:'Моя старшая сестра', verb:1},
  {zh:'我爸爸妈妈', ru:'мои родители', first:'Мои родители', verb:2}
];
const ACTIVITIES = [
  {place:'在家', placeRu:'дома', zh:'做饭', ru:'готовить еду', present:['готовлю еду','готовит еду','готовят еду'], past:['готовил(а) еду','готовил(а) еду','готовили еду']},
  {place:'在家', placeRu:'дома', zh:'看书', ru:'читать книгу', present:['читаю книгу','читает книгу','читают книгу'], past:['читал(а) книгу','читал(а) книгу','читали книгу']},
  {place:'在家', placeRu:'дома', zh:'看电视', ru:'смотреть телевизор', present:['смотрю телевизор','смотрит телевизор','смотрят телевизор'], past:['смотрел(а) телевизор','смотрел(а) телевизор','смотрели телевизор']},
  {place:'在家', placeRu:'дома', zh:'听音乐', ru:'слушать музыку', present:['слушаю музыку','слушает музыку','слушают музыку'], past:['слушал(а) музыку','слушал(а) музыку','слушали музыку']},
  {place:'在学校', placeRu:'в школе', zh:'学习', ru:'заниматься', present:['занимаюсь','занимается','занимаются'], past:['занимался(-ась)','занимался(-ась)','занимались']},
  {place:'', placeRu:'в школу', zh:'去学校', ru:'идти в школу', present:['иду в школу','идёт в школу','идут в школу'], past:['ходил(а) в школу','ходил(а) в школу','ходили в школу']}
];

