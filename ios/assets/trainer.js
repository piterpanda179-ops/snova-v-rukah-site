// The shared trainer reads a snapshot synchronously. Serialize its immutable JSON snapshots
// and commit each key with a revision check, so a second window cannot overwrite history.
async function openIosVault(onState){
 const request=indexedDB.open('svr-ios:'+new URL('./',location.href).pathname,1);
 request.onupgradeneeded=()=>{request.result.createObjectStore('vault')};
 const db=await new Promise((ok,fail)=>{request.onsuccess=()=>ok(request.result);request.onerror=()=>fail(request.error);request.onblocked=()=>fail(Error('Закройте другие окна тренажёра.'))});
 const encode=new TextEncoder(),decode=new TextDecoder();
 const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const key=await new Promise((ok,fail)=>{
  const tx=db.transaction('vault','readwrite'),store=tx.objectStore('vault'),read=store.get('key');let chosen;
  read.onsuccess=()=>{chosen=read.result||candidate;if(!read.result)store.add(chosen,'key')};
  tx.oncomplete=()=>ok(chosen);tx.onabort=()=>fail(tx.error);
 });
 const values=new Map(),revisions=new Map(),pending=new Map();
 const names=['h:device','h:home','h:example'];
 await Promise.all(names.map(async name=>{
  const row=await new Promise((ok,fail)=>{const r=db.transaction('vault').objectStore('vault').get(name);r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
  if(!row)return;
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:encode.encode(name)},key,row.cipher);
  const text=decode.decode(data);JSON.parse(text);values.set(name,text);revisions.set(name,row.rev);
 }));
 let writing=null,fault=null;
 async function commit(name,text){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode.encode(name)},key,encode.encode(text));
  const expected=revisions.get(name)||0;
  await new Promise((ok,fail)=>{
   const tx=db.transaction('vault','readwrite'),store=tx.objectStore('vault'),r=store.get(name);let conflict=false;
   r.onsuccess=()=>{if((r.result?.rev||0)!==expected){conflict=true;tx.abort();return}store.put({iv,cipher,rev:expected+1},name)};
   tx.oncomplete=ok;tx.onabort=()=>fail(conflict?Error('conflict'):tx.error||Error('write'));
  });
  revisions.set(name,expected+1);
 }
 function flush(){
  if(writing)return writing;
  writing=Promise.resolve().then(async()=>{
   try{onState('saving');while(pending.size){const [name,text]=pending.entries().next().value;await commit(name,text);if(pending.get(name)===text)pending.delete(name)}fault=null;onState('saved');return true}
   catch(e){fault=e?.message==='conflict'?'conflict':'failed';onState(fault);return false}
   finally{writing=null}
  });return writing;
 }
 db.onversionchange=()=>{db.close();fault='conflict';onState(fault)};
 return {
  get(name,fallback){return values.has(name)?JSON.parse(values.get(name)):fallback},
  put(name,text){if(fault||!names.includes(name))return false;if(values.get(name)===text)return true;values.set(name,text);pending.set(name,text);flush();return true},
  flush, retry(){if(fault==='conflict')return Promise.resolve(false);fault=null;return flush()}
 };
}
window.iosVault={async open(onState){Object.assign(this,await openIosVault(onState))}};

const pictureUrls={"apple": "assets/art/illapple.webp", "bag": "assets/art/illbag.webp", "balance": "assets/art/illbalance.webp", "beacon": "assets/art/illbeacon.webp", "berry": "assets/art/illberry.webp", "bird": "assets/art/illbird.webp", "boat": "assets/art/illboat.webp", "book": "assets/art/illbook.webp", "bottle": "assets/art/illbottle.webp", "bowl": "assets/art/illbowl.webp", "brick": "assets/art/illbrick.webp", "bridge": "assets/art/illbridge.webp", "brush": "assets/art/illbrush.webp", "buoy": "assets/art/illbuoy.webp", "butterfly": "assets/art/illbutterfly.webp", "button": "assets/art/illbutton.webp", "cake": "assets/art/illcake.webp", "call": "assets/art/illcall.webp", "car": "assets/art/illcar.webp", "carrot": "assets/art/illcarrot.webp", "case": "assets/art/illcase.webp", "clock": "assets/art/illclock.webp", "cloth": "assets/art/illcloth.webp", "coin": "assets/art/illcoin.webp", "coral": "assets/art/illcoral.webp", "crane": "assets/art/illcrane.webp", "crate": "assets/art/illcrate.webp", "dial": "assets/art/illdial.webp", "dock": "assets/art/illdock.webp", "egg": "assets/art/illegg.webp", "expedition": "assets/art/illexpedition.webp", "fish": "assets/art/illfish.webp", "flag": "assets/art/illflag.webp", "flower": "assets/art/illflower.webp", "frame": "assets/art/illframe.webp", "garage": "assets/art/illgarage.webp", "garden": "assets/art/illgarden.webp", "gate": "assets/art/illgate.webp", "gem": "assets/art/illgem.webp", "gift": "assets/art/illgift.webp", "honey": "assets/art/illhoney.webp", "house": "assets/art/illhouse.webp", "ink": "assets/art/illink.webp", "key": "assets/art/illkey.webp", "kitchen": "assets/art/illkitchen.webp", "lamp": "assets/art/illlamp.webp", "leaf": "assets/art/illleaf.webp", "letter": "assets/art/illletter.webp", "lily": "assets/art/illlily.webp", "lock": "assets/art/illlock.webp", "market": "assets/art/illmarket.webp", "message": "assets/art/illmessage.webp", "moon": "assets/art/illmoon.webp", "music": "assets/art/illmusic.webp", "ocean": "assets/art/illocean.webp", "paint": "assets/art/illpaint.webp", "pan": "assets/art/illpan.webp", "parasol": "assets/art/illparasol.webp", "parking": "assets/art/illparking.webp", "pastry": "assets/art/illpastry.webp", "pattern": "assets/art/illpattern.webp", "phone": "assets/art/illphone.webp", "pillar": "assets/art/illpillar.webp", "planet": "assets/art/illplanet.webp", "plank": "assets/art/illplank.webp", "plate": "assets/art/illplate.webp", "pot": "assets/art/illpot.webp", "pottery": "assets/art/illpottery.webp", "reed": "assets/art/illreed.webp", "restore": "assets/art/illrestore.webp", "river": "assets/art/illriver.webp", "rock": "assets/art/illrock.webp", "scale": "assets/art/illscale.webp", "setcafe": "assets/art/illsetcafe.webp", "setgarden": "assets/art/illsetgarden.webp", "setkitchen": "assets/art/illsetkitchen.webp", "setreef": "assets/art/illsetreef.webp", "setsky": "assets/art/illsetsky.webp", "setstudio": "assets/art/illsetstudio.webp", "settown": "assets/art/illsettown.webp", "setwater": "assets/art/illsetwater.webp", "setworkshop": "assets/art/illsetworkshop.webp", "sew": "assets/art/illsew.webp", "shell": "assets/art/illshell.webp", "shoe": "assets/art/illshoe.webp", "spool": "assets/art/illspool.webp", "star": "assets/art/illstar.webp", "stars": "assets/art/illstars.webp", "tea": "assets/art/illtea.webp", "teapot": "assets/art/illteapot.webp", "tent": "assets/art/illtent.webp", "ticket": "assets/art/illticket.webp", "time": "assets/art/illtime.webp", "train": "assets/art/illtrain.webp", "vase": "assets/art/illvase.webp", "wave": "assets/art/illwave.webp", "wheel": "assets/art/illwheel.webp", "window": "assets/art/illwindow.webp", "workshop": "assets/art/illworkshop.webp", "write": "assets/art/illwrite.webp", "zip": "assets/art/illzip.webp"};
const chapters={
"tea":[
["Утренний чай","Поставьте чашку на блюдце у окна.","UB","plate","kitchen"],
["Завтрак","Обнесите чашку вокруг завтрака к краю салфетки.","PKD","pastry","kitchen"],
["Рабочий стол","Пронесите чай между раскрытыми книгами к лампе.","UGIE","book","studio"],
["Чай на террасе","Проведите чашку через проход между кадками.","AFRX","pot","garden"],
["Семейный обед","Отнесите чай сначала к синей, затем к янтарной салфетке.","UGD/DNS","plate","kitchen"],
["Кондитерская","Обогните витрину с пирожными. Поставьте чашку на стойку.","TKGBC","cake","cafe"],
["Летнее кафе","Подайте чай на дальний столик, затем к навесу.","AQI/ICF","parasol","cafe"],
["Чайная церемония","Перенесите чашку с чайного столика на подставку, потом гостю.","URM/MHD","teapot","studio"],
["Праздничный стол","Расставьте три чашки по очереди вокруг праздничного блюда.","PHB/BNJ/JRX","cake","kitchen"],
["Мастер чаепития","Подайте чай у окна, на террасе и у чайника, не задевая сервиз.","UGC/CIT/TRV","teapot","cafe"]],
"river":[["Тихая заводь","Подведите лодку к деревянным мосткам.","UB","dock","water"],["Камышовая протока","Пройдите изгиб между зарослями.","AFRX","reed","water"],["Письмо рыбаку","Зайдите за письмом и доставьте его на другой берег.","UKH/HNE","letter","water"],["Под мостом","Пройдите под аркой к восточному причалу.","PMJ","bridge","town"],["Остров кувшинок","Обогните остров справа.","VSIHC","lily","water"],["Два берега","Переправьте груз туда и вернитесь к лодочной станции.","ALR/RHC","crate","water"],["Бухта маяка","Найдите вход в бухту между камнями.","UKGMTE","beacon","water"],["Плавучий рынок","Посетите два торговых причала.","AHO/ORV","market","town"],["Закатная регата","Пройдите повороты между буями.","UEIRL","buoy","water"],["Речная почта","Развезите три письма и закончите путь у маяка.","UGC/CNO/ORX","letter","water"]],
"balance":[["Шар на подносе","Удержите шар над серединой подноса.","LM","plate","kitchen"],["Весы лавочника","Уравновесьте шар на левой чаше.","BG","scale","cafe"],["Мельничный жёлоб","Приведите шар к круглому карману.","UN","wheel","workshop"],["Две лунки","Задержите шар в первой лунке, затем во второй.","FL/LR","bowl","studio"],["Лаборатория","Стабилизируйте образец у отметки на столе.","XH","bottle","workshop"],["Мостик","Удержите груз у въезда и у съезда с мостика.","QG/GI","bridge","garden"],["Ювелирный стол","Совместите камень с гнездом оправы.","SM","gem","studio"],["Пекарня","Взвесьте две порции по очереди.","CN/NL","pastry","cafe"],["Орбитальный стенд","Остановите шар у каждой из двух станций.","VH/HS","planet","sky"],["Три испытания","Стабилизируйте шар у трёх разных меток.","AG/GN/NR","scale","workshop"]],
"crane":[["Первый груз","Поставьте ящик на площадку.","UC","crate","workshop"],["Порт","Проведите контейнер над настилом к складу.","PKD","dock","water"],["Фундамент","Уложите два блока по очереди.","VGH/HNT","brick","town"],["Стекольный цех","Переместите стекло к опоре и дождитесь остановки.","AHNS","window","workshop"],["Мостовая балка","Подведите балку к дальней опоре моста.","UQIE","bridge","town"],["Железная дорога","Загрузите две платформы по порядку.","AGL/LRT","train","town"],["Судоверфь","Поднимите груз через узкий проход к причалу.","VCINJ","boat","water"],["Часовая башня","Уложите корпус и циферблат на разные опоры.","UBI/IRS","clock","town"],["Оранжерея","Доставьте кадки к двум отметкам у теплицы.","KHD/DNR","pot","garden"],["Большая стройка","Перенесите три груза между зонами площадки.","UGB/BIT/TRX","brick","town"]],
"parking":[["Свободное место","Остановитесь в свободном парковочном месте.","PM","car","town"],["Возле дома","Огибая клумбу, остановитесь у дома.","UQH","house","town"],["У магазина","Заедьте на площадку разгрузки у витрины.","AFRN","market","town"],["Гараж","Проведите машину через въезд к отметке в гараже.","TNIH","garage","workshop"],["Двор","Объедьте горшки и припаркуйтесь у скамьи.","VIHGF","pot","garden"],["Параллельная парковка","Встаньте вдоль тротуара между ориентирами.","UGHI","car","town"],["Подземный паркинг","Спуститесь по двум секциям к месту у колонны.","AGM/MNX","pillar","workshop"],["Задний ход","Направляйте заднюю часть автомобиля к отметке.","DNRS","garage","town"],["Узкая улочка","Проедьте два поворота вдоль фасадов.","VKGHNT","house","town"],["Городской маршрут","Сделайте три остановки: рынок, двор и гараж.","UHC/CIJ/JRX","market","town"]],
"workshop":[["Колёсная пара","Установите колёса в отмеченные гнёзда.","AF:IT","wheel","workshop"],["Скворечник","Соберите стенки домика для птиц.","UV:BC","house","garden"],["Настольные часы","Вставьте детали часового механизма.","AP:DS","clock","studio"],["Фонарь","Соберите корпус и ручку фонаря.","KV:HN","lamp","workshop"],["Скамья","Соедините сиденье и опоры по номерам.","AUP:CIT","plank","garden"],["Рамка","Разместите элементы рамы вокруг картины.","ABU:NTS","frame","studio"],["Игрушечный поезд","Соберите детали вагонов.","FUQ:DIJ","train","workshop"],["Гончарный круг","Поставьте детали на их подставки.","UVK:SIC","bowl","studio"],["Витрина лавки","Разместите четыре элемента витрины.","AFPU:DITX","window","cafe"],["Модель моста","Соберите настил и пролёты по порядку.","ABUV:HINR","bridge","workshop"]],
"kitchen":[["Миска теста","Смешайте тесто по кругу.","CHNRLGC","bowl","kitchen"],["Ягодный крем","Заверните крем от края к середине.","BGQSNIDHM","berry","kitchen"],["Омлет","Размешайте яйца широкой восьмёркой.","GHLRNIMLG","egg","kitchen"],["Глазурь","Проведите глазурью волнистую полосу.","KGBMIDOT","cake","cafe"],["Блины","Разлейте тесто широким и малым кругом.","BDSQGB/BHNMH","pan","kitchen"],["Печенье","Обведите фигурную выемку.","CHIRXSQGLHC","pastry","cafe"],["Суп с зеленью","Пройдите вдоль бортика и вернитесь к центру.","MGCINSQLM","pot","kitchen"],["Крендель","Повторите петли кренделя по меткам.","VGHNILQSM","pastry","cafe"],["Сливочный узор","Нарисуйте на десерте две разные завитушки.","PHCILM/MRXSNI","cake","cafe"],["Семейный рецепт","Замесите, раскатайте и украсьте тесто.","BDSQGB/PGIOT/UKHNR","bowl","kitchen"]],
"sew":[["Прямой шов","Соедините отверстия вдоль края ткани.","KLMNO","spool","workshop"],["Карман","Обшейте три края кармана.","GQSI","cloth","workshop"],["Пуговица","Проведите нить через четыре отверстия крестом.","GSIQG","button","studio"],["Листок","Вышейте контур листа.","FHNRLF","leaf","garden"],["Флажки","Сшейте цепочку треугольных флажков.","AFBHCDJ","flag","studio"],["Лоскуток","Закрепите две стороны заплаты.","BDS/BQS","cloth","workshop"],["Вышитая волна","Следуйте волнистой строчке.","PGHMNID","wave","water"],["Звезда на ткани","Пройдите лучи узора по номерам.","CSFJQC","star","studio"],["Крылья бабочки","Вышейте два крыла по очереди.","MABLM/MEJSM","butterfly","garden"],["Подарочная салфетка","Сделайте кайму, уголок и узор в центре.","ABCDJ/JTSRQ/QGHNM","spool","cafe"]],
"key":[["Дверной замок","Поверните ключ к первой выемке.","KGB","key","studio"],["Калитка","Поверните ручку от верхней метки вправо.","CHIN","gate","garden"],["Почтовый ящик","Откройте крышку короткой обратной дугой.","TID","letter","town"],["Шкатулка","Откройте первую и вторую защёлку.","QLH/HNS","gem","studio"],["Склад","Проведите бородку по нижней дуге.","FQRXSN","crate","workshop"],["Часы с заводом","Поверните заводной ключ по кругу.","BDSQGB","clock","studio"],["Музыкальная коробка","Заведите механизм и поверните фиксатор обратно.","GCHNR/NHC","music","studio"],["Оранжерея","Откройте две разные оконные ручки.","PQLG/DINS","window","garden"],["Мастерская","Пройдите дугу и вернитесь в центральную выемку.","KCISRNM","wheel","workshop"],["Связка смотрителя","Откройте калитку, кладовую и шкатулку.","QGH/HNS/SRM","key","town"]],
"case":[["На прогулку","Разложите вещи в маленькую сумку.","UP:DI","bag","studio"],["На пляж","Упакуйте пляжный набор.","AB:RX","parasol","water"],["В школу","Положите тетради в нужные отделения.","KU:HN","book","studio"],["Пикник","Уложите посуду в корзину.","AFV:IRS","plate","garden"],["В поезд","Разместите дорожные вещи по номерам.","UQP:CDI","train","town"],["На этюды","Соберите коробку художника.","FAV:NST","brush","studio"],["В поход","Уложите снаряжение в боковые карманы.","BAU:INX","tent","garden"],["В мастерскую","Разложите инструменты по ячейкам.","KUV:CTJ","spool","workshop"],["На ярмарку","Разместите четыре подарка в сумке.","ABPU:INXS","gift","cafe"],["Большое путешествие","Подготовьте четыре отделения к отъезду.","AFQV:DJST","bag","town"]],
"stars":[["Стрела","Соедините звёзды стрелы.","PMLHD","star","sky"],["Ковш","Зажгите ручку и чашу ковша.","PGHINO","bowl","sky"],["Лебедь","Проложите линию от крыла к хвосту.","AFMCR","bird","sky"],["Дом астронома","Обведите крышу и стены созвездия.","KCHSQK","house","sky"],["Парус","Проведите провод по мачте и парусу.","VBCDQV","boat","sky"],["Рыбы","Свяжите две звёздные группы.","KBGMLK/MIDSNM","fish","sky"],["Корона","Подсветите зубцы небесной короны.","AFBRCJD","gem","sky"],["Часовой круг","Замкните обод, затем зажгите стрелку.","BDSQGB/BMR","clock","sky"],["Маяк","Восстановите башню и луч.","VGHIXV/HJE","beacon","sky"],["Карта неба","Соедините три созвездия в атлас.","UGC/CHON/NRX","planet","sky"]],
"music":[["Первая доля","Дайте плавный взмах сверху вниз.","CHMR","music","studio"],["Вальс","Очертите треугольник в три доли.","CQSC","spool","studio"],["Марш","Чередуйте короткие прямые взмахи.","BGQHDS","flag","town"],["Колыбельная","Ведите руку мягкой волной.","PLGHNIS","moon","sky"],["Дуэт","Дайте вступление слева, затем справа.","BQLH/DNSM","music","studio"],["Полька","Повторите чередование высоких и низких долей.","AGBRCSD","shoe","cafe"],["Речной хор","Пройдите две широкие дуги.","KGCHM/MINTO","wave","water"],["Камерный зал","Закончите фразу замкнутым жестом.","CGQSNHMC","lamp","studio"],["Репетиция","Покажите музыкантам медленную и отрывистую фразы.","PHINS/SLBGM","clock","studio"],["Финал концерта","Дайте вступление, проведите мелодию и снимите звук.","BMR/RGHDJ/JNS","music","cafe"]],
"train":[["К платформе","Проведите поезд на первую платформу.","KLMNO","train","town"],["Пригород","Выберите ветку к станции в саду.","UGHIE","pot","garden"],["Почтовый вагон","Посетите почту, затем конечную станцию.","AHM/MNX","letter","town"],["Переезд","Переведите поезд через диагональный переезд.","VQMIJ","gate","town"],["Горная ветка","Пройдите серпантин до депо.","PGBDINX","rock","garden"],["Товарный двор","Зайдите под погрузку и на запасной путь.","UKH/HOT","crate","workshop"],["Вдоль реки","Следуйте излучине до моста.","AFQRNHDE","bridge","water"],["Кольцевая","Замкните кольцо вокруг станции.","BDSQGB","clock","town"],["Ночной экспресс","Проедьте два участка до маяка.","ULHD/DNTS","beacon","sky"],["Три станции","Соедините вокзал, мастерскую и порт.","PGC/CIT/TRV","train","town"]],
"ink":[["Уголок","Запомните угол и повторите его.","BQS","book","studio"],["Галочка","Повторите два штриха галочки.","KRI","ink","studio"],["Арка","Запомните плавный подъём и спуск.","PGCHT","bridge","garden"],["Конверт","Повторите ломаную на конверте.","AFMJE","letter","studio"],["Домик","Нарисуйте по памяти контур домика.","QGCHISQ","house","town"],["Волна","Воспроизведите волнистую подпись.","PGHMRNI","wave","water"],["Два знака","Запомните петлю, затем отдельный росчерк.","GHNMLG/KMRD","ink","studio"],["Лента","Повторите перекрещенную ленту.","GIRQLHG","gift","cafe"],["Открытка","Нарисуйте солнце и луч на открытке.","BHNRLGB/HCE","star","garden"],["Автограф","Соберите подпись из трёх запомненных частей.","UGMHD/DNRM/MST","ink","studio"]],
"butterfly":[["Ромашка","Сопроводите бабочку к цветку.","UGC","flower","garden"],["У пруда","Следуйте за полётом над водой.","PHRNE","lily","water"],["Лаванда","Проведите бабочку вдоль цветущего ряда.","KGHNIS","flower","garden"],["Под яблоней","Проследите дугу под кроной.","VGCHT","apple","garden"],["Два цветка","Сопроводите два перелёта между цветами.","AHM/MRS","pot","garden"],["Над изгородью","Следуйте вверх и вниз через просветы.","PGBRHJ","gate","garden"],["На террасе","Проведите бабочку петлёй вокруг столика.","BDSQGH","parasol","cafe"],["Ночной мотылёк","Следуйте за мотыльком к фонарю.","USNHGB","lamp","sky"],["Оранжерея","Посетите два крыла теплицы.","FQMI/INRX","window","garden"],["Цветущий луг","Сопроводите три коротких перелёта.","KGB/BHNE/ETR","butterfly","garden"]],
"restore":[["Рама","Очистите два угла картины.","U:BI","frame","studio"],["Натюрморт","Очистите участки у блюда и фруктов.","P:CHS","apple","kitchen"],["Пейзаж","Уберите пыль с воды и берегов.","A:IOR","wave","water"],["Старинные часы","Пройдите участки вокруг циферблата.","V:BDNS","clock","studio"],["Мозаика","Очистите фрагменты узора по всему полю.","D:FIRX","gem","workshop"],["Портрет птицы","Восстановите фон вокруг крыльев.","P:BINS","bird","garden"],["Морской этюд","Очистите нижние и верхние участки холста.","E:FQRN","boat","water"],["Цветочная роспись","Очистите рамку и отдельный цветок.","U:BCD/S:GL","flower","cafe"],["Городская панорама","Раскройте силуэты вдоль горизонта.","V:FBHJD","house","town"],["Выставка","Подготовьте три небольших полотна.","U:BH/H:NS/S:QL","frame","studio"]],
"pottery":[["Блюдце","Выровняйте внешний край блюдца.","KGCHINO","plate","workshop"],["Чашка","Пройдите от горлышка к донцу и обратно.","BGLRNI","tea","kitchen"],["Кувшин","Сформируйте узкое горлышко и круглые бока.","BHLQXSNID","bottle","studio"],["Пиала","Проведите инструмент по широкой чаше.","AFQRSTJ","bowl","cafe"],["Ваза","Выровняйте горлышко и основание отдельно.","BHCID/GLQXSN","vase","studio"],["Горшок для цветов","Сделайте ровный борт и конусное дно.","ABCDJNSQGF","pot","garden"],["Чайник","Обведите корпус, затем ручку.","BHINSQLG/INOTN","teapot","kitchen"],["Подсвечник","Пройдите узкую ножку и широкий поддон.","CHMRQVSXN","lamp","studio"],["Амфора","Сформируйте профиль и две ручки.","BGLQXSNID/GFKL/INJO","vase","workshop"],["Сервиз","Закончите чашу, блюдце и крышку.","FGQRNI/KLRSNO/GCHID","bowl","cafe"]],
"garden":[["Первый цветок","Доставьте воду к первому ростку.","U:H","flower","garden"],["Полив клумбы","Полейте три цветка в разных частях клумбы.","A:GRI","flower","garden"],["Овощные грядки","Посетите каждую грядку, пополняя лейку у источника.","V:BHDN","carrot","garden"],["Теплица","Полейте растения в двух секциях.","P:GC/C:NS","window","garden"],["Сбор ягод","Соберите ягоды с отмеченных кустов в корзину.","K:BDRS","berry","garden"],["Фруктовый сад","Соберите плоды с деревьев у дорожки.","U:GHIO","apple","garden"],["Пересадка","Перенесите рассаду от грядки к горшкам.","B:QS/S:ID","pot","studio"],["Букет","Соберите цветы и отнесите композицию к столу.","V:GHD/D:NR","flower","cafe"],["Сухой сад","Наполните лейку и полейте два ряда саженцев.","A:QRS/S:BHI","reed","garden"],["Собственный парк","Посадите, полейте и соберите плоды в трёх уголках парка.","U:GH/H:NS/S:QL","apple","garden"]],
"expedition":[["Тропа","Соедините две стоянки через тропу.","UGHD","tent","garden"],["Переправа","Пройдите вдоль берега к переправе.","AFMNT","bridge","water"],["Лесная поляна","Зайдите на поляну и к палатке.","PKH/HIE","tent","garden"],["К маяку","Пройдите поворот у смотровой площадки.","VQHDE","beacon","water"],["Горный перевал","Преодолейте изгибы тропы.","UGBCINX","rock","garden"],["Старая карта","Сверьте две части маршрута у указателей.","AHN/NRV","letter","studio"],["Каньон","Проследите узкую извилистую долину.","VBHGLRST","rock","garden"],["Ночная стоянка","Следуйте огням к палатке.","UKGCINO","lamp","sky"],["Острова","Посетите две группы островов.","AGQ/RNJD","boat","water"],["Кругосветный путь","Проложите три участка пути по карте.","PGC/CHJ/JRX","planet","studio"]],
"ocean":[["Ракушка","Остановитесь над первым образцом.","U:H","shell","water"],["Кораллы","Осмотрите две колонии кораллов.","A:NR","coral","reef"],["Рыбы лагуны","Замрите у трёх мест наблюдения.","V:BIS","fish","water"],["Затонувший груз","Найдите образцы возле ящиков.","D:FQX","crate","reef"],["Звёзды на дне","Исследуйте звёзды вдоль песчаной косы.","K:CHOT","star","reef"],["Подводный сад","Задержитесь у каждого растения.","P:BIDR","reed","water"],["Глубокая бухта","Соберите две группы образцов.","U:HL/L:NT","shell","reef"],["Ночная съёмка","Остановитесь у светящихся объектов.","V:GCJX","lamp","reef"],["Карта глубин","Осмотрите четыре точки вокруг рифа.","B:FINS","rock","reef"],["Морская экспедиция","Исследуйте мелководье, риф и дно бухты.","U:BC/C:NO/O:RS","boat","reef"]],
"call":[["Домашний телефон","Сдвиньте трубку вправо к ответу.","LN","phone","studio"],["Домофон","Поднимите трубку по вертикальной направляющей.","RH","gate","town"],["Звонок из сада","Проведите ответ по наклонной дорожке.","QI","pot","garden"],["В студии","Доведите ползунок до угла и вправо.","QGN","music","studio"],["Кафе на связи","Ответьте на звонок и переведите его к стойке.","KLM/MID","tea","cafe"],["Дежурная станция","Сдвиньте ответ влево вокруг индикатора.","JHL","lamp","workshop"],["Речной пост","Примите вызов по извилистой линии.","PGHNS","boat","water"],["Ночной звонок","Проведите от нижней кнопки к месяцу.","XRHBC","moon","sky"],["Два абонента","Ответьте слева, затем переключите линию.","AGM/MOT","house","town"],["Коммутатор","Соедините три короткие линии.","KGH/HIN/NRX","phone","studio"]],
"dial":[["Добавочный","Наберите добавочный номер игровой мастерской.","204","phone","workshop"],["Билетная касса","Введите номер, напечатанный на билете.","5813","ticket","town"],["Заказ в кафе","Наберите номер столика и заказа.","7206","tea","cafe"],["Доставка","Введите код с коробки.","90641","crate","town"],["Пункт проката","Наберите номер лодочной станции.","31857","boat","water"],["Почта","Перенесите цифровой код с конверта.","460289","letter","studio"],["Теплица","Введите код отделения теплицы.","852046","pot","garden"],["Справочная","Наберите игровой номер справочной.","7014593","book","studio"],["Диспетчер","Введите номер из расписания.","39620184","train","town"],["Записная книжка","Наберите длинный контакт с карточки.","0472916385","phone","cafe"]],
"lock":[["Калитка сада","Поверните ручку до открытой метки.","9,12","gate","garden"],["Шкатулка","Поверните вправо, затем верните ключ к защёлке.","12,3,1","gem","studio"],["Велозамок","Поверните цилиндр против часовой стрелки.","6,2","wheel","town"],["Шкафчик","Откройте два поворотных фиксатора.","3,6,9","key","workshop"],["Дверца буфета","Поверните латунную ручку вверх.","8,1","plate","kitchen"],["Навесной замок","Поверните до первой и обратной метки.","10,4,2","gate","town"],["Комод","Пройдите три положения замка.","2,7,5,9","bag","studio"],["Витрина","Пройдите две засечки на стеклянной створке.","5,11,3","window","cafe"],["Архив","Откройте кодовый диск в заданном порядке.","12,8,10,4","book","studio"],["Связка мастера","Пройдите последовательность разных поворотов.","7,11,6,9,2","key","workshop"]],
"zip":[["Куртка","Застегните прямую молнию до воротника.","RC","cloth","studio"],["Пенал","Закройте горизонтальный пенал.","KO","ink","workshop"],["Рюкзак","Проведите бегунок вокруг верхнего кармана.","PGCHT","bag","garden"],["Боковой карман","Закройте диагональный карман.","VI","cloth","studio"],["Спортивная сумка","Пройдите оба угла крышки сумки.","PGBDIT","shoe","town"],["Футляр","Обведите молнию вокруг футляра.","BGQSNID","music","studio"],["Чемодан","Закройте три стороны чемодана.","UADT","bag","town"],["Палатка","Закройте левую и правую створку палатки.","VGC/CIS","tent","garden"],["Чехол кистей","Застегните два отделения по очереди.","UQB/DNX","brush","workshop"],["Дорожный набор","Закройте карман, сумку и маленький пенал.","VLH/HDJ/JOT","bag","town"]],
"coin":[["Первая монета","Опустите монету в отделение с тем же числом.","1,2:1","coin","studio"],["Автобус","Отберите монеты на игровой билет.","2,5:2,5","ticket","town"],["Булочная","Разложите сдачу с прилавка.","1,5,10:5,1","pastry","cafe"],["Фонтан","Разложите памятные жетоны.","3,7:7,3","shell","water"],["Касса магазина","Рассортируйте три номинала.","1,2,5:2,1,5","market","town"],["Коллекция","Разложите жетоны коллекционера по ячейкам.","4,8,12:12,4,8","gem","studio"],["Ярмарка","Разберите монеты из мешочка.","1,3,6,9:6,3,9","gift","cafe"],["Поездка","Сложите проездные жетоны по номерам.","2,4,8,16:4,16,2,8","train","town"],["Сокровища","Разложите четыре находки из сундука.","5,10,15,20:20,5,15,10","crate","reef"],["Итог дня","Рассортируйте кассу в конце дня.","1,2,5,10:10,2,5,1,5","coin","cafe"]],
"write":[["Строчка","Проведите строку слева направо.","KO","book","studio"],["Почтовый уголок","Нарисуйте угол на конверте.","BQS","letter","studio"],["Флажок","Обведите контур флажка.","QBDHB","flag","garden"],["Номер один","Напишите цифру 1 на бирке.","GHCR","ticket","town"],["Цифра два","Напишите цифру 2 на карточке.","GBCINQS","book","studio"],["Буква Л","Напишите букву на открытке.","QCS","letter","cafe"],["Буква И","Соедините стойки буквы И.","BQDS","ink","studio"],["Буква М","Напишите М вдоль четырёх штрихов.","UAMEX","book","studio"],["Инициалы","Напишите отдельно М и И.","UAMEX/BQDS","gift","cafe"],["Слово МИР","Напишите три буквы по очереди.","UAMEX/BQDS/QBDNH","ink","studio"]],
"message":[["Ответ","Подтвердите получение сообщения.","ДА","phone","studio"],["Где вы","Сообщите, что вы дома.","ДОМА","house","town"],["На связи","Отправьте приветствие.","ПРИВЕТ","letter","cafe"],["Сад","Позовите друга в сад.","В_САД","pot","garden"],["Встреча","Подтвердите встречу.","Я_ПРИДУ","clock","town"],["Чай готов","Пригласите близких к столу.","ЧАЙ_ГОТОВ","teapot","kitchen"],["У причала","Сообщите место встречи.","У_ВОДЫ","boat","water"],["Письмо другу","Поблагодарите за письмо.","СПАСИБО","letter","studio"],["В дороге","Сообщите, что вы едете домой.","ЕДУ_ДОМОЙ","train","town"],["Доброе утро","Напишите пожелание на день.","УДАЧНОГО_ДНЯ","star","cafe"]],
"time":[["Завтрак","Поставьте час завтрака.","12,8","egg","kitchen"],["К отправлению","Выставьте минутную стрелку к четверти часа.","12,3","train","town"],["Полдник","Поставьте время полдника.","12,4","cake","cafe"],["Часы садовника","Переведите стрелку от посадки к поливу.","7,9,11","pot","garden"],["Репетиция","Выставьте две отметки расписания.","3,6,8","music","studio"],["У причала","Покажите отправление и прибытие.","9,1,4","boat","water"],["Смена часовщика","Сверьте три положения стрелки.","6,11,2,5","wheel","workshop"],["Ночной поезд","Переведите стрелку через полночь.","10,12,3","moon","sky"],["Кафе открыто","Отметьте открытие, перерыв и закрытие.","7,9,1,6","market","cafe"],["Мой распорядок","Последовательно поставьте четыре отметки дня.","6,8,12,4,9","clock","studio"]],
"paint":[["Фруктовый прилавок","Раскрасьте выбранный фрукт.","0","apple","cafe"],["Цветы сада","Закрасьте лепестки выбранного цветка.","1","flower","garden"],["Птицы","Добавьте цвета оперению.","2","bird","garden"],["Под водой","Раскрасьте одного из морских обитателей.","3","fish","reef"],["Маленький город","Раскрасьте постройку из альбома.","4","house","town"],["Путешествия","Раскрасьте транспорт на иллюстрации.","5","train","town"],["Предметы дома","Подберите цвета для предметного рисунка.","6","teapot","kitchen"],["Пейзаж","Заполните цветом выбранный ландшафт.","7","rock","water"],["Звери","Раскрасьте животное для альбома.","8","leaf","garden"],["Витражи","Завершите узор выбранного витража.","9","gem","studio"]],
"pattern":[["Угол","Соедините три точки уголком.","0368","key","studio"],["Дом","Проведите от крыши к основанию домика.","1036785","house","town"],["Молния","Повторите зигзаг молнии.","214367","lamp","sky"],["Парус","Обведите парус по узлам.","147852","boat","water"],["Конверт","Соедините точки по сгибу конверта.","0425876","letter","studio"],["Змейка","Пройдите строки змейкой.","012543678","leaf","garden"],["Ромб","Замкните ромб вокруг центра.","15731","gem","studio"],["Цветок","Обведите два лепестка.","4014524","flower","garden"],["Созвездие","Соедините лучи звезды.","0742586","star","sky"],["Личный узор","Нарисуйте ключ и закройте его вторым узором.","03674258/21034587","phone","studio"]]
}
;
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){return this[i<0?this.length+i:i]}});
if(!Array.prototype.flatMap)Object.defineProperty(Array.prototype,'flatMap',{value:function(f){return [].concat(...this.map(f))}});
if(!String.prototype.replaceAll)String.prototype.replaceAll=function(k,v){return this.split(k).join(v)};
const levels=Array.from({length:10},(_,i)=>`Уровень ${i+1}`);
const hands=['Правая','Левая'], feels=['Комфортно','Устала рука','Было больно','Без отметки'];
const groups=['Все','Касания','Перенос','Траектория','Удержание','Последовательность','Два касания'];
// Engine, group, default successes, and a scenario-specific parameter.
const tasks=[
 ['Листья мяты','Коснитесь листочка и отпустите палец.','tap',1,5,'leaf'],
 ['Долька лимона','Перетащите дольку в чашку.','drag',2,3,'lemon'],
 ['Капля мёда','Дождитесь заполнения кольца и отпустите каплю.','hold',4,3,'honey'],
 ['Код от двери','Нажмите числа по порядку.','order',5,5,'numbers'],
 ['Пуговицы','Найдите пуговицу со звездой.','search',1,4,'star'],
 ['Нить и игла','Соедините все точки по порядку одним движением.','trace',3,3,'points'],
 ['Листая книгу','Проведите от круга по стрелке.','swipe',3,4,'direction'],
 ['По местам','Перетащите фигуру в контур с таким же знаком.','drag',2,4,'sort'],
 ['Узор по памяти','Запомните подсветку и повторите её порядок.','memory',5,2,'lights'],
 ['Светофор','Коснитесь круга после сигнала «Да».','signal',5,4,'green'],
 ['Клавиши','Коснитесь подсвеченной клавиши.','alternate',1,6,'two'],
 ['Ручеёк','Проведите по светлой дорожке от начала до конца.','trace',3,3,'stream'],
 ['Садовник','Найдите плод со знаком ✓ среди остальных.','search',1,4,'fruit'],
 ['Мишень','Коснитесь центра мишени.','tap',1,5,'bull'],
 ['Созвездия','Выберите звезду с указанным номером.','search',1,4,'sky'],
 ['Собери портфель','Перенесите предмет в отделение с его номером.','drag',2,4,'bag'],
 ['Мозаика','Поместите плитку в рамку на рисунке.','drag',2,4,'tile'],
 ['Почтальон','Перенесите письмо в ячейку с нужной буквой.','drag',2,4,'post'],
 ['Лабиринт','Пройдите по дорожке с прямыми углами.','trace',3,3,'corner'],
 ['Спираль','Проведите по спирали от внешнего края к центру.','trace',3,3,'spiral'],
 ['Художник','Обведите светлую дугу, начиная с точки 1.','trace',3,3,'arch'],
 ['Воздушный шар','Удерживайте шар до сигнала и отпустите в подсвеченном интервале.','hold',4,3,'balloon'],
 ['Фонарик','Включите свет удержанием, отпустите и повторите.','hold',4,4,'light'],
 ['Равновесие','Удерживайте палец внутри круга до заполнения кольца.','hold',4,3,'balance'],
 ['Фотограф','Удерживайте касание в центре кадра до сигнала.','hold',4,3,'focus'],
 ['Поймай момент','Коснитесь цели, пока показан сигнал «Да».','signal',5,4,'window'],
 ['Пианино','Коснитесь двух кругов одновременно.','multi',6,3,'chord'],
 ['Фотография','Разведите две точки касания до выделенных контуров.','multi',6,3,'expand'],
 ['Ключ','Поверните пару точек к выделенным контурам.','multi',6,3,'rotate'],
 ['Две дорожки','Переместите обе точки вверх к контурам.','multi',6,3,'parallel'],
 ['Открытка','Сведите две точки касания к выделенным контурам.','multi',6,3,'contract'],
 ['Чай без пролива','Проведите чашку между предметами. При резком движении жидкость раскачивается. Остановитесь, чтобы она успокоилась.','scene',2,2,'tea'],
 ['Тихая река','Проведите лодку к причалу. Течение сносит лодку, пока вы её ведёте.','scene',3,2,'river'],
 ['Баланс','Ведите ручку платформы, чтобы удерживать катящийся шар в круге.','scene',4,2,'balance'],
 ['Башенный кран','Ведите крюк. Груз движется с запаздыванием: дождитесь, пока он совпадёт с отметкой.','scene',2,2,'crane'],
 ['Парковка','Ведите ручку руля. Машинка движется вперёд и поворачивает в сторону указателя.','scene',2,2,'parking'],
 ['Мастерская вещей','Подведите детали к пазам через входную метку. Отпустите после фиксации.','scene',2,2,'workshop'],
 ['Моя кухня','Замешивайте тесто круговыми движениями, проходя метки по порядку.','scene',3,2,'kitchen'],
 ['Швейная мастерская','Ведите нить через пронумерованные отверстия. Пропущенный стежок можно исправить возвратом.','scene',3,2,'sew'],
 ['Связка ключей','Ведите ключ по дуге до выемки и отпустите, когда он повернётся до конца.','scene',3,2,'key'],
 ['Собери чемодан','Разместите вещи в подходящих отсеках. В тесные отсеки входите со стороны метки.','scene',2,2,'case'],
 ['Почини созвездие','Протяните провод через светлые узлы. На ложной ветке вернитесь к последнему правильному узлу.','scene',5,2,'stars'],
 ['Дирижёр','Ведите указатель по рисунку и проходите метки в ритме видимого сигнала.','scene',5,2,'music'],
 ['Диспетчер поездов','Проведите состав через стрелки. Выбирайте стрелку того же цвета, что и состав.','scene',5,2,'train'],
 ['Почерк движения','Посмотрите на образец. После начала движения линия исчезнет — повторите её по памяти.','scene',3,2,'ink'],
 ['Полёт бабочки','Сопровождайте бабочку до конца её пути, удерживая указатель в светлом круге.','scene',3,2,'butterfly'],
 ['Реставратор','Проведите кистью по запылённым участкам картины, сохраняя чистые фрагменты.','scene',3,2,'restore'],
 ['Гончарная мастерская','Выравнивайте край вазы, ведя инструмент по контуру. Лишние движения меняют форму.','scene',3,2,'pottery'],
 ['Сад жизни','Непрерывно ведите лейку от водоёма к растениям. Если вода закончится, вернитесь за ней.','scene',3,2,'garden'],
 ['Экспедиция','Проложите маршрут между стоянками. Пересекайте реку через мост или выберите путь в обход.','scene',5,2,'expedition'],
 ['Подводный мир','Ведите аппарат над образцами. Замрите над каждым, чтобы завершить сбор.','scene',4,2,'ocean'],
 ['Точная остановка','Переместите фигуру точно в центр контура.','drag',2,3,'tile'],
 ['Прямая линия','Проведите от начала до конца по прямой.','trace',3,3,'straight'],
 // 51 and 52 are persisted test IDs. Append, never renumber them.
 ['Входящий звонок','Сдвиньте трубку по дорожке до отметки и отпустите.','daily',2,3,'call'],
 ['Набери номер','Коснитесь цифр игрового номера по порядку. Звонка не будет.','daily',5,1,'dial'],
 ['Открой замок','Поверните ключ за круглую ручку вдоль дуги до метки.','daily',3,2,'lock'],
 ['Застегни молнию','Проведите бегунок снизу вверх по зубцам.','daily',3,2,'zip'],
 ['Копилка','Перенесите монету в отделение с тем же числом.','daily',2,4,'coin'],
 ['Письмо','Ведите от точки 1 по образцу до конца.','daily',3,2,'write'],
 ['Сообщение','Наберите текст по образцу. Подчёркивание означает пробел.','daily',5,1,'message'],
 ['Установи время','Поверните выделенную стрелку по дуге к нужной отметке.','daily',3,2,'time'],
 ['Раскраска','Закрасьте силуэт круговой кистью за один проход. Следите за границей.','daily',3,1,'paint'],
 ['Графический ключ','Соедините точки по номерам без отрыва. Это игровой узор.','daily',5,2,'pattern']
];
const dailyIds=tasks.map((_,i)=>i).slice(53);
const gameIds=tasks.map((_,i)=>i).filter(i=>i>=31&&i!==51&&i!==52);
const safe='Двигайтесь в удобном диапазоне и темпе. При боли или усилении дискомфорта остановитесь.';
const version='release-geometry-1';
const icon=i=>`<div class="icon art-icon" aria-hidden="true" style="background:${['#d5eeda','#ffedb7','#ffdcc7','#dedff8'][i%4]}">${objectSvg(tasks[i][5])}</div>`;
const cap=(x,min,max)=>Math.max(min,Math.min(max,x));
const scale=l=>1-l*.047;
const config=(i,l)=>({size:scale(l),hold:700+l*130,choices:3+Math.floor(l*.75),sequence:2+Math.floor(l*.63),wait:800+l*130,window:1800-l*105,swipe:.11+l*.012});
const hasMulti=()=>native?Device.multitouch():navigator.maxTouchPoints>=2;

const native=typeof Device!=='undefined';
const iosApp=!!window.iosVault&&!native;
const touchOnly=native||iosApp;
const browserDemo=window.SVR_BROWSER_DEMO===true&&!native;
const webKey=k=>(browserDemo?'svr2-web-':'svr2-')+k;
const browserRecords=new Map();
let browserStorage=true;
const lastRead=new Map();
if(browserDemo){try{localStorage.setItem(webKey('probe'),'1');localStorage.removeItem(webKey('probe'))}catch{browserStorage=false}}
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const id=()=>native?Device.id():crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const fresh=()=>({schema:3,name:'',welcome:'new',favorites:[],prefs:{},minutes:5,priorities:[],precision:[],awards:[],awardDates:{},paintings:{},rows:[],sessions:[],goals:[],allowed:tasks.map((_,i)=>i),zone:[0,0,100,100],hand:0,level:0,versions:[],tests:[],routes:{}});
function get(k,fallback){if(iosApp)return window.iosVault.get(k,fallback);let text=native?Device.get(k):browserStorage?localStorage.getItem(webKey(k)):browserRecords.get(k);if(!native&&browserStorage)lastRead.set(k,text);return text?JSON.parse(text):fallback}
function put(k,data){try{let text=data===null?'':JSON.stringify(data);if(native)return Device.put(k,text);if(iosApp)return window.iosVault.put(k,text);if(browserStorage){if(lastRead.has(k)&&lastRead.get(k)!==localStorage.getItem(webKey(k)))return false;localStorage.setItem(webKey(k),text);lastRead.set(k,text)}else browserRecords.set(k,text);return true}catch{return false}}
function save(){saved=put(key,profile);return saved}
function csv(rows){return '\uFEFF'+rows.map(row=>row.map(v=>{let t=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}).join(';')).join('\r\n')}
function file(name,type,text){if(native){Device.save(name,type,text);return}if(iosApp&&navigator.canShare){const files=[new File([text],name,{type})];if(navigator.canShare({files})){navigator.share({files}).catch(e=>{if(e.name!=='AbortError')download()});return}}download();function download(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}}
function copy(x){return JSON.parse(JSON.stringify(x))}
const allowed=(idx)=>profile.allowed.includes(idx)&&(tasks[idx][2]!=='multi'||hasMulti()||browserDemo);

const navPaths={house:'M3 11 12 3l9 8v10h-6v-6H9v6H3z',game:'M6 6h12c3 0 4 3 4 9 0 4-3 4-6 0H8c-3 4-6 4-6 0 0-6 1-9 4-9zm0 5h5m-2.5-2.5v5M16 10h.01M19 12h.01',calendar:'M3 5h18v16H3zm0 5h18M7 3v4m10-4v4m-10 8h3m4 0h3',chart:'M3 4v17h19M6 16l5-5 4 2 6-7m-4 0h4v4',person:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0z'};
const navIcon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${navPaths[name]}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const artPaths={
 leaf:['M13 54q-6-26 45-42 8 38-15 49-14 5-30-7z','#469969','M16 64Q32 44 51 26m-19 18 14 1m-6-8-3-11'],
 lemon:['M11 46q15-4 18-24 15-17 39-5l-5 22q-4 22-29 20z','#e7ad32','M20 47q17 12 32-1 8-7 10-19M38 22l-5 18m16-19-9 21'],
 honey:['M16 25h44l-3 36q-17 11-38 0z','#d6943b','M23 15h30l6 11H17zM25 44q13-8 27 0m-22 9h17'],
 numbers:['M14 13h48v49H14z','#4e8573','M25 24h3m9 0h3m9 0h3m-27 12h3m9 0h3m9 0h3m-27 12h3m9 0h3m9 0h3'],
 star:['M39 11 46 28 65 30 51 43 54 62 38 53 21 62 24 43 10 30 30 28z','#dba341','M19 32l16-2 3-11m-8 35 8-6 9 5'],
 points:['M13 54 61 14q9-4 6 6L19 60z','#658b91','M58 18q-11 6-5 10 10 5 9 14-1 12-24 11m9-17-7 6'],
 direction:['M13 18q13-7 24 4 10-10 25-4v40q-14-3-25 6-10-9-24-6z','#9c704e','M38 24v37m-20-28q9 0 14 4m11 7h13m-5-6 5 6-5 7'],
 sort:['M12 20h25v24H12zM43 22l19-10 9 24H45zM26 48q11-6 18 3 7 12-5 17-14 4-18-8-1-7 5-12z','#709a8b','M18 26h12v12H18zM49 29l10-9 5 10m-34 26h7'],
 lights:['M15 18h46v41H15z','#577d8a','M22 49q8-21 23-14m-17 2v-9m-4 4h8m17 15h8m-4-4v8M48 23l7 4'],
 green:['M26 9h25q6 0 6 7v50H20V16q0-7 6-7z','#3d6c63','M31 21h15m-15 14h15m-15 15h15'],
 two:['M12 22h52v37H12z','#557881','M17 27v27m12-27v27m12-27v27m12-27v27M24 27v18m22-18v18'],
 stream:['M10 22q11-18 36 4 12 10 23-2l-2 23q-11 12-31-5-14-11-26 5z','#5c9cae','M12 32q12-10 29 4 13 11 25 1'],
 fruit:['M15 31q6-13 22-6 19-10 25 6 4 17-10 34-7 5-15-1-9 6-16 0-12-17-6-33z','#c67859','M37 28q-2-14 14-16m-29 27q0-6 5-7'],
 bull:['M38 10a28 28 0 1 1 0 56 28 28 0 0 1 0-56z','#c17353','M38 17a21 21 0 1 1 0 42 21 21 0 0 1 0-42zm0 10a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm-1 11h2'],
 sky:['M14 55 27 22l20 17 13-22 6 44z','#586f9d','M19 53 28 27l19 18 12-23m-8 35h8m-4-4v8'],
 bag:['M20 29q0-10 11-10h16q10 0 10 11l6 31H14z','#aa7552','M31 23v-7q7-9 15 0v7m-22 20h27v11H24z'],
 tile:['M12 38 37 15 65 36 41 63z','#538a80','M17 39l22-18 18 15-19 17zM30 32l17 13m-1-15L31 45'],
 post:['M13 22h50v37H13z','#b18b59','M16 25l22 18 22-18M18 54l12-10m26 10-10-10'],
 corner:['M13 15h51v48H13z','#668d77','M22 23h32v12H31v19h23v-9m-33-5v15m34-32h2'],
 spiral:['M38 10a28 28 0 1 1 0 56 28 28 0 0 1 0-56z','#518fa0','M18 47c-8-23 20-36 34-20 12 16-10 36-19 19-5-11 12-17 13-7'],
 arch:['M11 52q25-61 55-15l-7 16q-21-35-41 10z','#a66f98','M16 53q20-44 46-12m-35-11 6 8m14-12-3 8'],
 balloon:['M21 30c-2-28 39-30 40-3 0 15-10 22-20 27-10-5-18-11-20-24z','#c77c6d','M30 27q1-9 10-9m2 36q-15 6-6 14m8-14h-7'],
 light:['M28 34q-17-12-9-22 22-13 39 5 4 9-11 18l-2 28H28z','#b89653','M26 34h24m-20 13h14m-9 7h5m-7-34h9'],
 balance:['M13 49h50v10H13zM28 30a10 10 0 1 1 20 0 10 10 0 0 1-20 0z','#568c86','M16 49h44m-25-21q1-3 4-3m-8 34-6 6m19-6 6 6'],
 focus:['M12 26h52v32H12zM24 26l5-9h19l6 9z','#64858e','M38 31a11 11 0 1 1 0 22 11 11 0 1 1 0-22zm17 1h4'],
 window:['M13 14h51v48H13z','#6d8eaa','M16 38h45M39 16v44m-18-37h10m17 28h9'],
 chord:['M11 17h54v46H11z','#456e7f','M16 23h44m-37 0v35m10-35v35m10-35v35m10-35v35m-25-34v16m20-16v16'],
 expand:['M16 15h44v46H16z','#5e8e94','M25 35v-9h9m-9 0 10 10m16 4v9h-9m9 0-10-10'],
 rotate:['M17 26q14-18 32-8 13 8 13 21L43 62 17 53z','#ab8859','M26 39q3-13 16-10 8 0 11 8m-5-9 5 9-10 3m-20 4 9 5'],
 parallel:['M13 51 27 17h8l-6 42zm28 8 3-42h8l11 34z','#62907d','M20 50l9-24m24 24-4-24'],
 contract:['M14 19h47v40H14z','#ab795f','M22 27l14 13 17-13M27 38v8h8m13-8v8h-8'],
 tea:['M14 29h43v18q-4 17-22 17-17 0-21-17zM56 34q15-8 14 5-1 10-15 11z','#aa795c','M18 30q16-10 36 0-20 8-36 0m-4 35h49m-36-43q-5-4 0-10m12 10q-5-4 0-13'],
 river:['M13 48h53L55 62H25zM35 11l22 32H35zM31 19 18 43h13z','#5c9898','M16 66h46m-29-52v30m-9 10h28'],
 crane:['M16 14h50v9H34v42H19V23h-3z','#c69446','M24 24l7 9-7 10 7 11m14-34 7-4 6 4m0 1v18q0 9-7 4m-7 8h21v10H44z'],
 parking:['M12 39l8-5 12-16h20l12 17 4 9v10H10z','#ae6751','M25 33l9-11h15l8 11zM20 50a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm35 0a6 6 0 1 1 0 12 6 6 0 0 1 0-12z'],
 workshop:['M12 35h52v29H12zM18 25h40l6 10H12z','#956e54','M29 32v-13h18v13m-34 16h49m-35-7v14m22-14v14'],
 kitchen:['M12 31h55q-3 28-27 30-25-2-28-30z','#b77952','M15 32q16-11 45 0-24 10-45 0m24-1 11-19m-6 20 16-16M28 57h26'],
 sew:['M17 37q8-12 22-9 9 2 14-9 7 11-1 18-5 4-13 4-12 3-13 16-6 5-12 1-6-10 3-21z','#a46f90','M16 62q21-16 44-12M49 25l11-12m-10 24 14 4'],
 key:['M18 19q10-10 22 0 7 6 5 17l20 17-4 9-6-3-4 3-5-7-5 2-12-14q-13 0-17-12-2-7 6-12z','#b9944b','M24 22a7 7 0 1 1 0 14 7 7 0 1 1 0-14zm16 16 17 17'],
 case:['M9 31h59v31H9zM26 22h24v10H26z','#a77353','M14 44h49m-39-12v29m28-29v29m-22-29v-7h16v7'],
 stars:['M10 53 24 18l19 19 17-22 7 38-22 10z','#636caa','M14 53 24 24l19 17 15-18m-43 28 16 8m17-2 14-6'],
 music:['M31 21 60 13v36q-3 10-13 10-13 0-7-9 6-6 14-4V26l-17 5v26q-6 9-14 8-12 0-7-8 5-7 15-6z','#886eab','M35 24l21-5m-36 40 9-3m15-2 9-4'],
 train:['M12 35h27V22h18v13h8v20H12z','#b3704f','M17 36v-9h13v9m15-9h8v8m-35 21a5 5 0 1 0 10 0m18 0a5 5 0 1 0 10 0M9 65h58'],
 ink:['M12 55q18-33 48-43l6 8q-20 29-49 38z','#577999','M17 56l33-33m-32 42q15-9 30-5 8 2 14-5'],
 butterfly:['M38 36Q12 4 12 31q2 15 22 14-20 20-2 19 6-5 6-18 3 22 15 17 12-6-10-18 18 1 22-13 8-30-27 4z','#a274ab','M38 43v-9m-12-6 8 9m19-9-9 9m-6-5-4-8m5 8 6-9'],
 restore:['M13 18h51v44H13z','#ae8d54','M19 24h39v32H19zm3 29 11-14 8 10 11-17 7 12m-35-15h6'],
 pottery:['M25 15h27l-3 8q-2 5 9 17 9 14-5 23H26q-14-9-7-22 13-14 8-20z','#bd7964','M29 19h19m-20 15q12-5 23 0m-30 13q18-6 37 0m-35 9q15-5 32 0'],
 garden:['M25 35h29v25H25zM25 38l-14-8-5 5 19 16zm29-1q17-11 16 4-2 8-16 9z','#588e71','M35 35q-10-12 5-22 5 8 0 16m3 3q6-11 16-13 0 9-10 13m-18 9h17'],
 expedition:['M13 18 28 13l22 8 15-7v44l-16 5-21-8-15 6z','#7f9364','M29 17v35m20-29v35M20 44l13-15 12 15 10-9'],
 ocean:['M11 38q8-18 38-15 11 1 14 14l5 12q-19 8-45 5-11-3-12-16z','#4e8697','M30 25v-9h15m-23 24a5 5 0 1 1 10 0 5 5 0 0 1-10 0zm18 0h13m-32 20h33'],
 call:['M28 12q-13 2-15 15 6 23 35 36 14 0 16-13l-12-9-10 7q-9-7-12-15l7-9z','#538a75','M22 23q9 19 30 29m-9-35q10 2 13 11m-10-17q14 3 17 16'],
 lock:['M18 33h41v32H18zM26 33V22q0-10 12-10 12 0 12 10v11z','#aa8952','M30 30v-8q0-7 8-7 8 0 8 7v8m-8 12a4 4 0 0 1 1 8v6h-2v-6a4 4 0 0 1 1-8z'],
 zip:['M18 12h40v53H18z','#84729c','M33 16h14m-14 5h14m-14 5h14m-14 5h14m-14 5h14m-14 5h14m-14 5h14m-14 5h14m-12 5h10v-15H35z'],
 coin:['M16 44q-2-19 20-22l7-11 8 12q9 2 13 13h6v13h-9q-4 8-10 10v5h-8v-5H28v5h-8v-9q-4-2-4-11z','#c78179','M27 31h15m13 9h2m-44 2q-10 3-8-5m24-6 8-3'],
 write:['M14 14h45v51H14z','#b08c65','M21 25h24m-24 9h24m-24 10h14m-14 10h10m8-1 18-19 6 6-18 20-7 1z'],
 message:['M12 14h52v36H37L21 63V50h-9z','#558f84','M23 27h30m-30 10h21'],
 time:['M38 10a28 28 0 1 1 0 56 28 28 0 0 1 0-56z','#708688','M38 17v4m0 34v4M17 38h4m34 0h4M38 24v14l12 8'],
 paint:['M15 47q-9-21 13-32 16-8 30 3 11 8 6 20-3 6-14 5-12 1-8 12 1 11-9 12-11-1-18-20z','#ac8260','M22 33h3m5-8h3m10-1h3m9 6h3M29 50a5 5 0 1 1-10 0 5 5 0 1 1 10 0z'],
 pattern:['M18 11h40v54H18z','#5a7c9c','M26 24h1m11 0h1m11 0h1m-25 13h1m11 0h1m11 0h1m-25 13h1m11 0h1m11 0h1M26 50l12-13 12-13v26'],
};
const artAlias={dial:'numbers',straight:'direction'};
function objectArt(key,uid=key){
 if(typeof pictureUrls!=='undefined'&&pictureUrls[key]&&!profile?.prefs?.plain)return propAt(key,38,38,76);
 const [shape,color,detail]=artPaths[artAlias[key]||key]||artPaths.tile;
 return `<defs><linearGradient id="art-${uid}" x2=".72" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff2d1"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="#30514b"/></linearGradient></defs><ellipse cx="39" cy="66" rx="26" ry="6" fill="#102d2d" opacity=".16"/><path class="object-depth" d="${shape}" fill="#293f3d" opacity=".28" transform="translate(0 3)"/><path d="${shape}" fill="url(#art-${uid})" stroke="${color}" stroke-width="1.2"/><path d="${detail}" fill="none" stroke="#fff6d8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}
let artSerial=0;
const objectSvg=(key,cls='')=>`<svg class="${cls}" viewBox="0 0 76 76" aria-hidden="true">${objectArt(key,'item'+artSerial++)}</svg>`;
const trainingSkins={31:['Кухня','Кафе','Сад'],55:['Навесной замок','Дверь','Шкатулка'],56:['Куртка','Рюкзак','Сумка'],57:['Свинка','Сундук','Банка'],58:['Тетрадь','Открытка','Блокнот'],60:['Настенные','Наручные','Настольные']};
const skinBackdrops={31:['wood','paper','grass'],55:['metal','wood','paper'],56:['cloth','grass','dark'],57:['paper','wood','water'],58:['paper','cloth','wood'],60:['paper','metal','wood']};
function sceneBackdrop(idx){
 const key=tasks[idx][5],custom=skinBackdrops[idx];
 const initial={river:'water',ocean:'deep',case:'cloth',sew:'cloth',garden:'grass',expedition:'grass',butterfly:'grass',stars:'dark',sky:'dark',music:'paper',parking:'metal',train:'grass',ink:'paper',paint:'paper',restore:'wood',pottery:'wood',kitchen:'wood',workshop:'wood',stream:'water'};
 const choice=profile.prefs.skins?.[idx]||0;
 return custom?custom[choice===3?(dayNumber(Date.now())%3):choice]||custom[0]:initial[key]||'paper';
}
const skinObjects={31:['tea','tea','tea'],55:['lock','lock','case'],56:['zip','bag','case'],57:['coin','case','honey'],58:['write','post','ink'],60:['time','time','time']};
function skinObject(idx,fallback){
 const pick=profile.prefs.skins?.[idx]||0,index=pick===3?dayNumber(Date.now())%3:pick;
 return (skinObjects[idx]||[])[index]||fallback;
}
const paintingNames=[
 ['Лимон','Яблоко','Груша','Апельсин','Слива'],['Тюльпан','Ромашка','Колокольчик','Мак','Лотос'],['Воробей','Голубь','Синица','Ласточка','Сова'],['Карась','Ракушка','Медуза','Скат','Морская звезда'],['Домик','Маяк','Арка','Теплица','Терем'],['Лодка','Вагон','Самолёт','Трамвай','Воздушный шар'],['Кувшин','Чайник','Блюдце','Фонарик','Часы'],['Озеро','Холм','Утренняя долина','Снежная вершина','Тихая бухта'],['Лиса','Кот','Ёж','Заяц','Черепаха'],['Витраж','Розетка','Лепестки','Кристалл','Мозаика']
];
// Closed line drawings in a shared 80 × 80 coordinate space. The separate
// measured brush border stays readable over every drawing.
const paintingLines=[
 ['M12 43Q20 17 47 18q17 0 21 14l5 5-6 4Q61 66 32 64 18 64 13 51L7 47zM19 44Q36 24 53 25','M41 27Q22 17 16 34 8 55 30 69l11-3 10 3q20-14 15-33-2-18-25-9zm0 0q-3-13 10-18m-9 12q5-11 21-12-4 10-21 12','M33 27q0-12 9-12 11 0 11 11 2 10 13 23 12 23-23 23T17 48q14-13 16-21zm9-12 6-8','M40 17a24 26 0 1 1 0 52 24 26 0 1 1 0-52zm0 0Q47 5 64 10 58 20 40 17m-9 7q-9 4-12 14','M26 23q21-20 39 6 15 21-13 36-25 14-36-5-10-15 10-37zm18-5q3-10 14-11m-20 21q-15 12-15 25'],
 ['M40 65V39m0 19Q25 55 19 43 35 44 40 58zm0 3q1-13 20-16-7 12-20 16zM40 42Q20 43 19 18l13 9 7-16 8 15 14-8q1 23-21 24z','M40 42a9 9 0 1 1 0-18 9 9 0 1 1 0 18zm-5-18q-5-19 7-15 9 4 4 15 17-12 20-3 3 10-17 11 20 2 17 12-5 9-19-4 8 16-2 19-13 3-9-17-13 16-20 7-7-9 12-14-20 0-19-10 2-11 21 0M40 59v14','M15 59q13-39 27-38 17 0 23 33M23 45q-12-9-14 6 1 8 9 8 8-1 5-14zm20-22q-1-18 7-15 10 3 10 16l4 9q-10 1-14-9m13 26q11 4 12-1 1-11-12-16z','M40 67V38M40 40Q13 44 13 23q5-13 18-6 8-13 21-2 17-1 17 11 0 16-29 14zm-7-3q4-12 14-5m-8 29Q23 60 18 51 34 50 39 61z','M40 39q-5-26 6-27 11 14 3 28 15-24 24-14-3 20-20 24 16-1 18 8-17 13-31 6-18 7-33-7 4-8 22-7Q9 42 8 29q11-6 23 12-9-16 0-27 7 1 9 25z'],
 ['M13 53l20-19q3-19 20-17 10 0 12 8l9 6-12 4q0 29-34 27l-4 5m22-8v11m-18-9 11-11 9-10m8-13h1','M38 41q-11-7-12-20-1-9 8-12 10 0 13 11l12 5-10 5q26 12 21 29-36 17-52-8L8 23q19 4 30 18zM47 55Q34 58 26 41','M10 48 31 35q-3-17 16-18 10 0 15 9l12 3-10 6q4 16-8 24-22 11-46-3zM41 31q9 10 22 4m-22 3q-12 5-8 16 15 6 23-6','M7 24q17 1 29 17l8-2Q57 11 72 10l-7 23-11 18 4 17-12-8-10 1-13 10 8-20Q12 46 7 24z','M15 62V20l14 7q13-8 26 0l10-7v42Q39 75 15 62zm13-23a8 8 0 1 1 1 15 8 8 0 1 1-1-15zm25 0a8 8 0 1 1 1 15 8 8 0 1 1-1-15zM39 54l4 7 4-7z'],
 ['M18 40q19-26 43-11l13-9v37L61 47q-27 19-49-4zm13-8q13 9 0 19m-8-13h2','M12 57Q8 22 36 12q37 2 37 45L43 71zM43 69 24 24m19 45V15m0 54 19-44m-19 44L14 49m29 20 27-21','M9 45a31 31 0 1 1 62 0zM16 45q-7 16 3 23m8-23q-5 21 3 27m10-27v26m12-26q9 14 2 25m11-25q9 11 4 19M24 32q6-11 16-12','M40 14 73 48 48 59l-8 13-9-13L7 48zm0 2v40m-13-8 5-8m18 8-3-8','M40 9l9 22 24-4-17 17 11 24-26-12-24 11 9-23L9 27l22 2zM41 39v12m-6-6h12'],
 ['M10 39 40 13 70 39H62v28H18V39zm13 0h34m-25 28V48h15v19m-22-23v8m31-8v8','M31 70l4-43h12l5 43zm-3-43h27v-9H28zm-1-9 14-10 15 10M35 39h13m-14 13h16m-15-27h13','M15 69V39q0-23 25-26 25 3 25 26v30H52V39q0-12-12-13-12 1-12 13v30z','M13 66V34l13-17h29l12 17v32zm0-32h54m-39-16-4 48m32-48 3 48m-25 0V45h14v21','M15 65V45l24-20 25 20v20zm10-20h28m-19 20V50h13v15M29 31l11-22 11 22m-3-7h10v12'],
 ['M8 49h65L61 66H22zm32-4V12l22 33zm-5 0H16l19-23z','M9 28h61v29H9zm6 5h15v13H15zm23 0h15v13H38zM17 58a6 6 0 1 0 12 0m20 0a6 6 0 1 0 12 0','M10 51l31-18 4-20 6 2 1 15 18-5 4 5-19 13 5 17-5 4-10-15-13 4-4 8-5-1 1-9z','M13 28h54v34H13zm6 7h25v13H19zm32 0h10v13H51zM27 26l14-14 14 14M8 68h64','M19 30a21 20 0 0 1 42 0q0 17-15 24H34Q19 47 19 30zm15 25-1 10h15l-2-10m-14 12h17M39 13q-15 12-8 34m11-34q16 12 9 34'],
 ['M27 16h23l-2 12q19 14 13 30-3 12-21 12-27-4-21-24 3-11 13-18zm25 14q23-14 22 6-2 15-13 17M25 43h32','M22 34q12-15 38-4l7 10q6 20-22 26-25 6-31-10l-6-18 8 2zm18-9v-8h10v7m12 12q16-6 14 9-2 9-14 11','M40 19a29 21 0 1 1 0 42 29 21 0 1 1 0-42zm0 10a15 10 0 1 1 0 20 15 10 0 1 1 0-20z','M27 31q-10-17 11-20 16-2 17 10l-6 13 9 33H22zm5 2h15m-12 9h10v17H35z','M40 13a26 26 0 1 1 0 52 26 26 0 1 1 0-52zm0 9v17l14 8m-14 11v-4m18-15h-5M22 39h5'],
 ['M10 40 24 18 41 37 53 27 69 43q10 23-30 24Q8 65 10 40zm8 13q10-3 17 0t18 0m-26 7h29','M7 56q16-8 21-25 8-18 24-5l20 30zm3-6q20-7 30 3 8-11 22-4','M10 51 30 27l9 9 12-17 19 31v12H10zm0 0q12-7 28-3l21 10m-19-20q13-6 30 12m-57-30h10','M8 61 32 15l17 27 8-15 15 34zm13-26 11 6 7-9m10 11 8 4 7-3m-39 14h28','M10 35q25-16 61-3-7 19-28 16l-8 1 8 9q16 4 27-4v13H10zm3 20q14-6 25 0m13-19h12'],
 ['M13 16 32 26q9-5 18 0l18-10-7 23 2 12-22 20-24-20 3-12zm7 26 15 5m27-5-15 5m-13 8 8 9 7-9z','M15 59V14l17 12q7-3 16 0l17-12v45q-25 21-50 0zm11-14h5m22 0h5m-22 8h8m-27 4H8m8 6H7m58-6h8m-8 6h8','M9 55l7-20 10 4 4-18 12 9 13-11 1 16 12 2-5 13 12 7-17 11H23zm21 0h2m-11 2 2 8m15-28 6 11m10-12 4 8','M26 33q-16-24-10-26 8-4 19 23l9 1q7-29 15-22 6 5-4 29 14 5 13 17-3 15-28 15-28-2-28-18 0-12 14-19zm3 17h2m20 0h2m-17 8h8','M10 50q7-24 33-25 19-1 24 17l7 1v12l-14 3-3 9H44l-2-6H30l-5 6-9-3 2-7zm7 2h45m-40-3 6-17 12-3 13 6 5 16m-24-16 7 15'],
 ['M15 15h50v50H15zm0 24L39 15l26 25-24 25zm24-24v50M15 39h50','M39 12 50 28 68 28 61 46 67 62 49 64 40 73 31 64 12 62 19 45 11 28h19zm0 18 9 10-9 10-10-10zM39 12v18m28-2-19 12m17 22-17-10m-8 21V50m-28 11 17-11m-18-22 18 12','M40 40q-10-17 0-31 11 16 0 31 16-16 30-10-6 15-30 10 24 6 23 22-17 2-23-22 0 25-15 30-10-15 15-30-25 5-32-9 11-9 32 9z','M40 10 66 30 59 60 40 70 19 60 13 30zm0 0 12 25-12 35-12-35zm-27 20 15 5h24l14-5m-47 30 9-25m31 25-7-25','M10 16h60v49H10zm20 0v15H10m20 0 14 13h26m-26 0v21m0-21-14 8H10m20 0v13m14-37h26m-26-12v12m12 16v21'],
];
const paintingColors=['#d87d4d','#af694f','#639879','#8576a8','#c89241'];
const paintingLine=(level,choice)=>`<path d="${paintingLines[level][choice]}" vector-effect="non-scaling-stroke" fill="none" stroke="#36524a" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35"/>`;
const selectedPainting=level=>level*5+cap(profile.prefs.paintChoice?.[level]??0,0,4);
function paintRim(level,choice,t){
 const frequency=2+Math.floor(level/2),wave=Math.cos(frequency*t+choice*.7);
 return level<3?14+choice*.22*Math.cos(t*2+choice):14+(1.5+.07*level)*wave+.34*Math.sin(t*(choice+1)+level);
}
function recordPainting(row){const a=row.attempts.at(-1);profile.paintings[row.painting]={time:row.time,coverage:a?.coverage||0,name:paintingNames[Math.floor(row.painting/5)][row.painting%5],bitmap:a?.paint||[]}}
function paintingAlbum(){
 view(`<h1>Альбом раскрасок</h1><p>Готовые работы: ${Object.keys(profile.paintings).length} из 50. Выберите рисунок по уровню.</p>${paintingNames.map((names,level)=>`<details class="record" ${level===profile.level?'open':''}><summary>${levels[level]}</summary><div class="choice-grid">${names.map((name,i)=>{const entry=profile.paintings[level*5+i];return `<button class="paint-tile" onclick="choosePainting(${level},${i})"><svg class="paint-thumb" viewBox="0 0 80 80" aria-hidden="true">${entry?.bitmap?.length?`<path d="${entry.bitmap.map(n=>`M${n%33} ${Math.floor(n/33)}h1v1h-1z`).join('')}" transform="scale(2.424)" fill="${paintingColors[i]}"/>`:''}${paintingLine(level,i)}</svg><b>${name}</b><small>${entry?date(entry.time)+' · '+entry.coverage+'%':'Выбрать рисунок'}</small></button>`}).join('')}</div></details>`).join('')}${light('К профилю','profilePage()')}`,6);
}
function choosePainting(levelValue,index){profile.prefs.paintChoice={...profile.prefs.paintChoice,[levelValue]:index};save();setup([61],null,null,'free',levelValue)}

function exerciseGuide(idx,l,h,chapter=null){
  if(idx>=53)return exampleMotion(idx,l,h,chapter);
 const [title,,kind,, ,key]=tasks[idx],mirror=x=>h?200-x:x;
 const traces={points:[[29,69],[65,33],[99,66],[136,33],[172,65]],stream:[[25,65],[54,30],[88,68],[131,40],[175,63]],corner:[[29,26],[80,26],[80,74],[136,74],[136,39],[174,39]],arch:Array.from({length:17},(_,i)=>[22+9.75*i,78-51*Math.sin(i*Math.PI/16)]),spiral:Array.from({length:32},(_,i)=>[100+(77-i*1.8)*Math.cos(i*.24),55+(43-i*.96)*Math.sin(i*.24)]),straight:[[29,32],[171,72]]};
 const samples={tea:[[34,76],[49,26],[130,22],[169,31]],river:[[32,79],[58,59],[107,63],[168,26]],balance:[[68,54],[91,44],[101,57],[98,54]],crane:[[34,79],[56,40],[166,30]],parking:[[29,76],[85,74],[126,57],[173,28]],workshop:[[32,77],[103,41],[163,41]],kitchen:traces.spiral,sew:traces.points,key:traces.arch,case:[[33,78],[95,45],[160,45]],stars:[[26,76],[70,44],[120,46],[174,24]],music:traces.stream,train:[[31,78],[76,59],[130,59],[168,39]],ink:traces.stream,butterfly:traces.stream,restore:[[29,76],[65,33],[136,77],[171,29]],pottery:traces.arch,garden:[[29,80],[77,33],[129,57],[169,26]],expedition:[[33,79],[73,56],[121,53],[171,26]],ocean:[[31,80],[81,42],[130,66],[169,28]]};
 const defaults={tap:[[62,55],[62,55]],hold:[[100,56],[100,56]],drag:[[38,75],[152,31]],swipe:[[41,57],[156,57]],order:[[45,32],[139,32],[103,79]],search:[[126,50],[126,50]],memory:[[52,35],[151,35],[52,76]],signal:[[100,58],[100,58]],alternate:[[53,55],[147,55]],multi:[[64,66],[64,33]]};
  const path=chapter!=null&&chapterOf(idx,chapter)?storyGuidePath(idx,chapter).map(p=>[p.x*2,p.y*1.1]):traces[key]||samples[key]||(key==='chord'?[[64,66],[64,66]]:key==='expand'?[[82,66],[36,38]]:key==='contract'?[[45,66],[87,44]]:key==='rotate'?[[63,66],[93,27]]:defaults[kind])||traces.straight;
 const other=kind!=='multi'?null:key==='expand'?[[113,66],[160,38]]:key==='contract'?[[155,66],[113,44]]:key==='rotate'?[[137,66],[108,84]]:key==='chord'?[[137,66],[137,66]]:[[137,66],[137,32]];
 const polyline=ps=>ps.map(([x,y])=>`${mirror(x)},${y}`).join(' ');
 const track=ps=>`<polyline points="${polyline(ps)}" fill="none" stroke="#267b66" stroke-width="2.8" stroke-dasharray="5 3"/>`;
 const finger=ps=>{const [x,y]=ps[0],moving=ps.length>2||polyline(ps).split(' ')[0]!==polyline(ps).split(' ').at(-1);return `<g ${allowMotion()&&moving?'':`transform="translate(${mirror(x)} ${y})"`}><circle r="12" fill="#fff" opacity=".8"/><path d="M-4 13V-6a4 4 0 1 1 8 0v9c8-3 12 3 8 11l-2 4H0z" fill="#f5c18d" stroke="#6e4839" stroke-width="1.5"/>${allowMotion()?(moving?`<animateMotion dur="3.6s" repeatCount="indefinite" path="M${polyline(ps).split(' ').join(' L')}"/>`:'<circle r="13" fill="none" stroke="#186d55" stroke-width="2"><animate attributeName="r" values="12;16;12" dur="2s" repeatCount="indefinite"/></circle>'):''}</g>`};
 return `<svg class="guide" viewBox="0 0 200 110" role="img" aria-label="Демонстрация: ${title}"><rect width="200" height="110" rx="15" fill="#e9f1e6"/><g transform="translate(64 20)" opacity=".58">${objectArt(key,'guide'+artSerial++)}</g>${track(path)}${other?track(other):''}${[path[0],path.at(-1)].map(([x,y],i)=>`<circle cx="${mirror(x)}" cy="${y}" r="7" fill="${i?'#9bd0a5':'#ffd88f'}" stroke="#284d3a"/>`).join('')}${finger(path)}${other?finger(other):''}</svg>`;
}
function replayGuide(){const box=$('#guide');if(box)box.innerHTML=box.innerHTML}
function openWarmup(){const panel=$('.warmup');if(panel){panel.open=true;panel.scrollIntoView()}}

// A chapter defines the task. Motor tolerance is independently chosen by the user.
const chapterOf=(idx,n)=>chapters[tasks[idx]?.[5]]?.[n];
const storyOf=r=>r.chapter==null?null:chapterOf(r.idx,r.chapter);
const storyStep=r=>(r.offset||0)+(r.done||0);
const sectionCode=r=>{const parts=storyOf(r)[2].split('/');return parts[storyStep(r)%parts.length]};
const positionKeys='ABCDEFGHIJKLMNOPQRSTUVWX';
function layoutPoint(letter){
 const i=positionKeys.indexOf(letter),row=Math.floor(i/5),col=i%5;
 return {x:[14,32,50,68,86][col],y:[15,32,50,69,85][row]};
}
function layoutPath(code){return [...code].map(layoutPoint)}
function installPictures(){
 const defs=document.getElementById('picture-library');
 defs.innerHTML=Object.keys(pictureUrls).filter(k=>!k.startsWith('set')).map(k=>`<image id="pic-${k}" width="76" height="76" href="${pictureUrls[k]}" xlink:href="${pictureUrls[k]}"/>`).join('');
}
function propAt(key,x,y,size){return `<use href="#pic-${key}" xlink:href="#pic-${key}" transform="translate(${x-size/2} ${y-size/2}) scale(${size/76})"/>`}
function openLinkedGame(){
 if(!browserDemo)return;
 const match=/^#game-(\d+)(?:-(\d+))?$/.exec(location.hash);
 if(match&&gameIds.includes(+match[1])&&allowed(+match[1]))setup([+match[1]],null,null,'free',match[2]?cap(+match[2]-1,0,9):null);
  else if(location.hash==='#example-program'){enterDemo();if(!routeForToday())acceptRoute();today()}
 else if(location.hash==='#example-progress'){enterDemo();progressPage()}
 else if(location.hash==='#example-island'){enterDemo();islandPage()}
}
function chapterState(idx,h){return profile.stories?.[h+':'+idx]||{cleared:[],chapter:0,offset:0}}
function nextChapter(idx,h){return chapterState(idx,h).chapter}
function storyGoal(r){
 const code=storyOf(r)[2],k=tasks[r.idx][5];
 if(k==='message'||k==='dial')return code.length;
 if(k==='coin')return code.split(':')[1].split(',').length;
 if(k==='lock'||k==='time')return code.split(',').length-1;
 return Math.max(code.split('/').length,r.n||1);
}
function rememberChapter(r,complete){
 if(!storyOf(r)||practice||r.test)return;
 const state=chapterState(r.idx,r.hand),cleared=state.cleared.slice();
 if(complete&&!cleared.includes(r.chapter))cleared.push(r.chapter);
 let chapter=r.chapter;
 if(complete)for(let i=1;i<=10;i++){let n=(r.chapter+i)%10;if(!cleared.includes(n)){chapter=n;break}}
 profile.stories={...profile.stories,[r.hand+':'+r.idx]:{chapter,cleared,offset:complete?0:storyStep(r),level:r.level,target:complete?0:r.goal+(r.offset||0),painting:r.painting}};
}
function chapterPreview(idx,n,h){
 const [name,instruction,code,prop,place]=chapterOf(idx,n);
 const state=chapterState(idx,h),offset=state.chapter===n?state.offset:0;
 return `<div class="chapter-banner" style="background-image:linear-gradient(0deg,#123b37dc,transparent 90%),url('${pictureUrls['set'+place]}')"><svg viewBox="0 0 76 76" aria-hidden="true">${propAt(prop,38,38,74)}</svg><small>Сюжет ${n+1} из 10</small><b>${name}</b></div><p>${instruction}</p><p class="tiny">Пройдено ${state.cleared.length} из 10${offset?' · продолжение с действия '+(offset+1):''}</p>`;
}
function chapterMap(idx,n,h){return `<details class="record chapter-map"><summary>Все 10 сюжетов</summary><div class="choice-grid">${chapters[tasks[idx][5]].map(([name,,code,prop],i)=>`<button type="button" aria-pressed="${i===n}" onclick="selectChapter(${i})"><svg viewBox="0 0 76 76" aria-hidden="true">${propAt(prop,38,38,72)}</svg><span>${i+1}. ${name}${chapterState(idx,h).cleared.includes(i)?' ✓':''}</span></button>`).join('')}</div></details>`}
function selectChapter(n){queue[0].chapter=n;refreshChapterSetup()}
function refreshChapterSetup(){
 const item=queue[0],h=+$('#hand').value,n=item.chapter,l=+$('#level').value;
 $('#chapter-intro').innerHTML=chapterPreview(item.idx,n,h)+chapterMap(item.idx,n,h);
 $('#guide').innerHTML=exerciseGuide(item.idx,l,h,n);
 const start=$('.setup .btn'),state=chapterState(item.idx,h);if(start)start.textContent=state.offset&&state.chapter===n?'Продолжить →':state.cleared.length?'Начать сюжет →':'Начать →';
 if($('#painting-choice'))$('#painting-choice').innerHTML=optionField('painting','Рисунок',paintingNames[n].map((name,i)=>[i,name]),selectedPainting(n)%5,`profile.prefs.paintChoice={...profile.prefs.paintChoice,[${n}]:+this.value};save()`);
}
function storyGuidePath(idx,n){
 const code=chapterOf(idx,n)[2].split('/')[0],parts=code.split(':');
 if(parts.length===2&&[36,40].includes(idx))return [layoutPoint(parts[0][0]),layoutPoint(parts[1][0])];
 return layoutPath(parts.join(''));
}

function dailyTotals(sessions,rows){
 const plans=sessions.filter(s=>s.kind==='plan');if(!plans.length)return '';
 const ids=new Set(plans.map(s=>s.id)),games=rows.filter(r=>ids.has(r.sid)&&gameIds.includes(r.idx));
 const entries=[];
 for(const s of plans){const sessionRows=games.filter(r=>r.sid===s.id);const lineup=s.lineup||sessionRows.map(r=>({idx:r.idx,chapter:r.chapter}));for(const item of lineup){entries.push({item,row:sessionRows.find(r=>r.idx===item.idx&&r.chapter===item.chapter)})}}
 const successes=sum(games,r=>r.done),tries=sum(games,total),completed=entries.filter(e=>e.row&&!e.row.early).length;
 const old=plans.some(s=>!s.lineup);
 return `<article class="day-totals"><small>Программа · ${date(plans[0].time)}</small><h2>Итог по играм</h2><div class="progress-result"><div><small>Игры завершены</small><strong>${completed}${old?'':' / '+entries.length}</strong></div><div><small>Активное время игр</small><strong>${dur(sum(games,r=>r.sec||0))}</strong></div></div><p>${successes} из ${tries} успешных попыток · <b>${pct(successes,tries)}</b> · ошибок: ${tries-successes}. Разминка, пробы и завершение сюда не входят.</p>${old?'<p class="tiny">Для прежних занятий полный состав плана не записывался.</p>':''}<ol>${entries.map(({item,row})=>`<li><b>${tasks[item.idx][0]}</b> · ${chapterOf(item.idx,item.chapter)?.[0]||'Ранее записанная игра'}<br>${row?`${row.early?'Частично':'Готово'} · ${row.done}/${total(row)} · ${dur(row.sec||0)}`:'Нет записанных попыток'}</li>`).join('')}</ol></article>`;
}

const main=$('main'), btn=(t,a)=>`<button class="btn" onclick="${a}">${t}</button>`;
const light=(t,a)=>`<button class="light" onclick="${a}">${t}</button>`;
const total=r=>r.done+r.miss, pct=(n,d)=>d?`${Math.round(n*100/d)}%`:'—';
const dur=s=>s>=60?`${Math.floor(s/60)} мин ${Math.round(s%60)} с`:`${Math.round(s*10)/10} с`;
let key='h:home', profile, saved=true, demo=false, deviceId;
let level=0, hand=0, paused=true, run=null, queue=[], position=0, sid, session=null, group=0, custom=[], planUsed=null, finished=false;
let assessment=null, assessmentDraft=null, practice=false;

function load(){
 const old=get(key,{});
  profile={...fresh(),...old};
  if(old.schema&&!old.welcome)profile.welcome='offer';
  if(profile.rows.some(r=>r.startDay==null)){migrateCompletionDays();save()}
  if(old.schema!==3){profile.allowed=[...new Set([...profile.allowed,...dailyIds])];profile.schema=3}
  if(demo&&native){
   for(const test of profile.tests)if(test.name==='Демонстрационный замер')for(const item of test.items)for(const a of item.attempts)a.input='touch';
   if(profile.tests.length&&!profile.rows.length)seedPractice();
  }
 if(!old.tests) profile.allowed=[...new Set([...(old.allowed||fresh().allowed),...tasks.map((_,i)=>i).slice(31)])];
 for(const session of profile.sessions)if(session.state==='Идёт')session.state='Прервано';
 level=profile.level;hand=profile.hand;saved=true;custom=[];resetFilters();resetProgress();
}
function boot(){try{deviceId=get('h:device',null)||id();put('h:device',deviceId);load();if(!(browserDemo&&location.hash)){if(profile.welcome==='new')return namePage(true);if(profile.welcome==='reading')return readingPage(true)}page()}catch{main.innerHTML='<article class="warn">Не удалось прочитать локальное хранилище. Данные не изменены.</article>'}}
let screen=0;
function view(body,tab=-1){
 screen=tab;
 const nav=[[0,'Главная','house'],[1,'Игры','game'],[3,'Программа','calendar'],[4,'Прогресс','chart'],[6,'Профиль','person']];
 main.innerHTML=(tab<0?'':`<header class="release-header">${brand}</header><nav class="bottom-nav" aria-label="Разделы">${nav.map(([i,s,shape])=>`<button ${tab===i?'class="on" aria-current="page"':''} onclick="page(${i})">${navIcon(shape)}<span>${s}</span></button>`).join('')}</nav>`)+`<section>${!saved?'<p class="warn">Изменения не сохранены. Проверьте доступное место.</p>':''}${browserDemo&&!browserStorage?'<p class="notice">Браузер отключил хранилище. Результаты доступны до закрытия вкладки.</p>':''}${demo?'<div class="demo-banner">Вымышленный пример. <button onclick="exitDemo()">Выйти из примера</button></div>':''}${body}</section>`;
  decorate(tab);
  window.scrollTo(0,0);
}
function page(tab=0){[today,gamesPage,testPage,program,progressPage,islandPage,profilePage][tab]()}
function gamesPage(){
 custom=[];group=0;
 view(`<div class="release-title"><small>Свободное занятие</small><h1>Игровые режимы</h1><p>${browserDemo?'Используйте левую кнопку мыши. Escape ставит игру на паузу.':'Ведите объекты одним пальцем. В каждой игре можно сделать паузу.'}</p></div><div class="cards modes">${tasks.slice(31,51).map((t,i)=>`<button class="card" ${allowed(i+31)?'':'disabled'} onclick="setup([${i+31}])">${icon(i+31)}<span class="circle">↗</span><div><h3>${t[0]}</h3><p>${t[1]}</p></div></button>`).join('')}</div><details class="record warmup"><summary>Разминка · 31 базовое упражнение и конструктор</summary><div id="filter" class="tabs"></div><p id="plan"></p><div class="cards basic"></div></details>`,1);
  $('.modes').insertAdjacentHTML('beforebegin',`<h2>Повседневная жизнь</h2><div class="cards modes daily">${dailyIds.map(i=>`<button class="card" ${allowed(i)?'':'disabled'} onclick="setup([${i}])">${icon(i)}<span class="circle">↗</span><div><h3>${tasks[i][0]}</h3><p>${tasks[i][1]}</p></div></button>`).join('')}</div><h2>Сюжетные игры</h2>`);
  cards();
  const catalogOrder=[...dailyIds,...gameIds.filter(i=>i<51)];
  for(const [j,card] of [...document.querySelectorAll('.modes .card')].entries()){const wrapper=document.createElement('div');wrapper.className='catalog-tile';card.replaceWith(wrapper);wrapper.appendChild(card);wrapper.insertAdjacentHTML('beforeend',favoriteButton(catalogOrder[j]))}
}
function cards(){
 $('#filter').innerHTML=groups.map((s,i)=>`<button class="${group===i?'on':''}" onclick="group=${i};cards()">${s}</button>`).join('');
  $('.basic').innerHTML=tasks.slice(0,31).map((t,i)=>group&&group!==t[3]?'':`<div class="warm-card"><button class="card" ${allowed(i)?'':'disabled'} onclick="setup([${i}])">${icon(i)}<div><h3>${t[0]}</h3><p>${t[2]==='multi'&&!hasMulti()?(browserDemo?'Имитация мышью':'Нужен мультитач'):groups[t[3]]}</p></div></button><button ${allowed(i)?'':'disabled'} aria-label="${custom.includes(i)?'Убрать':'Добавить'}: ${t[0]}" aria-pressed="${custom.includes(i)}" onclick="pick(${i})">${custom.includes(i)?'✓':'+ В набор'}</button></div>`).join('');
 $('#plan').innerHTML=custom.length?`${custom.map(i=>tasks[i][0]).join(' → ')} ${btn('Начать набор','setup(custom)')}`:'';
}
function pick(i){custom=custom.includes(i)?custom.filter(k=>k!==i):[...custom,i];cards()}
const settings=(handValue,levelValue)=>`<div class="formrow"><label class="field">Рука<select id="hand">${hands.map((n,i)=>`<option value="${i}" ${i===handValue?'selected':''}>${n}</option>`).join('')}</select></label>${levelValue===null?'':`<label class="field">Игровой уровень<select id="level">${levels.map((n,i)=>`<option value="${i}" ${i===levelValue?'selected':''}>${n}</option>`).join('')}</select></label>`}</div>`;

function setup(indices,plan=null,test=null,mode='free',chapter=null){
 const q=test?indices:indices.filter(allowed);
 if(!q.length)return alert('Для текущих настроек нет доступных заданий.');
  queue=plan?copy(plan.items):q.map(i=>({idx:i,level:test?0:level,hand,n:tasks[i][4],limit:0,rest:0}));
  if(!test)for(const item of queue)if(gameIds.includes(item.idx)){
   item.chapter=item.chapter??chapter??nextChapter(item.idx,item.hand);
   if(!plan)item.level=chapterState(item.idx,item.hand).level??(profile.rows.find(r=>r.hand===item.hand&&r.idx===item.idx)?.level??0);
  }
  planUsed=plan;assessment=test;trainingMode=mode;session=null;practice=false;run=null;
  if(plan?.dateId!=null)return renderDaySetup();
 view(`<div class="panel setup"><button onclick="${test?'testPage()':plan?'program()':'gamesPage()'}">← Назад</button><article class="center">${icon(q[0])}<h1>${test?test.name:plan?html(plan.name):q.length===1?tasks[q[0]][0]:'Занятие'}</h1><p>${q.length===1?tasks[q[0]][1]:q.map(i=>tasks[i][0]).join(' → ')}</p>${plan?'':settings(hand,test?null:level)}${test?`<label class="field">Что хочется тренировать?<select id="focus"><option value="-1">Подобрать по замерам</option>${probes.map(p=>`<option value="${p.id}" ${profile.focus===p.id?'selected':''}>${p.name}</option>`).join('')}</select></label>`:''}${wellnessFields('Перед началом')}<p class="tiny">${safe}</p>${btn('Начать →','launch()')}</article></div>`);
}
function wellnessFields(title){return `<h3>${title}</h3><div class="formrow"><label class="field">Боль, 0–10<select id="pain">${wellnessOptions()}</select></label><label class="field">Усталость, 0–10<select id="fatigue">${wellnessOptions()}</select></label></div><details class="record"><summary>Добавить комментарий</summary><label class="field">Ощущения<textarea id="well-note" maxlength="500"></textarea></label></details>`}
function wellnessOptions(){return '<option value="-1">Не отмечено</option>'+Array.from({length:11},(_,i)=>`<option>${i}</option>`).join('')}
function wellness(){return {pain:+$('#pain').value,fatigue:+$('#fatigue').value,note:$('#well-note').value.trim()}}
function launch(trial=false){
  const pre=wellness();
  if(planUsed?.dateId!=null)return launchDay(trial,pre);
  if(planUsed&&pre.pain<=0&&pre.fatigue>=6&&queue.filter(i=>gameIds.includes(i.idx)).length>2){
   if(confirm('Отмечена усталость. Сократить занятие до двух игр?')){const chosen=queue.filter(i=>gameIds.includes(i.idx));queue=queue.filter(i=>!gameIds.includes(i.idx)||i===chosen[0]||i===chosen.at(-1));planUsed={...planUsed,minutes:Math.min(3,planUsed.minutes||profile.minutes),items:copy(queue)}}
  }
 session={id:id(),time:Date.now(),program:planUsed?.id||'',planned:queue.length,pre,post:null,state:pre.pain>0?'Прервано':'Идёт',kind:assessment?'test':planUsed?'plan':'free',hand:planUsed?queue[0].hand:+$('#hand').value};
  session.mode=planUsed?(trainingMode==='calm'?'calm':'personal'):$('#mode')?.value||trainingMode;
  if(planUsed){session.planDay=planUsed.day;session.cycle=planUsed.cycle||planUsed.anchor}
  if(planUsed)session.lineup=queue.filter(i=>gameIds.includes(i.idx)).map(i=>({idx:i.idx,chapter:i.chapter}));
  session.dateId=dayNumber(session.time);if(!trial||pre.pain>0)profile.sessions.unshift(session);
 if(pre.pain>0){save();alert('Занятие не началось из-за отметки боли.');return backHome()}
  if(!planUsed){hand=session.hand;level=assessment?profile.level:+$('#level').value;queue.forEach(x=>Object.assign(x,{hand,level:assessment?0:level}));if(!trial){profile.level=level;profile.hand=hand}if(assessment)profile.focus=+$('#focus').value}
 if(!assessment){
   session.budgetMs=60000*(session.mode==='short'?Math.min(2,profile.minutes):planUsed?.minutes||profile.minutes);
   session.activeMs=0;
   queue.forEach(item=>{item.calm=session.mode==='calm';item.limit=0;if(session.mode==='short')item.n=1});
 }
 if(!save())return backHome();
 sid=session.id;position=0;run=null;practice=false;
 if(assessment){assessmentDraft={id:sid,name:assessment.name,kind:assessment.kind,time:session.time,hand,zone:[...profile.zone],device:deviceId,protocol,items:[]};return testStep()}
  if(planUsed&&!trial)return planStep();
  begin(trial);
}
function testStep(){
  const task=tasks[queue[position].idx];run=null;
 view(`<article class="panel center"><small>Контрольное задание ${position+1} из ${queue.length}</small>${icon(queue[position].idx)}<h1>${task[0]}</h1><p>${task[1]}</p><p>После необязательной пробной попытки запишем до трёх попыток. Пропуск останется без оценки.</p>${btn('Начать замер','begin()')}${light('Пробная попытка','begin(true)')}${light('Пропустить','nextTest()')}${light('Завершить тест','endSession(false)')}</article>`);
}
function begin(isPractice=false){
 if(live)return;
 const item=queue[position];practice=isPractice;
  run={...item,id:id(),sid,time:Date.now(),part:position+1,done:0,miss:0,pauses:0,ms:0,attempts:[],feel:3,goal:practice?1:assessment?3:item.n,device:deviceKey(),engine:version,zone:[...profile.zone],early:true,test:!!assessment,input:planUsed?.input||''};
  run.startDay=dayNumber(run.time);
  if(run.idx===54||run.idx===59)run.goal=practice?1:phrase(run).length;
  if(storyOf(run)){
   const state=chapterState(run.idx,run.hand),same=!practice&&state.chapter===run.chapter&&state.level===run.level&&state.offset>0;
   const picked=run.idx===61?selectedPainting(run.chapter):null;
   run.offset=same&&(picked==null||state.painting===picked)?state.offset:0;
   run.goal=practice?1:Math.max(1,(run.offset?state.target:storyGoal(run))-run.offset);
   if(picked!=null)run.painting=picked;
   if(!practice)rememberChapter(run,false);
  }else if(run.idx===61)run.painting=selectedPainting(run.level);
  if(session.steps&&!practice){const prior=profile.rows.find(r=>r.sid===sid&&r.part===position+1&&r.idx===item.idx&&r.chapter===item.chapter&&r.early);if(prior){run={...copy(prior),early:true,cause:'',pauses:prior.pauses+1};if(storyOf(run))rememberChapter(run,false)}else if(storyOf(run)){run.offset=0;run.goal=storyGoal(run);rememberChapter(run,false)}}
  if(practice)run.limit=0;
 finished=false;play();
}
function deviceKey(){return `${Math.round(innerWidth/8)*8}×${Math.round(innerHeight/8)*8}@${devicePixelRatio} · ${deviceId.slice(0,8)}`}
function upsert(){if(assessment||practice)return true;let k=profile.rows.findIndex(r=>r.id===run.id),row=copy(run);row.sec=Math.round(row.ms/100)/10;if(k<0)profile.rows.unshift(row);else profile.rows[k]=row;return save()}
function markProgress(ms){if(!run||finished||assessment||practice)return;const value=run.ms,budget=session.activeMs;run.ms=ms;if(session.budgetMs)session.activeMs=budget+Math.max(0,ms-value);upsert();run.ms=value;session.activeMs=budget}
function finish(early,cause=''){
 if(!run||finished)return;
 stop();finished=true;run.early=early;run.cause=cause;run.sec=Math.round(run.ms/100)/10;
  if(cause==='Боль'){run.feel=2;session.painStop=true;session.painDay=dayNumber(Date.now());session.state='Прервано';if(!profile.sessions.includes(session))profile.sessions.unshift(session);upsert();return endSession(false)}
  if(practice&&!assessment){if(profile.sessions.includes(session))return planStep();if(planUsed?.dateId!=null)return prepareDay(trainingMode==='calm');return setup(queue.map(x=>x.idx),planUsed,null,session.mode,run.chapter)}
 if(assessment){
  if(cause==='Боль')return endSession(false);
  if(practice)return testStep();
  if(!early){assessmentDraft.items.push(copy(run));return nextTest()}
  return endSession(false);
 }
  if(!early&&run.idx===61&&run.painting!=null&&!latestPain(session))recordPainting(run);
  const first=!streakInfo().today;
  if(!early){run.finishedAt=Date.now();run.finishDay=dayNumber(run.finishedAt);setStepStatus('done')}else if(cause==='Пропущено')setStepStatus('skip');
  if(cause==='Лимит времени'&&session.budgetMs)session.activeMs=Math.max(session.activeMs,session.budgetMs);
  rememberChapter(run,!early);const persisted=upsert();
  if(cause==='Пропущено'&&session.steps){position=nextPlanIndex(queue);return position<0?endSession(false):planStep()}
  if(cause==='Пропущено'&&position+1<queue.length){session.skipped=true;position++;return planStep()}
  const moreGames=!early&&(session.steps?nextPlanIndex(queue)>=0&&session.activeMs<session.budgetMs:position+1<queue.length);
  const feedback=early?({Пропущено:'Задание пропущено.',Досрочно:'Вы завершили игру раньше.', 'Лимит времени':'Время занятия закончилось.'}[cause]||'Игра завершена раньше.'):attemptFeedback(run.done,run.miss);
  view(`<div class="panel"><article class="center result-screen">${icon(run.idx)}<h1>${early?'Игра остановлена':tasks[run.idx][0]+' — готово!'}</h1><div class="results"><p>${feedback}</p></div>${btn(moreGames?'Далее →':'К итогам →','afterGame()')}${moreGames?light('Завершить занятие','endSession(false)'):''}</article></div>`);
  if(!persisted){view(`<article class="panel"><h1>Результат не сохранён</h1><p>Проверьте свободное место и закройте другие вкладки с тренажёром.</p>${btn('Повторить сохранение','retryResult()')}${light('Открыть сохранённую историю','load();backHome()')}</article>`);return}
  if(!early&&run.done)$('.results').insertAdjacentHTML('beforebegin',streakResult(first));
}
function retryResult(){if(!save())return alert('Сохранение не удалось. Можно открыть ранее сохранённую историю.');if(run.early||!session.steps)return afterGame();if(nextPlanIndex(queue)<0)return endSession(true);position=nextPlanIndex(queue);planStep()}
function nextTest(){if(++position===queue.length)return endSession(true);testStep()}
function afterGame(){
  if(!run||!finished)return;
  if(session.steps&&!run.early){const next=nextPlanIndex(queue);if(next<0||session.activeMs>=session.budgetMs)return endSession(next<0);position=next;return planStep()}
 if(run.early||position+1===queue.length)return endSession(!run.early);
 const rest=queue[position++].rest;
  if(!rest)return planStep();
 view(`<article class="center panel"><h1>Далее: ${tasks[queue[position].idx][0]}</h1><p>${tasks[queue[position].idx][1]}</p>${rest?`<p>Перерыв: <b id="rest">${rest}</b> с</p>`:''}<button class="btn" id="continue" onclick="begin()" ${rest?'disabled':''}>Продолжить</button>${light('Завершить','endSession(false)')}</article>`);
 if(rest){const end=Date.now()+rest*1000;const tick=setInterval(()=>{const label=$('#rest');if(!label)return clearInterval(tick);const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));label.textContent=seconds;if(!seconds){$('#continue').disabled=false;clearInterval(tick)}},250)}
}
function endSession(completed){
  if(session.steps)completed=nextPlanIndex(session.steps)<0&&!session.painStop;
 session.state=completed&&!session.skipped?'Завершено':'Прервано';save();
  const rows=profile.rows.filter(r=>r.sid===sid);
  let detail;
  if(session.painStop)detail='<p class="warn">Занятие остановлено из-за боли. Сейчас можно отдохнуть.</p>';
  else if(assessment)detail=`<p>Выполнено замеров: ${assessmentDraft.items.length} из ${queue.length}. Пропуски не считаются ошибками.</p>`;
  else detail=sessionSummary(rows);
  const next=session.kind==='free'&&completed&&!session.painStop&&run?.chapter!=null;
  const actions=next?btn(`Далее: ${chapterOf(run.idx,nextChapter(run.idx,run.hand))[0]}`,`continueAfterSummary(${run.idx})`)+light('Сохранить и выйти','closeSession()'):btn('Сохранить и выйти','closeSession()');
  view(`<article class="center panel result-screen"><h1>${assessment?'Итоги тестирования':'Итоги занятия'}</h1>${detail}${wellnessFields('После занятия')}${actions}</article>`);
}
function continueAfterSummary(idx){const pain=wellness().pain;closeSession();if(pain<=0&&saved)setup([idx])}
function closeSession(){
  session.post=wellness();
  if(session.post.pain>0)session.painDay=dayNumber(Date.now());
 const wasTest=!!assessment;
 if(assessmentDraft?.items.length){assessmentDraft.complete=session.state==='Завершено'&&!session.painStop&&session.post.pain<=0;assessmentDraft.painFree=session.pre.pain===0&&session.post.pain===0;profile.tests.unshift(assessmentDraft)}
 updateAwards();save();backHome();if(wasTest)progressPage();
}
function backHome(){if(live){stop();upsert()}session=null;run=null;assessment=null;assessmentDraft=null;practice=false;planUsed=null;page()}
function nativeBack(){if($('#lesson-dialog'))return closeTutorial();if($('#reading-panel'))return profile.welcome==='reading'?namePage(true):profilePage();if(precisionRun)return $('#precisionPause')?stopPrecision():pausePrecision();if(live)return pause();if(session){if($('.setup'))return backHome();if($('#pain'))return closeSession();if(confirm('Завершить занятие?'))endSession(false);return}if($('#personal-name')&&profile.welcome==='new')return saveName(true,true);if(screen!==0)return backHome();return confirm('Закрыть приложение?')}

let zoneStart=null;
function profilePage(){
 const goals=profile.priorities.map(i=>interests[i][0]).concat(profile.goals.map(g=>html(g.name)));
 view(`<h1>Профиль</h1><article class="profile-intro"><small>На этом устройстве</small><h2>${profile.name?'Здравствуйте, '+html(profile.name)+'!':'Личный профиль'}</h2>${light(profile.name?'Изменить имя':'Добавить имя','namePage()')}</article><article><h2>Любимые игры</h2>${favoriteCards()}</article><article><h2>Мои занятия</h2><p>${hands[profile.hand]} рука · до ${profile.minutes} мин</p><p>Бытовые цели: ${goals.join(', ')||'пока не выбраны'}.</p><div class="toolbar">${light('Рука и зона','handSettings()')}${light('Бытовые цели','goalsPage()')}${light('Длительность','preferences()')}${light('Выбор игр','allowedPage()')}</div></article><article><h2>Настройки</h2>${light('Доступность, анимации и серия','preferences()')}${profile.prefs.hideStreak?'':`<p>Личный рекорд: ${daysText(streakInfo().record)} подряд.</p>`}${light('Альбом раскрасок','paintingAlbum()')}<details class="record"><summary>Данные и сведения</summary><p>Имя и история остаются на устройстве. Удаление данных приложения или браузера удаляет историю. Экспортированные PDF и CSV не зашифрованы.</p><p>${warning}</p>${light('Сбросить программу','resetPlan()')}${light('Удалить историю','clearRecords()')}${!demo?light('Посмотреть вымышленный пример','enterDemo()'):''}</details></article>`,6);
}
function handSettings(){view(`<article><h1>Рука и зона</h1>${settings(profile.hand,null)}${btn('Сохранить руку','saveSettings()')}${light('Зона комфорта','zonePage()')}</article>`,6)}
function saveSettings(){profile.hand=hand=+$('#hand').value;save();profilePage()}
function zonePage(){view(`<article class="panel center"><h1>Зона комфорта</h1><p>Выберите два противоположных угла удобной области, не вытягивая руку. Минимум — 3 × 3 клетки.</p><div class="zone"></div><div class="toolbar">${light('Всё поле','profile.zone=[0,0,100,100];zoneStart=null;save();zonePage()')}${btn('Готово','page(6)')}</div></article>`,6);drawZone()}
function drawZone(){const [x,y,w,h]=profile.zone;$('.zone').innerHTML=Array.from({length:25},(_,i)=>{const a=i%5,b=Math.floor(i/5),on=a*20>=x&&a*20<x+w&&b*20>=y&&b*20<y+h;return `<button aria-label="Строка ${b+1}, столбец ${a+1}" class="${i===zoneStart?'mark':on?'on':''}" onclick="zonePick(${i})">${i===zoneStart?'•':''}</button>`}).join('')}
function zonePick(i){if(zoneStart===null){zoneStart=i;return drawZone()}const a=zoneStart%5,b=Math.floor(zoneStart/5),x=i%5,y=Math.floor(i/5);zoneStart=null;const w=Math.abs(x-a)+1,h=Math.abs(y-b)+1;if(w<3||h<3)alert('Выберите область не менее 3 × 3 клеток.');else{profile.zone=[20*Math.min(x,a),20*Math.min(y,b),20*w,20*h];save()}drawZone()}
function allowedPage(){view(`<h1>Игры в подборе</h1><p>Снимите отметки с игр, которые вам не подходят. Контрольные измерения настраиваются отдельно.</p><article><div class="choice-grid">${tasks.map((t,i)=>i===51||i===52?'':`<label><input type="checkbox" value="${i}" class="allowed" ${profile.allowed.includes(i)?'checked':''}> ${t[0]}</label>`).join('')}</div>${btn('Сохранить','saveAllowed()')}</article>`,6)}
function saveAllowed(){profile.allowed=[51,52,...Array.from(document.querySelectorAll('.allowed:checked'),x=>+x.value)];save();page(6)}
function goalsPage(){view(`<h1>Бытовые цели</h1><p>Личные оценки бытовых действий хранятся отдельно от игровых результатов.</p><article><label class="field">Действие<input id="new-goal" maxlength="100" placeholder="Например, застегнуть пуговицы"></label>${btn('Добавить','addGoal()')}${profile.goals.map((g,i)=>`<div class="strip"><b>${html(g.name)}</b><p>${g.notes.slice(0,5).map(n=>`${date(n.time)}: ${n.value}/10 · ${html(n.text)}`).join('<br>')||'Без записей'}</p>${light('Отметить',`goalNote(${i})`)}</div>`).join('')}</article>`,6)}
function addGoal(){const name=$('#new-goal').value.trim();if(name){profile.goals.push({name,notes:[]});save();goalsPage()}}
function goalNote(i){view(`<article class="panel"><h1>${html(profile.goals[i].name)}</h1><label class="field">Насколько легко получилось? 0 — очень трудно, 10 — легко<select id="rating">${wellnessOptions()}</select></label><label class="field">Комментарий<textarea id="note" maxlength="500"></textarea></label>${btn('Сохранить',`saveGoal(${i})`)}</article>`,6)}
function saveGoal(i){const value=+$('#rating').value;if(value<0)return;profile.goals[i].notes.unshift({time:Date.now(),value,text:$('#note').value.trim()});save();goalsPage()}
function enterDemo(){if(demo)return;demo=true;key='h:example';load();if(!profile.tests.length)seedExample();page()}
function exitDemo(){demo=false;key='h:home';load();backHome()}

// Scene coordinates use the comfort area. The game recorder still measures the actual screen path.
const sceneThemes={
 tea:['#f9e5c7','☕','Доставьте чашку'],river:['#d9edf1','⛵','Причальте'],balance:['#e7e3f8','●','Держите шар в круге'],
 crane:['#f4e6ca','▣','Установите груз'],parking:['#e3e8ec','▲','Поставьте машину'],workshop:['#f9e4d3','◆','Соберите детали'],
 kitchen:['#faedd6','●','Перемешайте тесто'],sew:['#f5e1ec','✦','Сделайте стежки'],key:['#eee5d6','🔑','Поверните ключ'],
 case:['#f4e1cf','▤','Уложите вещи'],stars:['#e5e4fa','✦','Соедините цепь'],music:['#eee5fb','♫','Ведите в ритме'],
 train:['#ebedd2','▣','Проведите состав'],ink:['#ecedfb','✎','Повторите линию'],butterfly:['#e5eed8','🦋','Следуйте за бабочкой'],
 restore:['#f3e4d4','✦','Очистите картину'],pottery:['#fae4d2','🏺','Выровняйте край'],garden:['#e3efd0','🌱','Полейте растения'],
 expedition:['#e3efda','⌖','Посетите стоянки'],ocean:['#d9eaf6','◈','Соберите образцы']
};
const scenePt=(x,y)=>({x,y});
const mixPt=(a,b,t)=>scenePt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);

function makeScene(r,board,point,normal,say){
 const name=tasks[r.idx][5],L=r.level,stage=(r.done+r.miss)%2,[color,glyph,caption]=sceneThemes[name];
  const story=storyOf(r),sections=story?sectionCode(r).split(':').map(layoutPath):null;
  const authored=sections?.[0], destinations=sections?.[1];
  const P=scenePt, start=authored?.[0]||P(16,72), end=authored?.at(-1)||P(83,26), middle=authored?authored.slice(1,-1):[P(35,32),P(62,67)];
 const wide=12-.48*L, count=4+Math.floor(L/2), route=[start,...middle,end];
 const tangle=['stars','train','expedition'].includes(name), parts=['workshop','case','ocean'].includes(name);
 const drifting=['tea','river','crane','parking'].includes(name), tracing=['ink','kitchen','sew','key','music','pottery'].includes(name);
 const areas=['restore','garden'].includes(name);
 const field=point(100,100),origin=point(0,0);
 const toScene=p=>P((p.x-origin.x)*100/(field.x-origin.x),(p.y-origin.y)*100/(field.y-origin.y));
 const toBoard=p=>point(p.x,p.y);
 const arc=(n,from,sweep,rx,ry)=>Array.from({length:n},(_,i)=>P(50+rx*Math.cos(from+sweep*i/(n-1)),51+ry*Math.sin(from+sweep*i/(n-1))));
 const wave=(n,amp)=>Array.from({length:n},(_,i)=>P(15+70*i/(n-1),52+amp*Math.sin((i/(n-1)*(L>=5?3:2)+stage*.5)*Math.PI)));
 const paths={
  ink:wave(count,22),kitchen:arc(count+3,2.5,5.4+(L>=6?2.5:0),31,30),sew:wave(count,20).map((p,i)=>P(p.x,50+(i%2?-1:1)*(13+L))),
  key:arc(count,2.8,1.3+.18*L,31,31),music:wave(count,17),pottery:arc(count,Math.PI,Math.PI,35,26),
  butterfly:wave(48,22)
 };
  const knots=authored||paths[name]||route;
  const branches=tangle?(authored||[start,P(36,49),P(62,49),end]):[];
  if(!story&&tangle&&L>=5)branches.splice(3,0,P(72,71));
  const decoys=branches.slice(1,-1).map((p,i)=>P(p.x,i%2?20:76)).filter(p=>!story||pathGap(p,branches)>wide).slice(0,L>=3?branches.length-2:1);
 const stations=name==='garden'?[P(42,29),P(64,55),P(84,25),P(83,77)]:[P(37,27),P(67,69),P(84,30),P(47,74),P(66,29)];
  const goals=destinations||stations.slice(0,L>=7?stations.length:Math.min(stations.length,2+Math.floor(L/3)));
  const sources=authored||[start,P(13,29),P(22,48),P(15,84)];
  const slots=destinations||[end,P(79,70),P(54,28),P(54,79)].slice(0,L>=7?4:L>=3?3:2);
  const bounds=story?[P(36,48),P(64,34),P(62,73),P(80,55),P(24,26)].filter(p=>pathGap(p,route)>16).slice(0,1+r.chapter%3):[P(39,50),P(63,35),P(63,74),P(80,52)].slice(0,1+Math.floor(L/3));
  const entry=(i)=>P(slots[i].x+(slots[i].x<30?1:-1)*(name==='case'&&L<3?0:14),slots[i].y);
  const reference=story?(destinations?[...sources,...destinations]:authored):tangle?branches:tracing||name==='butterfly'?knots:[];
  const balanceGoal=story?end:P(50,50),harvest=story&&name==='garden'&&[4,5,7].includes(r.chapter);
 const radius=7-L*.25, endRadius=wide;
 let cursor=tracing||name==='butterfly'?knots[0]:start, anchor=cursor, velocity=P(0,0), direction=-.42, last=cursor;
 let next=0, picked=-1, gate=false, hold=0, previousSpeed=0, slosh=0, tickAt=0, elapsed=0, timeInside=0, deviation=0, samples=0;
 let hits=0, errors=0, wrong=-1, active=false, ready=false, waiting=false, water=1, contacted=-1;
 const used=new Set();
 const mult=10;
 const pix=p=>`${p.x*mult},${p.y*mult}`;
 const circle=(p,s,fill,stroke='',dash='')=>`<circle cx="${p.x*mult}" cy="${p.y*mult}" r="${s*mult}" fill="${fill}" stroke="${stroke}" stroke-width="4" ${dash?'stroke-dasharray="10 9"':''}/>`;
 const line=(ps,c='#306e67',w=4,dash='')=>`<polyline points="${ps.map(pix).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${dash?'stroke-dasharray="14 12"':''}/>`;
 const text=(p,s,c='#173d42',mirror=false)=>`<text x="${p.x*mult}" y="${p.y*mult}" ${mirror?'transform="translate('+p.x*mult*2+' 0) scale(-1 1)"':''} fill="${c}" text-anchor="middle" dominant-baseline="central" font-size="${s.length>2?28:55}" font-weight="900">${s}</text>`;
 const pad=(p,s,label,lit=false)=>circle(p,s,lit?'#acdfb8':'#ffffffb9','#407c73',!lit)+text(p,label,'#173d42',field.x<origin.x);
  const butterflyAt=()=>{const f=r.calm?Math.min(next,knots.length-1):cap(elapsed/(3200-L*100),0,1)*(knots.length-1),i=Math.floor(f);return mixPt(knots[i],knots[Math.min(i+1,knots.length-1)],f-i)};
 const distanceToRoute=p=>Math.min(...knots.slice(1).map((b,i)=>{const a=knots[i],x=b.x-a.x,y=b.y-a.y;return distance(p,mixPt(a,b,cap(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)))}));
 let stateLine='',previousArt='';
 function render(){
  let art='',label=caption;
   if(drifting){
   art=bounds.map((p,i)=>pad(p,7+L*.25,name==='river'?'◆':String(i+1))).join('')+pad(end,endRadius,'✓',ready);
    if(story){art=line(route,'#fff7df',22)+line(route,'#526f66',4,true)+art;art+=middle.map((p,i)=>pad(p,4,String(i+1),i<next-1)).join('');if(!profile.prefs.plain)art+=bounds.map(p=>propAt(story[3],p.x*10,p.y*10,134)).join('')}
    if(name==='tea'){if(!story)art+=line([start,P(23,23),end],'#956d4c',3,true)+line([start,P(52,86),end],'#956d4c',3,true);label=`Качание ${Math.round(slosh)}% · проливы ${hits}`}
    if(story&&name==='river'&&active&&allowMotion())art+=`<ellipse cx="${cursor.x*10}" cy="${cursor.y*10}" rx="${75+elapsed%550/10}" ry="${48+elapsed%550/16}" fill="none" stroke="#fffc" stroke-width="6"/>`;
    if(name==='crane')art+=line([anchor,cursor],'#926849',7)+pad(anchor,radius*.75,'⌁');
    if(name==='river'&&!r.calm)art+=text(P(46,18),stage?'↑':'↓','#53879a');
   if(name==='parking'){art+=line([cursor,mixPt(cursor,P(cursor.x+Math.cos(direction)*20,cursor.y+Math.sin(direction)*20),.7)],'#446859',5,true);label='Остановитесь в круге у парковочной отметки'}
  }
  if(tracing){
   art=name==='ink'&&active?'':line(knots,'#75a694',wide*6,true);
   if(name!=='ink'||!active)art+=knots.map((p,i)=>pad(p,Math.max(3,wide*.52),String(i+1),i<next)).join('');
   if(name==='pottery')art+=line([knots[0],P(27,82),P(73,82),knots.at(-1)],'#ae744f',9);
   if(name==='music')label=`Следующая метка: ${Math.min(knots.length,next+1)} · ${waiting?'ждите долю':'можно вести'}`;
   else label=`${caption} · ${next}/${knots.length}`;
  }
  if(tangle){
   art=line(branches,'#8ba9a1',7)+line(branches.slice(0,Math.max(1,next)),'#247761',10);
   art+=decoys.map((p,i)=>line([branches[i],p],'#ac7870',6,true)+pad(p,6,name==='train'?'Б':'×',wrong===i)).join('');
   art+=branches.map((p,i)=>pad(p,6,name==='train'&&i>0?'А':String(i+1),i<next)).join('');
    if(name==='expedition'&&!story)art=line([P(46,12),P(46,88)],'#8cbcc8',60)+line([P(37,49),P(55,49)],'#98684c',16)+art;
   label=wrong>=0?'Вернитесь к последнему освещённому узлу':`${caption} · возвраты ${errors}`;
  }
  if(parts){
   art=slots.map((p,i)=>pad(p,10,String(i+1),used.has(i))+(name==='ocean'?'':pad(entry(i),3,'›',i===picked&&gate))).join('');
    if(name!=='ocean')art+=slots.map((_,i)=>used.has(i)||i===picked?'':pad(sources[i],radius,String(i+1))).join('');
    if(story&&!profile.prefs.plain)art+=slots.map((p,i)=>used.has(i)?propAt(story[3],p.x*10,p.y*10,123):name==='ocean'?propAt(story[3],p.x*10,p.y*10,75):'').join('');
   label=`${caption} · ${used.size}/${slots.length}${hold>0?' · фиксация '+Math.min(100,Math.round(hold/(3.6+L*.38)))+'%':''}`;
  }
  if(areas){
   art=goals.map((p,i)=>pad(p,wide,used.has(i)?'✓':name==='garden'?'✿':'░',used.has(i))).join('');
    if(story&&!profile.prefs.plain)art+=goals.map((p,i)=>used.has(i)&&harvest?'':propAt(used.has(i)&&name==='garden'?'flower':story[3],p.x*10,p.y*10,wide*(used.has(i)?15:12))).join('');
    if(name==='garden')art+=pad(start,9,harvest?'⌂':'≈',water>=.95);else art+=pad(P(53,50),7,'×');
    label=`${harvest?'Соберите и вернитесь к корзине':caption} · ${used.size}/${goals.length}${name==='garden'&&!harvest?' · вода '+Math.round(100*water)+'%':''}`;
  }
  if(name==='balance'){
    art=circle(balanceGoal,wide*1.5,'#fff','#5e8891',true)+pad(anchor,4,'');
   label=`В круге ${(timeInside/1000).toFixed(1)} / ${(2+L*.2).toFixed(1)} с`;
  }
  if(name==='butterfly'){
    const p=butterflyAt();art=(story?line(knots,'#fff6d9',7,true):'')+pad(p,wide*1.15,'✿',distance(cursor,p)<=wide*1.15);label=`В светлом круге ${Math.round(100*timeInside/Math.max(elapsed,1))}%`;
  }
   const shown=active||!parts||name==='ocean';
   if(previousArt!==art){environment.innerHTML=art;previousArt=art}
    player.setAttribute('transform',`translate(${pix(cursor).replace(',',' ')})`);
    if(vehicle)vehicle.setAttribute('transform',`rotate(${direction*180/Math.PI+(r.chapter===7?180:0)})`);
    if(liquid)liquid.setAttribute('transform',`rotate(${Math.min(16,slosh*.18)} 0 -18)`);
   player.setAttribute('visibility',shown?'visible':'hidden');
   if(partNumber)partNumber.textContent=String(picked+1);
  if(label!==stateLine){$('.live').textContent=label;stateLine=label}
 }
 function begin(raw){
  const p=toScene(raw);
  if(parts&&name!=='ocean'){
   picked=sources.findIndex((q,i)=>i<slots.length&&!used.has(i)&&distance(p,q)<=radius+4);
   if(picked<0)return false;
   if(name==='workshop'&&L>=5&&picked!==used.size){say('Сначала установите деталь № '+(used.size+1)+'.');return false}
   cursor=sources[picked];gate=name==='case'&&L<3;
  }else if(distance(p,cursor)>radius+5)return false;
  anchor=cursor;last=cursor;tickAt=clock();active=true;ready=false;elapsed=0;timeInside=0;hold=0;velocity=P(0,0);contacted=-1;
   if(tracing||tangle||story&&drifting)next=1;
  render();return true;
 }
 function move(raw){anchor=toScene(raw);if(!drifting&&name!=='balance')cursor=anchor}
 function advance(dt){
  if(!active)return;
  elapsed+=dt;
  const before=last;
  if(name==='tea')cursor=P(cap(anchor.x,7,93),cap(anchor.y,7,93));
   if(name==='river')cursor=P(cursor.x+(anchor.x-cursor.x)*Math.min(.85,dt*.012),cursor.y+(anchor.y-cursor.y)*Math.min(.85,dt*.012)+(r.calm?0:stage?-1:1)*dt*(.012+.002*L));
  if(name==='crane'){
   velocity=P((velocity.x+(anchor.x-cursor.x)*dt*.000035)*Math.pow(.986,dt),(velocity.y+(anchor.y-cursor.y)*dt*.000035)*Math.pow(.986,dt));
   cursor=P(cursor.x+velocity.x*dt,cursor.y+velocity.y*dt);
  }
  if(name==='parking'){
   const to=Math.atan2(anchor.y-cursor.y,anchor.x-cursor.x),delta=Math.atan2(Math.sin(to-direction),Math.cos(to-direction));
   direction+=cap(delta,-dt*.003,dt*.003);
   if(distance(anchor,cursor)>4)cursor=P(cursor.x+Math.cos(direction)*dt*.044,cursor.y+Math.sin(direction)*dt*.044);
  }
  if(name==='balance'){
    const pivot=story?cursor:P(50,50);
    velocity=P((velocity.x+(anchor.x-pivot.x)*dt*.000018+(story?0:dt*.00010))*Math.pow(.99,dt),(velocity.y+(anchor.y-pivot.y)*dt*.000018)*Math.pow(.99,dt));
   cursor=P(cap(cursor.x+velocity.x*dt,7,93),cap(cursor.y+velocity.y*dt,7,93));
    if(distance(cursor,balanceGoal)<=wide*1.5)timeInside+=dt;
   ready=timeInside>=2000+L*200;
  }
  if(drifting){
   const speed=distance(cursor,before)/Math.max(12,dt);
   if(name==='tea'){
    slosh=cap(slosh-dt*.035+Math.max(0,speed-.19)*dt*.43+Math.max(0,Math.abs(speed-previousSpeed)-.32)*11,0,100);
    if(slosh>=100){hits++;slosh=56;say('Пролив. Сделайте паузу, чтобы жидкость успокоилась.',true)}
    previousSpeed=speed;
   }
   const hit=bounds.findIndex(p=>distance(p,cursor)<10+L*.2);
   if(hit>=0&&hit!==contacted){hits++;say('Задето препятствие. Продолжайте по свободному пути.',true)}
   contacted=hit;
    if(story&&next<route.length&&distance(cursor,route[next])<=endRadius)next++;
    ready=(!story||next===route.length)&&distance(cursor,end)<endRadius&&(name!=='tea'||slosh<62)&&(name!=='crane'||speed<.035)&&(name!=='parking'||distance(anchor,cursor)<7);
  }
  if(tracing){
   const off=distanceToRoute(cursor);deviation+=off;samples++;
   const bad=off>wide;
   if(bad&&contacted!==1)errors++;
   contacted=Number(bad);
   waiting=name==='music'&&next>1&&elapsed-tickAt<420+L*28;
   if(next<knots.length&&distance(cursor,knots[next])<=wide*.78&&!waiting){next++;tickAt=elapsed}
   if(name==='sew'&&next>1&&bad&&wrong<0){wrong=next-1;say('Вернитесь к предыдущему стежку.',true)}
   if(name==='sew'&&wrong>=0&&distance(cursor,knots[wrong])<=wide*.75)wrong=-1;
   ready=wrong<0&&next===knots.length&&distance(cursor,knots.at(-1))<wide;
  }
  if(tangle){
   const branch=decoys.findIndex(p=>distance(cursor,p)<wide*.72);
   if(branch>=0&&wrong<0){wrong=branch;errors++;say('Ложная ветка: вернитесь к последнему правильному узлу.',true)}
   if(wrong>=0&&distance(cursor,branches[next-1])<=wide)wrong=-1;
    if(!story&&name==='expedition'&&L>=3&&wrong<0&&cursor.x>42&&cursor.x<50&&Math.abs(cursor.y-49)>9&&cursor.y<86){wrong=0;errors++;say('Здесь река. Найдите мост или обойдите её снизу.',true)}
   if(wrong<0&&next<branches.length&&distance(cursor,branches[next])<=wide*.75)next++;
   ready=wrong<0&&next===branches.length&&distance(cursor,end)<=wide;
  }
  if(parts){
   if(name==='ocean'){
    const i=slots.findIndex((p,k)=>!used.has(k)&&distance(cursor,p)<wide);
    hold=i>=0&&i===contacted&&distance(cursor,before)<1.6?hold+dt:0;contacted=i;
    if(i>=0&&hold>=360+L*38){used.add(i);hold=0}
    ready=used.size===slots.length;
   }else{
    if(distance(cursor,entry(picked))<=wide*.65)gate=true;
    hold=gate&&distance(cursor,slots[picked])<=wide*.75?hold+dt:0;
    ready=hold>=360+L*38;
   }
  }
  if(areas){
   if(name==='garden'&&distance(cursor,start)<10)water=1;
   const i=goals.findIndex((p,k)=>!used.has(k)&&distance(cursor,p)<=wide);
    if(i>=0&&water>=.24){used.add(i);if(name==='garden'&&!harvest)water-=L>=4?.37:.24}
   if(name==='restore'&&distance(cursor,P(53,50))<7){if(contacted!==1)errors++;contacted=1}else contacted=-1;
    ready=used.size===goals.length&&(!harvest||distance(cursor,start)<10);
  }
  if(name==='butterfly'){
   const p=butterflyAt(),off=distance(cursor,p);deviation+=off;samples++;
   if(off<=wide*1.15)timeInside+=dt;
    if(r.calm){if(off<=wide*.7&&next<knots.length)next++;ready=next>=knots.length&&off<=wide}
    else ready=elapsed>=3200-L*100&&timeInside/elapsed>=.55+L*.026;
  }
  last=cursor;
 }
 function frame(t){
  if(!active)return;
  const dt=cap(t-lastFrame,0,45);lastFrame=t;advance(dt);render();
  frameId=requestAnimationFrame(frame);
 }
 let frameId=0,lastFrame=clock();
  if(name==='balance'){cursor=story?start:P(38,54);anchor=story?start:P(50,50);last=cursor}
 board.style.backgroundColor=color;
 const objectScale=radius*10/38,numbered=parts&&name!=='ocean';
 board.innerHTML=`<svg class="episode" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" style="left:${Math.min(origin.x,field.x)}px;top:${origin.y}px;width:${Math.abs(field.x-origin.x)}px;height:${field.y-origin.y}px;${field.x<origin.x?'transform:scaleX(-1)':''}"><g class="scene-layout"></g><g class="scene-player"><ellipse rx="${radius*10}" ry="${radius*10}" fill="#fff8e7" stroke="#315c56" stroke-width="4"/>${profile.prefs.plain?'':`<g transform="scale(${objectScale}) translate(-38 -38)">${objectArt(name,'scene'+artSerial++)}</g>`}${numbered?'<text x="0" y="14" text-anchor="middle" fill="#133d33" stroke="#fff" stroke-width="1.4" paint-order="stroke fill" font-size="54" font-weight="bold" class="piece-number"></text>':''}</g></svg>`;
  const player=board.querySelector('.scene-player'),environment=board.querySelector('.scene-layout'),partNumber=board.querySelector('.piece-number');
  let vehicle=null,liquid=null;
  if(story&&!profile.prefs.plain){
   const prop=story[3],nearEnd=parts?slots.at(-1):end;
   const decor=propAt(prop,nearEnd.x*10,nearEnd.y*10,165);
   const tag=story[4]==='sky'?'star':story[4]==='garden'?'leaf':story[4]==='water'||story[4]==='reef'?'shell':'cloth';
   environment.insertAdjacentHTML('beforebegin',`<g opacity=".8" pointer-events="none">${decor}${propAt(tag,70+(r.chapter%3)*60,70,130)}${propAt(prop,840-(r.chapter%4)*90,925,145)}</g>`);
   if(name==='parking'){vehicle=player.querySelector('g');const wrapper=document.createElementNS('http://www.w3.org/2000/svg','g');player.insertBefore(wrapper,vehicle);wrapper.appendChild(vehicle);vehicle=wrapper}
   if(name==='tea'){player.insertAdjacentHTML('beforeend','<ellipse class="tea-liquid" cx="-6" cy="-25" rx="22" ry="5" fill="#9d5e3d" opacity=".76"/>');liquid=player.lastElementChild}
  }
 render();
 return {
  begin(p){if(!begin(p))return false;lastFrame=clock();frameId=requestAnimationFrame(frame);return true},
  move,
  stop(){active=false;cancelAnimationFrame(frameId)},
  release(a){
   advance(cap(clock()-lastFrame,1,30));this.stop();
   a.exits=hits+errors;a.samples=samples;a.off=deviation*Math.abs(field.x-origin.x)/100;
    a.error=this.aim?distance(toBoard(cursor),this.aim):null;
   a.scene={hits,errors,reached:next,collected:used.size,hold:Math.round(hold),control:['balance','butterfly'].includes(name)&&elapsed?Math.round(100*timeInside/elapsed):null};
   const ok=ready&&(!drifting||hits<=Math.max(0,2-Math.floor(L/4)))&&(name!=='restore'||errors<=Math.max(0,2-Math.floor(L/4)))&&(name!=='ink'||deviation/Math.max(samples,1)<=wide);
   if(parts&&name!=='ocean'&&ok&&used.size+1<slots.length){used.add(picked);picked=-1;ready=false;hold=0;render();say('Деталь на месте. Возьмите следующую.');return null}
   if(parts&&name!=='ocean'&&ok){used.add(picked);a.scene.collected=used.size}
   return [ok,!ready?'Условие задания ещё не выполнено':drifting?'Слишком много касаний или проливов':'Слишком много отклонений'];
  },
   aim:drifting||tangle?toBoard(end):tracing?toBoard(knots.at(-1)):null,
   route:reference.map(toBoard).map(normal), tolerance:Math.round(wide*Math.abs(field.x-origin.x)/100)
 };
}

const clock=()=>performance.now(), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let live=null;
// WebView 69 leaves pointerType empty on some touchscreen events. Android checks the source first.
const pointerInput=e=>native&&!e.pointerType?'touch':e.pointerType;
function stop(){if(live){const elapsed=clock()-live.start;run.ms+=elapsed;if(!practice&&session?.budgetMs)session.activeMs=Math.min(session.budgetMs,session.activeMs+elapsed);cancelAnimationFrame(live.frame);clearTimeout(live.limit);clearInterval(live.checkpoint);live.scene?.stop()}paused=true;live=null}
function pause(suggest=false){if(precisionRun)return pausePrecision();if(!live)return;stop();run.pauses++;upsert();view(`<article class="center panel">${icon(run.idx)}<h1>Пауза</h1><p>${tasks[run.idx][0]} · ${run.done} из ${run.goal}</p>${suggest?`<p>В последних попытках стало больше ошибок. Хотите немного отдохнуть?</p>${light('Сделать перерыв','this.parentNode.querySelector("h1").textContent="Отдых"'.replaceAll('"',"'"))}`:''}${btn('Продолжить','play()')}${light('Мне больно',"finish(true,'Боль')")}${light('Пропустить',"skipPlay()")}${light('Завершить',"finish(true,'Досрочно')")}</article>`)}
function skipPlay(){if(assessment){if(practice)return testStep();return nextTest()}finish(true,'Пропущено')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',()=>{if(live){stop();upsert()}});
 document.addEventListener('keydown',e=>{if(browserDemo&&e.key==='Escape'&&(live||precisionRun)){e.preventDefault();pause()}});
document.addEventListener('touchstart',e=>{if(e.target.closest('.board')&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
window.addEventListener('resize',()=>{if(live&&(Math.abs($('.board').clientWidth-live.w)>5||Math.abs(innerHeight-live.viewportHeight)>15))pause()});

function play(){
  const r=run,[gameName,originalHint,kind,, ,variant]=tasks[r.idx],L=r.level,c=config(r.idx,L),story=storyOf(r);
  const title=story?gameName+' · '+story[0]:gameName,instruction=story?story[1]:originalHint;
 const heading=queue.length>1?`Игра ${position+1} из ${queue.length}`:groups[tasks[r.idx][3]];
 view(`<div class="game"><div class="row"><button onclick="pause()">Пауза</button><b>${heading}</b><button onclick="finish(true,'Досрочно')">Стоп</button></div><div class="track"><div></div></div><div class="row"><h2>${title}</h2><strong></strong></div><p aria-live="polite"></p><div class="board" aria-label="Игровое поле"></div><div class="live"></div><div class="controls"><button class="danger" onclick="finish(true,'Боль')">Мне больно</button><button onclick="pause()">Перерыв</button></div><small>${hands[r.hand]} рука · ${levels[L]}</small></div>`);
 const board=$('.board'),hint=$('.game p'),w=board.clientWidth;
  hint.textContent=r.calm&&variant==='river'?'Проведите лодку к причалу. В спокойном режиме течения нет.':instruction;
   const largeText=main.classList.contains('large');
   // Compute the recorded field in the original layout; let the surrounding instruction reflow independently.
   if(largeText)main.classList.remove('large');
   board.style.height=Math.max(150,Math.min(480,innerHeight-board.getBoundingClientRect().top-$('.controls').offsetHeight-66))+'px';
   if(largeText)main.classList.add('large');
   hint.style.height=hint.offsetHeight+'px';
   const h=board.clientHeight;
    if(!r.test&&!profile.prefs.plain)board.dataset.surface=sceneBackdrop(r.idx);
    if(story&&!profile.prefs.plain){const custom=profile.prefs.skins?.[r.idx];const place=custom==null?story[4]:({wood:'workshop',cloth:'studio',metal:'town',paper:'cafe',grass:'garden',water:'water',dark:'sky'}[sceneBackdrop(r.idx)]||story[4]);board.style.backgroundImage=`linear-gradient(#fff7e426,#fff7e426),url('${pictureUrls['set'+place]}')`;board.style.backgroundSize='100% 100%';board.style.backgroundPosition='center'}
  const ctx=live={w,viewportHeight:innerHeight,start:clock()};paused=false;
  if(!practice&&session.steps)ctx.checkpoint=setInterval(()=>{if(live===ctx)markProgress(r.ms+clock()-ctx.start)},4000);
  if(!practice&&session?.budgetMs){const left=session.budgetMs-session.activeMs;if(left<=0)return finish(true,'Лимит времени');ctx.limit=setTimeout(()=>finish(true,'Лимит времени'),left)}
 const [zx,zy,zw,zh]=profile.zone,aw=w*zw/100,ah=h*zh/100;
 let maxRadius=Math.min(60,aw*.14,ah*.19);
 if(['order','search','memory','drag','trace','multi'].includes(kind))maxRadius=Math.min(maxRadius,aw*.095,ah*.16);
 if(kind==='multi')maxRadius=Math.min(maxRadius,aw*.082);
 const radius=Math.max(9,maxRadius*c.size);
 board.style.setProperty('--size',radius*2+'px');
 const point=(x,y)=>({x:w*zx/100+aw*(r.hand?100-x:x)/100,y:h*zy/100+ah*y/100});
 const style=p=>`left:${p.x}px;top:${p.y}px`;
 const normal=p=>[Math.round(p.x/w*1000),Math.round(p.y/h*1000)];
 const shuffle=list=>{for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list};
 const grid=n=>{let cols=Math.min(5,Math.ceil(Math.sqrt(n*1.3))),rows=Math.ceil(n/cols);return Array.from({length:n},(_,j)=>point((j%cols+.5)*100/cols,(Math.floor(j/cols)+.5)*100/rows))};
 let round=0, targetIndex, targets=[],destination=[], route=[],pointer=null, step=0, sequence=[], order=[], hintText='',readyAt=0,accept=true,angle=0,trail=null, tolerance=0, memoryAt=0,memoryTrace=[], multi=null;
 const testTurn=()=>r.test?total(r):r.done;
 const el=k=>board.querySelectorAll('.target')[k];
 const target=(p,t,cls='')=>{targets.push(p);return `<div class="target ${cls}" style="${style(p)}">${t}</div>`};
 const spot=(p,t)=>`<div class="spot" style="${style(p)}">${t}</div>`;
  function say(text,bad=false){hint.textContent=text;hint.classList.toggle('error',bad);hint.scrollTop=0}
 function after(ms,fn){const token=round;setTimeout(()=>{if(live===ctx&&round===token)fn()},ms)}
 function visualRoute(){const points=route.map(p=>`${p.x},${p.y}`).join(' ');return `<svg class="route"><polyline points="${points}" fill="none" stroke="white" stroke-linejoin="round" stroke-linecap="round" stroke-width="${variant==='points'?7:2*tolerance}"/><polyline points="${points}" fill="none" stroke="#318671" stroke-width="2.5" stroke-dasharray="5 7"/><polyline id="ink" fill="none" stroke="#c96932" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
 function makeRoute(d){
  const xs=(n,fn)=>Array.from({length:n},(_,k)=>point(...fn(k/(n-1),k)));
  if(variant==='spiral')return xs(35,(t)=>{let a=t*(Math.PI*(2.3+.2*L)),s=1-t*.79;return [50+35*s*Math.cos(a),50+32*s*Math.sin(a)]});
  if(variant==='arch')return xs(24,t=>[15+70*t,65-(27+d%3*5)*Math.sin(t*Math.PI)]);
  if(variant==='corner')return [[15,24],[45,24],[45,72],[68,72],[68,35],[86,35]].slice(0,4+Math.floor(L/4)).map(p=>point(...p));
  if(variant==='straight')return xs(8,t=>[16+t*68,30+t*38]);
  return xs(3+Math.floor(L/3),(t,k)=>[14+t*72,50+((k+d)%2?1:-1)*(variant==='points'?20:14+L)]);
 }
 function draw(){
   round++;let d=testTurn(),body='';targets=[];destination=[];route=[];pointer=null;step=0;memoryAt=0;memoryTrace=[];multi=null;readyAt=0;accept=true;hintText=instruction;
   $('.game strong').textContent=`${d} / ${r.goal}`;$('.track div').style.width=`${100*d/r.goal}%`;$('.live').textContent=`Попыток: ${total(r)} · ${pct(r.done,total(r))} · ${levels[L]}`;
   ctx.presented=clock();
   if(kind==='daily'){ctx.daily=dailyGame(r,board,point,normal,say,w,h,aw,ah);return}
     if(kind==='scene'){ctx.scene?.stop();ctx.scene=makeScene(r,board,point,normal,say);say(hintText+(r.calm&&variant==='river'?' Без течения.':''));return}
  let p=point(...[[30,36],[71,63],[68,29],[29,69],[51,51]][d%5]);
    if(kind==='tap'||kind==='hold')body=target(p,r.test||profile.prefs.plain?'•':objectSvg(variant,'object-art'));
  if(kind==='hold')hintText+=` ${c.hold/1000} с.`;
  if(kind==='drag'){
    const choices=variant==='lemon'||variant==='tile'?1:Math.min(4,2+Math.floor(L/3));
   const tokens={lemon:[''],sort:['◆','●','▲','★'],tile:['▰','▨','▤'],bag:['1','2','3','4'],post:['А','Б','В','Г']}[variant];
   const choicesList=tokens.slice(0,choices),mark=choicesList[d%choicesList.length];
    body=(r.test?choicesList:shuffle(choicesList)).map((v,k)=>{let q=point((k+.5)*100/choices,25+8*(d%2));if(v===mark)destination=[q];return variant==='lemon'?`<div class="cup" style="${style(q)}"></div>`:spot(q,v)}).join('');
   body+=target(point(variant==='tile'?24+14*(d%3):48,76),variant==='lemon'?pic('lemon'):mark);
  }
  if(kind==='order'){
   let n=Math.min(12,Math.max(r.goal,4+Math.floor(L*.8)));if(!order.length)order=shuffle(Array.from({length:n},(_,k)=>k+1));
   targetIndex=order.indexOf(d+1);body=grid(n).map((q,k)=>target(q,order[k],order[k]<=d?'faded':'' )).join('');hintText=`Следующее число: ${d+1}.`;
  }
  if(kind==='search'){
   let ps=grid(c.choices);targetIndex=Math.floor(Math.random()*ps.length);let num=1+(d+round)%7;if(variant==='sky')hintText=`Найдите звезду № ${num}.`;
   body=ps.map((q,k)=>target(q,variant==='sky'?'✧'+(k===targetIndex?num:1+(num+k)%8):k===targetIndex?(variant==='fruit'?'✓':'★'):(variant==='fruit'?'●':'✿'))).join('');
   if(variant==='sky'){ const labels=ps.map((q,k)=>k===targetIndex?num:1+(num+k)%8);if(labels.some((n,k)=>n===num&&k!==targetIndex)){targets=[];body=ps.map((q,k)=>target(q,'✧'+(k===targetIndex?num:labels[k]===num?9:labels[k]))).join('')} }
  }
  if(kind==='alternate'){targetIndex=d%2;body=[point(30-L,50),point(70+L,50)].map((q,k)=>target(q,k===targetIndex?'♫':'·',k===targetIndex?'active':'')).join('')}
  if(kind==='trace'){route=makeRoute(d);tolerance=Math.max(10,radius*(1.29-.033*L));if(d%3===2)route.reverse();body=visualRoute();body+=route.map((q,k)=>variant==='points'||k===0||k===route.length-1?target(q,k===0?'1':variant==='points'?k+1:'✓',k===0?'active':''):'').join('')}
  if(kind==='swipe'){angle=(d+(r.hand?2:0))%4;body=target(point(50,50),['→','↓','←','↑'][angle])}
  if(kind==='memory'){accept=false;sequence=[];for(let i=0;i<c.sequence;i++)sequence.push(shuffle([0,1,2,3].filter(x=>x!==sequence[sequence.length-1]))[0]);body=grid(4).map((q,k)=>target(q,k+1)).join('');
   const interval=900-L*30;sequence.forEach((k,j)=>{after(500+j*interval,()=>el(k).classList.add('active'));after(500+j*interval+interval*.62,()=>el(k).classList.remove('active'))});after(500+sequence.length*interval,()=>{accept=true;readyAt=clock();say(`Повторите порядок: ${sequence.length} касания.`)})}
  if(kind==='signal'){
   body=target(point(50,50),'<span>…</span>');
    after(c.wait+(r.test?[270,620,430][d%3]:Math.random()*900),()=>{el(0).textContent='Да';el(0).classList.add('active');readyAt=clock();say('Теперь коснитесь круга.');if(variant==='window'&&!r.calm)after(c.window,()=>{if(!pointer){missWithoutPointer('Сигнал пропущен');draw()}})})
  }
  if(kind==='multi'){
   let start=[[32,55],[68,55]],end=[[32,24],[68,24]];
   if(variant==='expand'){start=[[39,54],[61,54]];end=[[18,54],[82,54]]}
   if(variant==='contract'){start=[[21,54],[79,54]];end=[[39,54],[61,54]]}
   if(variant==='rotate')end=[[46,20],[54,79]];
   destination=end.map(p=>point(...p));body=(variant==='chord'?'':destination.map((q,k)=>spot(q,k+1)).join(''))+start.map((p,k)=>target(point(...p),k+1)).join('');
  }
  board.innerHTML=body;trail=$('#ink');say(kind==='multi'&&browserDemo?'Мышью: выполните движение 1, затем 2. Имитация без оценки синхронности.':hintText);Object.assign(ctx,{targets,destination,route,sequence,kind,variant,angle,ready:()=>readyAt,allowed:()=>accept});
 }
 const pos=e=>{const b=board.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}};
 const near=(p,a,b)=>{let dx=b.x-a.x,dy=b.y-a.y;let q=cap(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return distance(p,{x:a.x+q*dx,y:a.y+q*dy})};
 function traceDist(p){let min=Infinity;for(let j=1;j<route.length;j++)min=Math.min(min,near(p,route[j-1],route[j]));return min}
 function sample(a,p,t=clock()){
  const d=distance(a.last,p);a.px+=d;a.maxSpeed=Math.max(a.maxSpeed,1000*d/Math.max(8,t-a.prev));
  if(kind==='trace'){const off=traceDist(p);a.off+=off;a.maxOff=Math.max(a.maxOff,off);a.samples++;if(off>tolerance&&!a.out)a.exits++;a.out=off>tolerance}
  if(d>2&&t-a.moved>350){a.stops++;a.moved=t}else if(d>2)a.moved=t;
  const q=[Math.round(t-a.start),...normal(p)];
  const held=t-a.prev>=350;
  if(held)a.path.push([q[0]-1,...normal(a.last)]);
  a.last=p;a.prev=t;
  if(held||q[0]-a.path.at(-1)[0]>=24)a.path.push(q);
  if(a.path.length>480)a.path=a.path.filter((_,i)=>i%2===0||i===a.path.length-1);
 }
 function data(a,ok,reason){let end=clock(),ms=Math.max(0,Math.round(end-(memoryAt||a.start)));
   return {ok,reason:ok?'Успех':reason,at:Math.round(r.ms+end-ctx.start),ms,rt:a.rt??null,px:Math.round(a.px||0),speed:ms?Math.round((a.px||0)*1000/ms):null,maxSpeed:Math.round(a.maxSpeed||0),meanDev:a.samples?Math.round(a.off/a.samples*10)/10:null,maxDev:a.samples&&!a.scene?Math.round(a.maxOff*10)/10:null,exits:a.exits||0,stops:a.stops||0,error:Number.isFinite(a.error)?Math.round(a.error*10)/10:null,start:a.path?.[0]?.slice(1)||null,path:a.path||[],second:a.second||[],sync:a.sync??null,separation:a.separation??null,angle:a.rotation??null,route:ctx.scene?.route||route.map(normal),width:w,height:h,tolerance:ctx.scene?.tolerance||Math.round(tolerance||0),input:a.input||'',scene:a.scene||null}
 }
  function missWithoutPointer(reason){r.miss++;r.attempts.push(data({start:clock()},false,reason));progress()}
 function progress(){if(total(r)%3===0)markProgress(r.ms+clock()-ctx.start)}
  function record(ok,reason,a=pointer){
   if(!a)return;pointer=null;multi=null;
   const t=data(a,ok,reason);
   if(ctx.daily){t.route=ctx.daily.route;t.tolerance=ctx.daily.tolerance;t.coverage=a.coverage;if(a.paint)t.paint=a.paint}
    if(kind==='drag'&&(a.center||r.test))t.route=[targets[0],destination[0]].map(normal);
    const aim=ctx.daily?a.aim:ctx.scene?.aim|| (kind==='drag'&&a.center?destination[0]:kind==='trace'?route.at(-1):kind==='memory'?targets[sequence[Math.min(step,sequence.length-1)]]:targets[targetIndex??0]);
   if(aim&&kind!=='multi'){
     t.aim=normal(aim);
     if(!ctx.scene&&!(r.test&&kind==='drag'&&!a.center))t.error=Math.round(distance(aim,a.center||(['tap','search','order','swipe','alternate'].includes(kind)||ctx.daily?.shape.word?a.p:a.last))*10)/10;
   }
   t.latency=Math.round(a.start-ctx.presented);t.lost=!!a.lost||/Контакт|контакт|Раннее отпускание|Путь не завершён/.test(reason||'')&&!ok;
   if(kind!=='multi'&&kind!=='memory'&&kind!=='hold')motionMetrics(t,a,normal);
    r.attempts.push(t);if(ok)r.done++;else r.miss++;
    const complete=(r.test?total(r):r.done)>=r.goal;
     if(!complete&&!practice){if(story)rememberChapter(r,false);if(story||session.steps)markProgress(r.ms+clock()-ctx.start);else progress()}
    if(ok&&!r.test&&profile.prefs.vibration&&native)Device.feedback(complete||profile.prefs.vibration===2);
   if(complete)return finish(false);
   if(!r.test&&!practice&&needsBreak(r))return pause(true);
   draw();if(!ok)say(`${reason}. ${ctx.daily?.shape.note||hintText}`,true);
   else if(!r.test){board.classList.add('matched');after(360,()=>board.classList.remove('matched'))}
  }
  function pointerData(e,p,k){const t=clock();return {id:e.pointerId,k,input:pointerInput(e),start:t,p,last:p,prev:t,moved:t,px:0,maxSpeed:0,off:0,maxOff:0,samples:0,exits:0,stops:0,out:false,path:[[0,...normal(p)]],error:k>=0?distance(p,targets[k]):null,rt:readyAt?Math.round(t-readyAt):null}}
 function ink(a,p){if(trail)trail.setAttribute('points',[...a.path.map(q=>[q[1]/1000*w,q[2]/1000*h]),[p.x,p.y]].map(x=>x.join(',')).join(' '))}
 function startMulti(e,p,k){
  if(k<0){if(!multi){pointer=pointerData(e,p,k);record(false,'Вне двух целей')}return}
  if(!multi){multi={byId:new Map(),byTarget:[]};pointer=pointerData(e,p,k)}
  if(multi.byId.size>=2||multi.byTarget[k])return;
  e.preventDefault();board.setPointerCapture(e.pointerId);const a=pointerData(e,p,k);multi.byId.set(e.pointerId,a);multi.byTarget[k]=a;el(k).classList.add('active');
  if(multi.byId.size===2&&variant==='chord')checkMulti(false)
 }
 function checkMulti(onRelease){
  if(!multi)return;
  if(multi.byId.size!==2){if(onRelease)record(false,'Потерян контакт');return}
  let [a,b]=multi.byTarget;const sync=Math.round(Math.abs(a.start-b.start));
  if(variant!=='chord'&&!onRelease&&!(distance(a.last,destination[0])<=radius&&distance(b.last,destination[1])<=radius))return;
  let d=distance(a.last,b.last),d0=distance(a.p,b.p),angle=(Math.atan2(b.last.y-a.last.y,b.last.x-a.last.x)-Math.atan2(b.p.y-a.p.y,b.p.x-a.p.x))*180/Math.PI;
   const ok=variant==='chord'?r.calm||sync<=450-L*29:distance(a.last,destination[0])<=radius&&distance(b.last,destination[1])<=radius;
  Object.assign(pointer,{path:a.path,second:b.path,sync,px:a.px+b.px,separation:Math.round(d-d0),rotation:Math.round(((angle+540)%360)-180)});record(ok,variant==='chord'?'Касания не совпали':'Контакт отпущен до контура')
 }
 board.oncontextmenu=e=>e.preventDefault();
  board.onpointerdown=e=>{
   const input=pointerInput(e);
    if(live!==ctx||!accept||e.button!==0||touchOnly&&input!=='touch')return;let p=pos(e),k=targets.findIndex(q=>distance(p,q)<=radius+2);
   if(!r.input)r.input=input;
   if(r.input&&input!==r.input){say(`Продолжите тем же способом, что и в тесте: ${r.input==='mouse'?'мышью':r.input==='pen'?'стилусом':'пальцем'}.`,true);return}
   if(kind==='scene'){if(!pointer&&ctx.scene.begin(p)){pointer=pointerData(e,p,-1);e.preventDefault();board.setPointerCapture(e.pointerId)}return}
  if(kind==='multi'&&e.pointerType!=='mouse')return startMulti(e,p,k);
  if(pointer)return;e.preventDefault();pointer=pointerData(e,p,k);board.setPointerCapture(e.pointerId);
  if(kind==='daily'){if(!ctx.daily.begin(pointer))record(false,'Мимо начальной точки');return}
  if(kind==='multi'){if(k!==step)record(false,'Сначала коснитесь номера '+(step+1));return}
  if(k<0||kind==='trace'&&k!==0)return record(false,'Вне начальной цели');
  if(kind==='signal'&&!readyAt)return record(false,'Раннее касание');
  if(kind==='drag')el(0).classList.add('dragging');
  if(kind==='trace')step=1;
  if(kind==='memory'&&!memoryAt)memoryAt=clock();
  if(kind==='hold'){let a=pointer;el(0).classList.add('hold');const tick=()=>{
    if(live!==ctx||a!==pointer)return;
    let ratio=(clock()-a.start)/c.hold;el(0).style.setProperty('--progress',`${100*Math.min(1,ratio)}%`);
    if(ratio>=1){el(0).classList.add('active');say('Отпустите палец.');if(variant==='balloon'&&!r.calm&&clock()-a.start>c.hold+c.window)return record(false,'Позднее отпускание');if(variant!=='balloon'||r.calm)return}
    ctx.frame=requestAnimationFrame(tick)
   };tick()}
 };
  function measure(p){
   const a=pointer,prev=a.last;sample(a,p);
   if(kind==='daily'){ctx.daily.move(a,p);return}
   if(kind==='scene'){ctx.scene.move(p);return}
   if(kind==='hold'){a.samples++;a.off+=distance(p,a.p);a.maxOff=Math.max(a.maxOff,distance(p,a.p))}
  if(kind==='drag'){a.center={x:targets[0].x+p.x-a.p.x,y:targets[0].y+p.y-a.p.y};el(0).style.cssText=style(a.center)}
  else if(kind==='trace'){
   ink(a,p);let n=Math.min(180,Math.max(1,Math.ceil(distance(prev,p)/4)));
   for(let j=1;j<=n;j++){
    let q={x:prev.x+(p.x-prev.x)*j/n,y:prev.y+(p.y-prev.y)*j/n};
    if(variant==='points'&&step<route.length&&distance(q,route[step])<=radius)el(step++).classList.add('active');
    if(variant!=='points'&&step<route.length&&distance(q,route[step])<=Math.max(7,tolerance*.8))step++;
    if(variant!=='points'&&traceDist(q)>tolerance+2)a.invalid=true;
   }
  }else if(kind!=='swipe'&&distance(p,targets[a.k])>radius+7)a.invalid=true;
 }
 board.onpointermove=e=>{if(kind==='multi'){let a=multi?.byId.get(e.pointerId);if(a){sample(a,pos(e));el(a.k).style.cssText=style(a.last);checkMulti(false)}return}if(pointer?.id===e.pointerId)measure(pos(e))};
 board.onpointerup=e=>{
  if(kind==='multi'&&e.pointerType==='mouse'&&pointer){const a=pointer,p=pos(e);sample(a,p);if(distance(p,variant==='chord'?targets[step]:destination[step])>radius)return record(false,'Мимо контура');if(step++===0){el(0).classList.add('active');pointer=null;return}return record(true)}
  if(kind==='multi'){if(multi?.byId.has(e.pointerId)){sample(multi.byId.get(e.pointerId),pos(e));checkMulti(true)}return}
   const a=pointer;if(!a||a.id!==e.pointerId)return;let p=pos(e);measure(p);
   if(kind==='daily')return record(...ctx.daily.release(a),a);
   if(kind==='scene'){const result=ctx.scene.release(a);return result?record(...result,a):(pointer=null)}
  if(a.invalid)return record(false,kind==='trace'?'Выход за край':'Палец вышел за круг');
   if(kind==='drag'){a.error=distance(a.center,destination[0]);return record(a.error<=radius*(r.idx===51?.55:1.08),'Промах при переносе')}
  if(kind==='hold')return record(clock()-a.start>=c.hold,'Раннее отпускание');
  if(['order','search','alternate'].includes(kind))return record(a.k===targetIndex,'Неверная цель');
  if(kind==='trace'){a.error=distance(p,route[route.length-1]);return record(step===route.length&&a.error<=radius+4,'Путь не завершён')}
  if(kind==='swipe'){const dx=p.x-a.p.x,dy=p.y-a.p.y,v=[dx,dy,-dx,-dy][angle];return record(v>=Math.min(aw,ah)*c.swipe&&Math.abs(angle%2?dx:dy)<v*(.95-.045*L),'Короткий жест или неверное направление')}
  if(kind==='memory'){memoryTrace.push(...a.path.map(q=>[q[0]+Math.round(a.start-memoryAt),q[1],q[2]]));a.path=memoryTrace;if(sequence[step]!==a.k)return record(false,'Неверный порядок');if(++step<sequence.length){pointer=null;say(`Верно: ${step} из ${sequence.length}.`);return}}
  if(variant==='bull')return record(a.error<=radius*(.88-L*.047),'Вне центра мишени');
  record(true)
 };
  board.onpointercancel=e=>{if(pointer?.id===e.pointerId||multi?.byId.has(e.pointerId))record(false,'Контакт прерван')};
 draw();upsert();
}

let filter=[-1,-1,-1,-1],scope={from:'',to:'',device:'',program:''},shown=[],chart=0,journalLimit=20,replayData=null,raf=0;
const date=t=>new Date(t).toLocaleDateString('ru-RU'), when=t=>new Date(t).toLocaleString('ru-RU');
const sum=(rows,f)=>rows.reduce((x,r)=>x+f(r),0), mean=xs=>xs.length?sum(xs,x=>x)/xs.length:null;
const median=xs=>{let s=xs.slice().sort((a,b)=>a-b),k=Math.floor(s.length/2);return !s.length?null:s.length%2?s[k]:(s[k]+s[k-1])/2};
const val=(x,unit='')=>x==null?'—':`${Math.round(x*10)/10}${unit}`;
const attempts=rows=>rows.flatMap(r=>r.attempts||[]);
const values=(rows,k)=>attempts(rows).map(a=>a[k]).filter(Number.isFinite);
const rate=rows=>{let n=sum(rows,total);return n?100*sum(rows,r=>r.done)/n:null};
const inputsOf=row=>[...new Set((row.attempts||[]).map(a=>a.input||''))].sort().join('/');
const compatible=(a,b)=>rowKey(a)===rowKey(b);
const outcome=s=>s.state==='Идёт'?'Прервано до завершения':s.state;
const ownSessions=rows=>{const ids=new Set(rows.map(r=>r.sid));return profile.sessions.filter(s=>ids.has(s.id))};
function metrics(rows){let n=sum(rows,total),a=attempts(rows),totalSec=sum(rows,r=>r.sec||0);return `<div class="summary">${[[pct(sum(rows,r=>r.done),n),'Точность'],[`${sum(rows,r=>r.done)} / ${n}`,'Успехи / попытки'],[dur(totalSec),'Время игры без пауз'],[val(median(a.filter(t=>t.ok&&t.rt!=null).map(t=>t.rt)),' мс'),'Медиана сигнала']].map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>`}
const plots=[['Точность','%',rate],['Время',' с',r=>sum(r,x=>x.sec||0)],['Попытки','',r=>sum(r,total)],['Ошибки','',r=>sum(r,x=>x.miss)],['Игры','',r=>r.length],['Сигнал',' мс',r=>median(attempts(r).filter(a=>a.ok&&a.rt!=null).map(a=>a.rt))],['Скорость¹',' px/с',r=>mean(values(r,'speed'))],['Отклонение¹',' px',r=>mean(values(r,'meanDev'))],['Выходы из зоны','',r=>sum(values(r,'exits'),x=>x)],['Паузы','',r=>sum(r,x=>x.pauses||0)],['Уровень','',r=>mean(r.map(x=>x.level+1))],['Боль после',' /10',r=>mean(ownSessions(r).map(s=>s.post?.pain).filter(n=>n>=0))],['Усталость после',' /10',r=>mean(ownSessions(r).map(s=>s.post?.fatigue).filter(n=>n>=0))],['Завершённые сессии','',r=>ownSessions(r).filter(s=>s.state==='Завершено').length],['Точность удержания','%',r=>rate(r.filter(x=>tasks[x.idx][2]==='hold'))]];
function stats(){let cut=new Date();cut.setHours(0,0,0,0);cut.setDate(cut.getDate()-([7,14,30,90][filter[3]]||1)+1);
 let start=scope.from?Date.parse(scope.from+'T00:00:00'):0,end=scope.to?Date.parse(scope.to+'T23:59:59.999'):Infinity;
 let programs=new Map(profile.sessions.map(s=>[s.id,s.program]));
 shown=profile.rows.filter(r=>(filter[0]<0||r.idx===filter[0])&&(filter[1]<0||r.hand===filter[1])&&(filter[2]<0||r.level===filter[2])&&(filter[3]<0||r.time>=+cut)&&r.time>=start&&r.time<=end&&(!scope.device||r.device===scope.device)&&(!scope.program||programs.get(r.sid)===scope.program));
 let opts=[['Игра',['Все',...tasks.map(t=>t[0])]],['Рука',['Обе',...hands]],['Уровень',['Все',...levels]],['Период',['Всё время','7 дней','14 дней','30 дней','90 дней']]];
   let unique=new Set(shown.filter(r=>r.device).map(rowKey));
  view(`<div class="row wrap"><h1>История игр</h1>${light('Контрольные замеры','progressPage()')}</div><div class="filters">${opts.map(([label,items],i)=>`<label>${label}<select onchange="filter[${i}]=+this.value;journalLimit=20;stats()">${items.map((s,j)=>`<option value="${j-1}" ${filter[i]===j-1?'selected':''}>${s}</option>`).join('')}</select></label>`).join('')}</div><details class="record" ${Object.values(scope).some(Boolean)?'open':''}><summary>Дополнительные фильтры</summary><div class="formrow"><label class="field">С даты<input type="date" value="${html(scope.from)}" onchange="scope.from=this.value;stats()"></label><label class="field">По дату<input type="date" value="${html(scope.to)}" onchange="scope.to=this.value;stats()"></label><label class="field">Экран<select onchange="scope.device=this.value;stats()"><option value="">Любой</option>${[...new Set(profile.rows.map(r=>r.device))].map(v=>`<option ${scope.device===v?'selected':''}>${html(v)}</option>`).join('')}</select></label><label class="field">Версия программы<select onchange="scope.program=this.value;stats()"><option value="">Все</option>${[...new Set(programs.values())].filter(Boolean).map(v=>`<option ${scope.program===v?'selected':''} value="${html(v)}">${html(profile.versions.find(p=>p.id===v)?.name||'Персональный план')} · ${html(v.slice(0,8))}</option>`).join('')}</select></label></div></details>
  ${!shown.length?`<article class="empty">${pic('leaf')}<h2>${profile.rows.length?'Нет записей по фильтру':'Здесь будет история'}</h2><p>Здесь появятся результаты свободных и запланированных игр.</p>${profile.rows.length?light('Сбросить фильтры','resetFilters();stats()'):light('Выбрать игру','gamesPage()')}</article>`:`${metrics(shown)}<article><div class="row wrap"><h2>Динамика по дням</h2><span class="badge">${shown.length} игр · ${new Set(shown.map(r=>r.sid)).size} занятий</span></div><div id="plot"></div><p class="tiny">${unique.size>1?'Выборка содержит разные условия. Эти результаты нельзя трактовать как динамику восстановления.':''} ¹ Расстояния в экранных пикселях CSS.</p></article>
 <article><h2>По тренажёрам</h2><div class="scroll">${byTask(shown)}</div></article>
 <article><h2>Ошибки и разница рук</h2>${errorScale(shown)}${hands.map((h,i)=>{let rows=shown.filter(r=>r.hand===i);return `<p>${h}: ${val(rate(rows),'%')} · ${sum(rows,total)} попыток</p>`}).join('')}<p class="tiny">Сравнивайте только одинаковые условия игры.</p></article>
 <article><h2>Самочувствие</h2>${wellnessSummary(shown)}<div class="toolbar">${light('Бытовые цели','goalsPage()')}${light('Карта касаний','heatPage()')}</div></article>
  <article><h2>История игр</h2><p>Откройте игру, чтобы посмотреть попытки и воспроизвести траекторию.</p><div class="toolbar">${light('Отчёт PDF','report(shown)')}${light('CSV · игры','exportCsv(false)')}${light('CSV · попытки','exportCsv(true)')}</div><div id="journal"></div></article>`}`,4);
 if(shown.length){plot(chart);journal()}}
function resetFilters(){filter=[-1,-1,-1,-1];scope={from:'',to:'',device:'',program:''};journalLimit=20}
function byTask(rows){return `<table><thead><tr><th>Тренажёр</th><th>Игры</th><th>Успехи</th><th>Точность</th><th>Время</th></tr></thead><tbody>${tasks.map((t,i)=>{let set=rows.filter(r=>r.idx===i);return !set.length?'':`<tr><td>${t[0]}</td><td>${set.length}</td><td>${sum(set,r=>r.done)} / ${sum(set,total)}</td><td>${val(rate(set),'%')}</td><td>${dur(sum(set,r=>r.sec||0))}</td></tr>`}).join('')}</tbody></table>`}
function plot(i){chart=i;let bins=new Map();for(let r of shown.slice().reverse()){let day=date(r.time);if(!bins.has(day))bins.set(day,[]);bins.get(day).push(r)}
 let [label,unit,fn]=plots[i],data=Array.from(bins,([day,rs])=>[day,fn(rs)]),max=unit==='%'?100:Math.max(1,...data.map(x=>x[1]||0));
 $('#plot').innerHTML=`<label class="field">Показатель<select onchange="plot(+this.value)">${plots.map(([n],k)=>`<option ${k===i?'selected':''} value="${k}">${n}</option>`).join('')}</select></label><div class="scroll"><div class="chart">${data.map(([d,v])=>`<div class="bar" title="${d}: ${val(v,unit)}"><b>${val(v,unit)}</b><i style="height:${Math.max(v==null?0:2,115*(v||0)/max)}px"></i><small>${d.slice(0,5)}</small></div>`).join('')}</div></div><p class="tiny">${label} · ${data.length} дней с записями</p>`;
 const sc=$('#plot .scroll');sc.scrollLeft=sc.scrollWidth}
function errorScale(rows){let counts=new Map();for(let a of attempts(rows))if(!a.ok)counts.set(a.reason,(counts.get(a.reason)||0)+1);return counts.size?`<ul class="list">${[...counts].sort((a,b)=>b[1]-a[1]).map(([s,n])=>`<li>${html(s)} — <b>${n}</b></li>`).join('')}</ul>`:'<p>Нет записанных ошибок.</p>'}
function wellnessSummary(rows){let sessions=ownSessions(rows),p=sessions.filter(s=>s.pre?.pain>=0&&s.post?.pain>=0),f=sessions.filter(s=>s.pre?.fatigue>=0&&s.post?.fatigue>=0);return `<p>Есть итоговая отметка: ${sessions.filter(s=>s.post&&(s.post.pain>=0||s.post.fatigue>=0)).length} из ${sessions.length} занятий.</p><p>Боль: ${val(mean(p.map(s=>s.pre.pain)))} → ${val(mean(p.map(s=>s.post.pain)))} / 10 (${p.length} пар)<br>Усталость: ${val(mean(f.map(s=>s.pre.fatigue)))} → ${val(mean(f.map(s=>s.post.fatigue)))} / 10 (${f.length} пар)</p>`}
function journal(){let y=scrollY;$('#journal').innerHTML=shown.slice(0,journalLimit).map((r,i)=>`<details class="record"><summary>${tasks[r.idx][0]} · ${r.done}/${total(r)} · ${dur(r.sec)}<small>${when(r.time)} · ${hands[r.hand]} · ${levels[r.level]} ${r.early?'· Прервано':''}</small></summary><div class="toolbar">${light('Попытки',`attemptPage(${i})`)}${light('Сравнить',`comparePage(${i})`)}${light('Отчёт',`report([shown[${i}]])`)}</div></details>`).join('')+(journalLimit<shown.length?light('Показать ещё','journalLimit+=30;journal()'):'');window.scrollTo(0,y)}
function attemptPage(i){let r=shown[i],a=r.attempts||[],s=profile.sessions.find(x=>x.id===r.sid),half=Math.floor(a.length/2);view(`<button onclick="stats()">← Анализ</button><h1>${tasks[r.idx][0]}</h1><p>${when(r.time)} · ${hands[r.hand]} · ${levels[r.level]} · ${html(r.device)}</p><article>${metrics([r])}<p>Пауз: ${r.pauses}. ${r.early?'Прервано.':''} ${html(r.cause)}</p>${s?`<p>Занятие: ${outcome(s)} · ${s.planned} заданий</p>`:''}${half?`<p>Начало (первые ${half}): ${val(rate([{done:a.slice(0,half).filter(x=>x.ok).length,miss:a.slice(0,half).filter(x=>!x.ok).length}]),'%')}. Конец (последние ${half}): ${pct(a.slice(-half).filter(x=>x.ok).length,half)}.</p>`:''}<div class="scroll"><table><thead><tr><th>№</th><th>Итог</th><th>Жест</th><th>Сигнал</th><th>Путь</th><th>Отклонение</th><th></th></tr></thead><tbody>${a.map((t,k)=>`<tr><td>${k+1}</td><td>${html(t.reason)}</td><td>${val(t.ms,' мс')}</td><td>${val(t.rt,' мс')}</td><td>${val(t.px,' px')}</td><td>${val(t.meanDev,' px')}</td><td>${t.path?.length?light('След',`replay(${i},${k})`):''}</td></tr>`).join('')}</tbody></table></div></article>`,2)}
function drawTrace(a,b=null){let w=a.width||320,h=a.height||320;return `<div class="figure"><svg viewBox="0 0 ${w} ${h}" aria-label="След касания">${a.route?.length?`<polyline points="${poly(a.route,w,h)}" fill="none" stroke="#fff" stroke-width="${Math.max(8,2*(a.tolerance||0))}"/><polyline points="${poly(a.route,w,h)}" fill="none" stroke="#4a806c" stroke-width="2" stroke-dasharray="6 7"/>`:''}<polyline id="path1" points="${poly(a.path.map(t=>t.slice(1)),w,h)}" fill="none" stroke="#126b59" stroke-width="4"/><polyline id="path2" points="${poly((b?.path||a.second||[]).map(t=>t.slice(1)),w,h)}" fill="none" stroke="#ae4c23" stroke-width="4" stroke-dasharray="7 3"/><circle id="pos" cx="0" cy="0" r="6" fill="#105c50" visibility="${b?'hidden':'visible'}"/></svg></div>`}
const poly=(path,w,h)=>path.map(p=>`${Math.round(p[0]*w/1000)},${Math.round(p[1]*h/1000)}`).join(' ');
function replay(i,k){let a=shown[i].attempts[k];cancelAnimationFrame(raf);replayData={a,ms:0,started:null};view(`<button onclick="cancelAnimationFrame(raf);attemptPage(${i})">← Попытки</button><h1>След движения</h1><p>Попытка ${k+1} · ${html(a.reason)} · ${val(a.ms,' мс')}</p>${drawTrace(a)}<p class="legend"><small>Сплошная — первое касание</small><small>Пунктир — второе</small></p><input aria-label="Положение на шкале" class="timeline" id="timeline" type="range" min="0" max="${Math.max(1,a.ms)}" value="0" oninput="cancelAnimationFrame(raf);renderReplay(+this.value)"><div class="toolbar">${light('Пуск','playReplay()')}${light('Пауза','cancelAnimationFrame(raf)')}<label>Скорость <select id="speed"><option>.25</option><option>.5</option><option selected>1</option><option>2</option></select> ×</label></div><p>Макс. скорость: ${val(a.maxSpeed,' px/с')} · выходы: ${a.exits} · паузы движения: ${a.stops}</p>${a.sync!=null?`<p>Разница касаний: ${val(a.sync,' мс')} · изменение расстояния: ${val(a.separation,' px')} · изменение угла контактов: ${val(a.angle,'°')}</p>`:''}`,2);renderReplay(0)}
function renderReplay(ms){let a=replayData.a,w=a.width,h=a.height,p=a.path.filter(t=>t[0]<=ms);if(!$('#path1'))return;$('#path1').setAttribute('points',poly(p.map(t=>t.slice(1)),w,h));$('#path2').setAttribute('points',poly((a.second||[]).filter(t=>t[0]<=ms).map(t=>t.slice(1)),w,h));let last=p[p.length-1];if(last){$('#pos').setAttribute('cx',last[1]*w/1000);$('#pos').setAttribute('cy',last[2]*h/1000)}$('#timeline').value=ms;replayData.ms=ms}
function playReplay(){cancelAnimationFrame(raf);let start=performance.now(),base=replayData.ms>=replayData.a.ms?0:replayData.ms;const speed=+$('#speed').value;function tick(t){if(!$('#timeline'))return;let ms=Math.min(replayData.a.ms,base+(t-start)*speed);renderReplay(ms);if(ms<replayData.a.ms)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)}
function comparePage(i){let a=shown[i],others=profile.rows.filter(b=>b.time<a.time&&compatible(a,b));let b=others[others.length-1],ta=a.attempts?.find(t=>t.ok&&t.path?.length),tb=b?.attempts?.find(t=>t.ok&&t.path?.length);let sameGeometry=ta&&tb&&ta.width===tb.width&&ta.height===tb.height&&String(ta.route)===String(tb.route)&&String(ta.start)===String(tb.start);
 view(`<button onclick="attemptPage(${i})">← Попытки</button><h1>Тогда и сейчас</h1><p>Одинаковые игра, уровень, рука, экран, зона и число повторов.</p>${b?`<article><p>${when(b.time)} → ${when(a.time)}</p><p>Точность: ${val(rate([b]),'%')} → ${val(rate([a]),'%')}<br>Ошибки: ${b.miss} → ${a.miss}<br>Время: ${dur(b.sec)} → ${dur(a.sec)}</p>${sameGeometry?drawTrace(ta,tb):'<p>Чтобы наложить траектории, начальные точки и геометрия должны совпасть.</p>'}</article>`:'<article>Нет второй записи в сопоставимых условиях.</article>'}`,2)}
function heatPage(){let grid=new Uint32Array(100);for(let t of attempts(shown))if(t.start){let [x,y]=t.start.map(p=>cap(Math.floor(p/100),0,9));grid[y*10+x]++}let max=Math.max(1,...grid);view(`<button onclick="stats()">← Анализ</button><h1>Карта касаний</h1><p>Начальные точки по активному фильтру, нормированы к игровому полю. Цвет означает число записей в ячейке.</p><div class="figure panel"><svg viewBox="0 0 100 100" aria-label="Карта частоты">${Array.from(grid,(v,i)=>`<rect x="${i%10*10+.25}" y="${Math.floor(i/10)*10+.25}" width="9.5" height="9.5" fill="#105c50" opacity="${.08+.85*v/max}"><title>${v}</title></rect>`).join('')}</svg></div><p>Точек: ${sum(Array.from(grid),x=>x)} · максимум в ячейке: ${Math.max(...grid)}</p>`,2)}
function report(rows){awardMilestone('report');reportRows=rows;view(`<div class="report"><div class="toolbar print-hide">${light('← Прогресс','progressPage()')}${btn('Печать / сохранить PDF','printReport()')}</div><h1>Отчёт · Снова в руках</h1><p>${demo?'Вымышленный пример':'Личный профиль'} · ${rows.length} игр${rows.length?' · '+date(rows.at(-1).time)+' — '+date(rows[0].time):''}</p><article><h2>Контрольные замеры · ${hands[profile.hand]} рука</h2>${testTable(testSeries(),false)}</article><article><h2>Игры</h2>${metrics(rows)}${wellnessSummary(rows)}<div class="scroll">${byTask(rows)}</div></article><article><h2>Наблюдения</h2>${errorScale(rows)}<p>${warning}</p></article></div>`)}
function printReport(){if(!confirm('PDF не зашифрован. Сохранить отчёт?'))return;if(native){let data=Array.from(document.querySelectorAll('.report > p,.report article p,.report .summary div,.report h2,.report li,.report tr,.report .strip b'),e=>e.matches('tr')?Array.from(e.cells,c=>c.innerText.replace(/\n+/g,' ').replace(/ Динамика$/,'')).join(' · '):e.innerText.replace(/\n/g,' · ')).join('\n');if(!Device.pdf(data,JSON.stringify(reportVisuals)))alert('Не удалось сформировать PDF.')}else print()}
function exportCsv(detail){let rows=[['Дата','Игра','Рука','Уровень','Занятие',...(detail?['№','Итог','Длительность мс','Сигнал мс','Путь px','Отклонение px','Выходы','Два касания мс']:['Успехи','Ошибки','Секунды','Паузы','Итог','Конфигурация'])]];
 for(let r of shown){let head=[when(r.time),tasks[r.idx][0],hands[r.hand],r.level+1,r.sid];if(detail)(r.attempts||[]).forEach((t,j)=>rows.push([...head,j+1,t.reason,t.ms,t.rt,t.px,t.meanDev,t.exits,t.sync]));else rows.push([...head,r.done,r.miss,r.sec,r.pauses,r.early?'Прервано':'Готово',r.device])}
  if(rows.length===1)return alert('Нет отдельных попыток для экспорта.');
  rows[0].push('Сюжет','Название сюжета');let index=1;for(const r of shown)for(let i=0;i<(detail?r.attempts.length:1);i++)rows[index++].push(r.chapter==null?'':r.chapter+1,storyOf(r)?.[0]||'');
  if(confirm('CSV не зашифрован. Сохранить локальную копию?'))file(detail?'svr-attempts.csv':'svr-games.csv','text/csv',csv(rows))}

const weekdays=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const protocol=1;
const probes=[
 {id:51,name:'Точность остановки',measure:'Отклонение от центра',key:'error',unit:' px',games:[34,39,35]},
 {id:52,name:'Прямая траектория',measure:'Среднее отклонение',key:'meanDev',unit:' px',games:[31,32,47]},
 {id:19,name:'Кривая траектория',measure:'Среднее отклонение',key:'meanDev',unit:' px',games:[38,37,46]},
 {id:23,name:'Устойчивость',measure:'Смещение от начала',key:'meanDev',unit:' px',games:[33,50,36]},
 {id:9,name:'Реакция на сигнал',measure:'Время реакции',key:'rt',unit:' мс',games:[42,43,41]},
 {id:7,name:'Точность переноса',measure:'Отклонение при отпускании',key:'error',unit:' px',games:[40,36,34]},
 {id:45,name:'Сопровождение',measure:'Время рядом с целью',key:'control',unit:'%',higher:true,games:[45,32,50]},
 {id:44,name:'Воспроизведение',measure:'Среднее отклонение',key:'meanDev',unit:' px',games:[44,41,49]}
];
const coreProbes=[51,52,23,45];
const dayKey=time=>{const d=new Date(time);return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
const addDays=(time,n)=>{const d=new Date(time);d.setDate(d.getDate()+n);return +d};
const dayNumber=time=>{const d=new Date(time);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
const dayGap=(a,b)=>dayNumber(a)-dayNumber(b);
const latestPain=s=>!!(s.painStop||s.pre?.pain>0||s.post?.pain>0);
const plannedContext=()=>`${profile.hand}:${deviceId}:${profile.zone}:${testResults(testHistory()[0])[0]?.input||''}`;
const validTest=t=>t.protocol===protocol&&t.complete&&testResults(t).length>=3&&new Set(testResults(t).map(r=>r.input)).size===1;
const sameTestContext=t=>t.hand===profile.hand&&t.device===deviceId&&String(t.zone)===String(profile.zone);
const testHistory=()=>profile.tests.filter(t=>sameTestContext(t)&&validTest(t));
const proposedUpdate=(draft,route)=>draft&&(!route||draft.checkpoint!==route.checkpoint||draft.anchor!==route.anchor||JSON.stringify(draft.items)!==JSON.stringify(route.items)||draft.advice!==route.advice);
const dailyFocus=[
 ['Освоение управления',0,53,31],['Точность касаний',13,54,46],['Перемещение предметов',7,57,40],['Удержание пальца',23,50,33],['Прямые линии',6,56,47],['Координация',11,45,48],['Комбинированная практика',10,36,62],
 ['Плавность движения',20,31,56],['Точная остановка',1,35,57],['Изменение направления',18,49,62],['Круговые движения',19,37,60],['Последовательность касаний',3,54,59],['Сложные траектории',14,43,38],['Сочетание движений',5,39,42],
 ['Ответ на звонок',6,53,32],['Набор номера',10,54,59],['Замок и молния',20,55,56],['Перенос небольших предметов',16,57,36],['Написание букв',5,58,44],['Набор сообщения',8,59,54],['Бытовая практика',17,60,55],
 ['Точность и плавность',19,61,31],['Темп и контроль',9,41,33],['Последовательность действий',8,62,43],['Привычные действия',24,56,57],['Практика трудных движений',22,46,50],['Ваши бытовые цели',15,53,60],['Подведение итогов',2,58,61]
];

function probeResult(row){
 const probe=probes.find(p=>p.id===row.idx),a=row.attempts;
 const inputs=[...new Set(a.map(x=>x.input))];
 if(!probe||row.early||row.pauses||a.length!==3||inputs.length!==1||!inputs[0]||a.some(x=>x.reason==='Контакт прерван')||!a.every(x=>x.width===a[0].width&&x.height===a[0].height))return null;
 const layout=a.map(x=>JSON.stringify([x.width,x.height,x.route,x.tolerance]));
 const value=median(a.map(x=>probe.key==='control'?x.scene?.control:x[probe.key]).filter(Number.isFinite));
 const score=Math.round(100*row.done/a.length);
 return {probe,row,value,score,input:inputs[0],signature:JSON.stringify([row.idx,row.hand,row.device,row.zone,row.engine,inputs[0],layout])};
}
const testResults=t=>t?t.items.map(probeResult).filter(Boolean):[];
function comparableTestResults(tests){
 const buckets=new Map();
 for(const test of tests)for(const result of testResults(test)){
  if(!buckets.has(result.signature))buckets.set(result.signature,[]);
  buckets.get(result.signature).push({...result,time:test.time});
 }
 return [...buckets.values()];
}
function testingStatus(now=Date.now()){
 const history=testHistory(),last=history[0],full=history.find(t=>t.kind!=='short');
 if(!last)return {kind:'first',label:'Первичное тестирование',due:true};
 if(!full||dayGap(now,full.time)>=28)return {kind:'full',label:'Расширенный тест',due:true};
 const lastSession=profile.sessions.find(s=>s.hand===profile.hand&&s.state==='Завершено'&&s.kind!=='test');
 if((lastSession&&lastSession.time>last.time&&dayGap(now,lastSession.time)>=14)||dayGap(now,last.time)>=14)return {kind:'short',label:'Тест после перерыва',due:true};
 const worked=lastSession?.time>last.time;
 const dueAt=addDays(last.time,7);
 return {kind:'short',label:'Короткий контрольный тест',due:!!worked&&dayGap(now,last.time)>=7,dueAt};
}
function testPage(){
 const status=testingStatus();
 view(`<div class="release-title"><small>Одинаковые условия · сопоставимые замеры</small><h1>Тестирование</h1><p>Выберите руку и удобную зону. Перед каждым замером будет подсказка и возможность попробовать. Любое задание можно пропустить.</p></div><article><h2>${status.label}</h2><p>${status.kind==='short'?'Четыре контрольных задания.':'Восемь контрольных заданий: остановка, линия, спираль, удержание, сигнал, перенос, сопровождение и повторение.'} Сравнение ведётся отдельно для каждой руки, зоны, размеров поля и способа управления.</p><p>Короткий тест предлагается через неделю при наличии занятий, расширенный — через четыре недели. Можно выполнить замер раньше.</p><div class="toolbar">${btn('Начать тестирование',`chooseTest('${status.kind}')`)}${status.kind==='short'?light('Пройти полный тест',"chooseTest('full')"):''}${light('Настроить зону','zonePage()')}</div></article>${profile.tests.length?`<article><h2>История тестирования</h2>${profile.tests.slice(0,8).map(t=>`<p>${date(t.time)} · ${t.name} · ${hands[t.hand]} рука · ${testResults(t).length} замеров${validTest(t)?'':' · не учтён для программы'}</p>`).join('')}${light('Сравнить результаты','progressPage()')}</article>`:''}`,2);
}
function chooseTest(kind){const list=kind==='short'?coreProbes:probes.map(p=>p.id);setup(list,null,{kind,name:kind==='first'?'Первичное тестирование':kind==='full'?'Расширенный тест':'Контрольный тест'})}

function makeRoute(now=Date.now()){
 const history=testHistory();
 if(!history.length)return null;
 const comparisons=comparableTestResults(history);
 const latest=history[0];
 const activeResults=testResults(latest),currentInput=activeResults[0].input;
 const series=comparisons.filter(a=>a[0].input===currentInput&&a[0].row.device===activeResults[0].row.device&&a[0].time>=latest.time-28*86400000);
 const used=new Set(),items=[],reasons=[];
 const past=profile.routes[plannedContext()];
 const sessions=profile.sessions.filter(s=>s.hand===profile.hand&&s.kind!=='test'&&s.time>=addDays(now,-28)&&s.time<=now);
 const pain=profile.sessions.find(s=>(s.hand===profile.hand||s.hand==null)&&latestPain(s));
 const lastActive=sessions.find(s=>s.state==='Завершено');
 const caution=!!pain&&!history.some(t=>t.time>pain.time&&t.painFree)||dayGap(now,Math.max(lastActive?.time||0,latest.time))>=14;
 const tired=sessions.slice(0,2).filter(s=>s.state==='Прервано'||s.post?.fatigue>=6).length>=2;
 const advice=caution?'После боли или длительного перерыва сложность не повышается.':tired?'В двух последних занятиях отмечены усталость или остановка. Занятие сокращено.':'';
 const latestForProbe=new Map();
 for(const entries of series){const key=entries[0].probe.id;if(!latestForProbe.has(key)||latestForProbe.get(key)[0].time<entries[0].time)latestForProbe.set(key,entries)}
 const focus=[...latestForProbe.values()].sort((a,b)=>a[0].score-b[0].score||Number(b[0].probe.id===profile.focus)-Number(a[0].probe.id===profile.focus)||b.length-a.length||a[0].row.idx-b[0].row.idx).slice(0,4);
 const match=[[51,52],[9,51],[19],[52],[7,51],[44,19],[9,44],[19,51],[45,23],[44,52]];
 const daily=dailyIds.map(idx=>({idx,results:match[idx-53].map(k=>latestForProbe.get(k)).find(Boolean)}));
 const goals=preferred().map(idx=>({idx,results:daily.find(x=>x.idx===idx)?.results||focus.find(rs=>rs[0].probe.games.includes(idx))||focus[0]}));
 const classic=[0,1,2].flatMap(i=>focus.map(results=>({idx:results[0].probe.games[i],results})));
 const games=[...goals,...classic.slice(0,2),...daily.filter(x=>x.results).sort((a,b)=>a.results[0].score-b.results[0].score),...classic,...gameIds.map(idx=>({idx,results:focus.find(rs=>tasks[idx][3]===tasks[rs[0].probe.id][3])||focus[0]}))];
 for(const {idx,results} of games){
  if(used.has(idx)||!allowed(idx))continue;
  const [current,previous,earlier]=results;
  const prior=past?.items.find(i=>i.idx===idx);
  const defaultLevel=current.score===100?1:0;
  const adjusted=prior?.level??(advice?0:defaultLevel);
  const expected=idx===54||idx===59?phrase({idx,level:adjusted}).length:prior?.n??2;
  const activity=profile.rows.filter(r=>r.idx===idx&&!r.calm&&r.hand===profile.hand&&r.level===adjusted&&r.engine===version&&r.device===current.row.device&&r.goal===expected&&String(r.zone)===String(profile.zone)&&r.attempts.length&&r.attempts.every(a=>a.input===currentInput&&a.width===r.attempts[0].width&&a.height===r.attempts[0].height)&&sessions.some(s=>s.id===r.sid));
  const evidence=[...new Map(activity.filter(r=>compatible(r,activity[0])).map(r=>[r.sid,r])).values()];
  const variability=evidence.slice(0,3).map(r=>mean(values([r],'variation')));
  const uneven=variability.length===3&&variability.every(Number.isFinite)&&variability[0]>Math.max(variability[1],variability[2])*1.25;
  const confident=!uneven&&evidence.length>=3&&evidence.slice(0,3).every(r=>!r.early&&rate([r])>=80&&sessions.some(s=>s.id===r.sid&&s.state==='Завершено'));
  const decline=previous&&earlier&&current.score<previous.score&&current.score<earlier.score;
  const metricDecline=previous&&earlier&&[current,previous,earlier].every(r=>Number.isFinite(r.value))&&(current.probe.higher?current.value<previous.value*.85&&current.value<earlier.value*.85:current.value>previous.value*1.15&&current.value>earlier.value*1.15);
  const improved=previous&&(current.score>previous.score||current.score===previous.score&&current.value!=null&&previous.value!=null&&(current.probe.higher?current.value>previous.value:current.value<previous.value));
  const change=prior&&current.time>past.time&&past.checkpoint!==latest.id&&improved&&confident&&!caution&&!advice&&!decline&&!metricDecline&&adjusted<9;
  const struggling=evidence.length>=2&&evidence.slice(0,2).every(r=>!r.early&&rate([r])<65);
  const lower=(decline||metricDecline)&&(!past||current.time>past.time)||struggling;
  const level=cap(adjusted+(lower?-1:change?1:0),0,9);
  const n=advice||profile.minutes<=3?1:idx===54||idx===59?1:2;
  used.add(idx);items.push({idx,level,hand:profile.hand,n,limit:0,rest:0});
  reasons.push(`${current.probe.name}: ${current.row.done}/3${previous?` (ранее ${previous.row.done}/3)`:''}. ${decline||metricDecline?'Последний результат ниже двух предыдущих сопоставимых замеров; уровень не повышаем.':struggling?'Последние занятия на этом уровне были сложными.':change?'Три уверенных занятия и улучшение в контрольном замере позволяют предложить следующий уровень.':'Уровень сохраняется или задан по первому тесту.'}`);
  const goal=profile.priorities.find(i=>interests[i].slice(1).includes(idx));
  reasons[reasons.length-1]=(goal!=null?`Ваша цель: ${interests[goal][0]}. `:'')+tasks[idx][1]+' '+reasons.at(-1)+(uneven?' Скорость стала менее ровной, повышение отложено.':'');
 }
 if(!items.length)return null;
 const anchor=past&&dayGap(now,past.anchor)<28?past.anchor:now;
 return {name:'Персональное занятие',anchor,cycle:past?.anchor===anchor?(past.cycle||anchor):anchor,checkpoint:latest.id,items,reasons,advice,hand:profile.hand,input:currentInput};
}
function acceptRoute(){const next=makeRoute();if(!next)return;next.id=id();next.time=Date.now();profile.routes[plannedContext()]=next;profile.versions.unshift(next);save();program()}
function routeForToday(){return profile.routes[plannedContext()]}
function dayItems(route,time,minutes=profile.minutes,conservative=false){
 const day=cap(dayGap(time,route.anchor),0,27),[title,warm,...focus]=dailyFocus[day];
 const accepted=new Map(route.items.map((item,i)=>[item.idx,{...item,why:route.reasons?.[i]}]));
 // A plan saved before the update can immediately use the expanded calendar; newly
 // introduced choices start at level one until a new proposal is accepted.
 const choices=gameIds.filter(allowed);
 const warmups=tasks.slice(0,31).map((_,i)=>i).filter(allowed);
 const warmItem=(idx,phase)=>({idx,level:0,hand:route.hand,n:1,limit:0,rest:0,phase,why:phase==='Разминка'?`Подготовка: ${title.toLowerCase()}.`:'Короткое упражнение для спокойного завершения.'});
  const count=conservative||minutes<=2?1:minutes<=3?2:5;
 const history=profile.rows.filter(r=>r.hand===route.hand&&r.time<time&&dayGap(time,r.time)<28&&choices.includes(r.idx)&&String(r.zone)===String(profile.zone)&&r.device===deviceKey()&&r.engine===version&&total(r)&&inputsOf(r)===route.input&&r.level===(accepted.get(r.idx)?.level??0));
 const lastUse=new Map(),recent=new Map();
 for(const row of history){if(!lastUse.has(row.idx))lastUse.set(row.idx,row.time);if(dayGap(time,row.time)<7&&!recent.has(row.idx)&&!row.early)recent.set(row.idx,row)}
 const priorities=new Set(preferred());
  const samples=new Map(),validSessions=new Set(profile.sessions.filter(s=>s.kind!=='test'&&!latestPain(s)).map(s=>s.id));
  const family=new Map();
  for(const row of history){if(!validSessions.has(row.sid)||row.early||row.pauses||row.calm||!row.attempts.every(a=>a.width===row.attempts[0].width&&a.height===row.attempts[0].height))continue;
   if(row.chapter!=null){const previous=family.get(row.idx)||[];if(previous.length<10)previous.push(row);family.set(row.idx,previous)}
   if(row.chapter!==nextChapter(row.idx,route.hand))continue;
   const list=samples.get(row.idx)||[];if((!list.length||compatible(row,list[0]))&&list.length<8){list.push(row);samples.set(row.idx,list)}}
  // Beta(2,2) prior; decay previous sessions and cap the influence of a long sequence of taps.
  function estimate(idx){
   let success=2,weight=4;
   // Experience with other stories is weak prior evidence, never used for a measured trend.
   const neighbours=(family.get(idx)||[]).filter(r=>r.chapter!==nextChapter(idx,route.hand));
   if(neighbours.length){const strength=Math.min(2,neighbours.length*.4);success+=strength*mean(neighbours.map(r=>r.done/total(r)));weight+=strength}
   for(const row of samples.get(idx)||[]){const n=Math.min(6,total(row))*Math.pow(.5,dayGap(time,row.time)/10);success+=n*row.done/total(row);weight+=n}return success/weight;
  }
  // Compare an individual against their own earlier attempts in matching geometry.
  // A late decline calls for shorter practice, not a harder exercise or a diagnosis.
  function motionLoad(list){
   if(!list||list.length<2)return '';
   const parts=[list[0].attempts,attempts(list.slice(1))];if(parts.some(a=>a.length<3))return '';
   for(const [key,label] of [['lost','контакт чаще прерывался'],['variation','темп стал менее ровным'],['error','отклонение от цели увеличилось'],['rt','ответ на сигнал занял больше времени']]){
    const measures=parts.map(a=>a.map(t=>typeof t[key]==='boolean'?Number(t[key]):t[key]).filter(Number.isFinite));
    if(measures.some(a=>a.length<3))continue;
    const [now,earlier]=measures.map(a=>key==='lost'?mean(a):median(a));if(now>earlier*1.25+(key==='lost'?.15:1))return label;
   }return '';
  }
  const changes=new Map([...samples].map(([idx,list])=>[idx,motionLoad(list)]));
  const rank=idx=>(idx===focus[0]?9:focus.includes(idx)?6:0)+Number(priorities.has(idx))*5+(family.has(idx)?3-7*Math.abs(estimate(idx)-.7):0)+(recent.has(idx)?(100-rate([recent.get(idx)]))/60:0)-Number(lastUse.has(idx)&&dayGap(time,lastUse.get(idx))<=1)*4-Number(!!changes.get(idx))*2;
 const ranked=choices.slice().sort((a,b)=>rank(b)-rank(a)||((a+day*7)%gameIds.length)-((b+day*7)%gameIds.length));
 const picked=[];
 const game=(idx,phase)=>{
  const item=accepted.get(idx),base=item||{idx,level:0,hand:route.hand,n:1,limit:0,rest:0};
   const n=samples.get(idx)?.length||0;
   const change=changes.get(idx);
    return {...base,chapter:nextChapter(idx,route.hand),phase,n:conservative||minutes<=5||change?1:base.n,why:(focus.includes(idx)?`Тема дня: ${title.toLowerCase()}. `:'')+(item?.why||'Для разнообразия движений. ')+(n?` Учтено сопоставимых записей: ${n}; оценка шанса успешной игровой попытки ${Math.round(100*estimate(idx))}%.`:family.has(idx)?' Сюжет новый; учтён опыт в других заданиях этой игры.':' Для этого сюжета пока мало данных: подбор по целям и контрольным заданиям.')+(change?` В последней серии ${change}. Предложен короткий подход.`:'')};
 };
  if(warmups.length)picked.push(warmItem(warmups.includes(warm)?warm:warmups[day%warmups.length],'Разминка'));
  const start=picked.length,gameCount=Math.min(count,choices.length);
 const used=new Set(picked.map(i=>i.idx));
 const add=(list,phase,end)=>{for(const idx of list){if(picked.length>=end)break;if(used.has(idx))continue;const prev=picked.at(-1);const diverse=list.some(i=>!used.has(i)&&tasks[i][3]!==tasks[prev?.idx]?.[3]);if(diverse&&tasks[idx][3]===tasks[prev?.idx]?.[3]&&!focus.includes(idx))continue;picked.push(game(idx,phase));used.add(idx)}};
  add(ranked,'Основная часть',start+Math.max(0,gameCount-1));
  add(ranked.filter(i=>i>=53),'Бытовая практика',start+gameCount);
  for(const idx of ranked){if(picked.length>=start+gameCount)break;if(!used.has(idx)){picked.push(game(idx,'Основная часть'));used.add(idx)}}
  const end=[23,20,0,...warmups].find(i=>!used.has(i)&&warmups.includes(i));if(end!=null)picked.push(warmItem(end,'Завершение'));
  if(gameCount&& !picked.some(i=>i.phase==='Бытовая практика')){
   const daily=picked.slice().reverse().find(i=>i.idx>=53);if(daily)daily.phase='Бытовая практика';
  }
  return picked;
}
function launchToday(calm=false){
  prepareDay(calm);
}
function calendar(route){
 const now=Date.now(),status=testingStatus(now);
 const controlDate=status.due?now:status.dueAt||addDays(route.anchor,7);
 return `<div class="plan-grid">${Array.from({length:28},(_,i)=>{
  const t=addDays(route.anchor,i),day=new Date(t),done=profile.sessions.some(s=>s.kind==='plan'&&s.hand===route.hand&&s.state==='Завершено'&&dayKey(s.time)===dayKey(t));
  const control=dayGap(t,controlDate)>=0&&dayGap(t,controlDate)%7===0;
  const label=done?'Готово':t<now&&dayGap(now,t)>0?'Пропущено':'Доступно';
  return `<div class="${dayKey(t)===dayKey(now)?'current':''}"><button class="plan-day" onclick="planDay(${i})"><b>День ${i+1} · ${weekdays[day.getDay()]} ${day.getDate()}</b><span>${label}${control?' · замер отдельно':''}</span><small>${dailyFocus[i][0]}</small></button></div>`;
 }).join('')}</div>`;
}
function planDay(day){
 const route=routeForToday();if(!route||!dailyFocus[day])return program();
 const now=Date.now(),today=dayGap(now,route.anchor)===day,minutes=today&&makeRoute(now)?.advice?Math.min(3,profile.minutes):profile.minutes;
  const items=today?planForDay(now).items:dayItems(route,addDays(route.anchor,day),minutes);
 view(`<h1>День ${day+1} · ${dailyFocus[day][0]}</h1><p>До ${minutes} мин активной игры · ${hands[route.hand]} рука. ${today?'Можно остановиться в любой момент.':'Предварительный подбор: состав может меняться по вашим результатам.'}</p>${today?planActions():''}<article>${planOutline(items)}</article>${light('К календарю','program()')}`,3);
}
const planOutline=(items,edit=false)=>['Разминка','Основная часть','Бытовая практика','Завершение'].map(phase=>{const stage=items.filter(i=>i.phase===phase);return stage.length?`<h3>${phase}</h3><ol>${stage.map(i=>`<li><b>${tasks[i.idx][0]} · ${chapterOf(i.idx,i.chapter)?.[0]||levels[i.level]}</b><p>${i.why||tasks[i.idx][1]}</p>${edit&&gameIds.includes(i.idx)?replacementMenu(items,i):''}</li>`).join('')}</ol>`:''}).join('');
function replacementMenu(items,item){if(item.status)return '';const options=gameIds.filter(idx=>allowed(idx)&&!items.some(i=>i.idx===idx));return options.length?optionField('replace-'+item.idx,'Заменить игру',[[-1,'Оставить эту игру'],...options.map(i=>[i,tasks[i][0]])],-1,`replacePlanned(${item.idx},+this.value)`):''}
function replacePlanned(old,idx){
 if(!gameIds.includes(idx)||!allowed(idx)||queue.some(i=>i.idx===idx))return;
  const i=queue.findIndex(q=>q.idx===old);if(i<0||queue[i].status)return;
 const accepted=routeForToday()?.items.find(q=>q.idx===idx);queue[i]={...queue[i],idx,level:accepted?.level??0,chapter:nextChapter(idx,queue[i].hand),why:'Выбрано вами взамен предложенной игры.'};planUsed.items=copy(queue);
  const retained=profile.sessions.find(s=>s.id===planUsed.resumeId);if(retained){retained.steps=copy(queue);retained.lineup=queue.filter(i=>gameIds.includes(i.idx)).map(i=>({idx:i.idx,chapter:i.chapter}));save()}
  if($('.setup'))renderDaySetup();
}
const planActions=()=>{const p=planForDay();return p.complete||p.limited||p.pain?btn('Посмотреть итог дня',`activityDay(${p.dateId})`):`<div class="toolbar">${btn(p.existing?'Продолжить занятие':'Начать занятие','launchToday()')}${light('Спокойное занятие','launchToday(true)')}</div>`};
function program(){
 const route=routeForToday(),draft=makeRoute();
 const now=Date.now(),status=testingStatus(now);
 const changed=proposedUpdate(draft,route);
 const day=route?dayGap(now,route.anchor):-1,minutes=draft?.advice?Math.min(3,profile.minutes):profile.minutes;
 view(`<h1>Моя программа</h1><p>28 разных занятий. Можно пропускать дни и отдыхать в удобном темпе.</p>${route&&day>=0&&day<28?`<article class="focus-card"><small>День ${day+1} из 28</small><h2>${dailyFocus[day][0]}</h2><p>${dayItems(route,now,minutes).length} заданий · до ${minutes} мин · ${hands[route.hand]} рука</p>${draft?.advice?`<p>${draft.advice}</p>`:''}${planActions()}${light('Посмотреть состав',`planDay(${day})`)}</article>`:''}${changed?`<article class="proposal"><h2>${route?(day>=28?'Следующий цикл':'Предложение по обновлению'):'Первый план'}</h2>${draft.advice?`<p>${draft.advice}</p>`:''}<details class="record"><summary>Уровни и причины подбора</summary><ol>${draft.items.map((item,i)=>`<li><b>${tasks[item.idx][0]} · ${levels[item.level]}</b><p>${draft.reasons[i]}</p></li>`).join('')}</ol></details>${btn(route?(day>=28?'Начать новый цикл':'Принять изменения'):'Сохранить программу','acceptRoute()')}</article>`:''}${route?`<article><h2>Все 28 дней</h2><p>${date(route.anchor)} — ${date(addDays(route.anchor,27))}. ${status.due?'Можно отдельно пройти контрольный тест.':''}</p>${calendar(route)}${light('Контрольный тест','testPage()')}</article>`:!draft?`<article><p>${profile.tests.length?'Нужно не менее трёх пригодных замеров в одном тесте и хотя бы одна доступная игра.':'Программа появится после первичных замеров.'}</p>${light('К тестированию','testPage()')}</article>`:''}${profile.versions.some(p=>p.reasons)?`<details class="record"><summary>История изменений</summary>${profile.versions.filter(p=>p.reasons).slice(0,12).map(p=>`<div class="strip"><b>${when(p.time)}</b><ul>${p.items.map((i,j)=>`<li>${tasks[i.idx][0]} · ${levels[i.level]}: ${p.reasons[j]}</li>`).join('')}</ul></div>`).join('')}</details>`:''}`,3);
}

function testTable(series,interactive=true){
 return series.length?`<div class="scroll"><table><thead><tr><th>Игровой показатель</th><th>Первый замер</th><th>Последний замер</th><th>Разница</th></tr></thead><tbody>${series.map((a,i)=>{const first=a.at(-1),last=a[0],metric=last.probe,delta=last.value==null||first.value==null||a.length<2?null:last.value-first.value;return `<tr><td>${metric.name}<br><small>${metric.measure} · ${last.input==='mouse'?'мышь':last.input==='touch'?'палец':last.input}</small></td><td>${val(first.value,metric.unit)}<br><small>${date(first.time)} · ${first.row.done}/3</small></td><td>${val(last.value,metric.unit)}<br><small>${date(last.time)} · ${last.row.done}/3</small></td><td>${delta>0?'+':''}${val(delta,metric.unit)}${interactive&&a.length>=2?`<br>${light('Динамика',`testDetail(${i})`)}`:''}</td></tr>`}).join('')}</tbody></table></div>`:'<p>Пока нет пригодных замеров в текущих условиях. Одиночный замер станет началом сравнения.</p>';
}
const testSeries=()=>comparableTestResults(profile.tests.filter(t=>sameTestContext(t)&&t.protocol===protocol&&t.complete));
function testDetail(i){
 const series=testSeries()[i],latest=series[0],first=series.at(-1),a=latest.row.attempts[0],b=first.row.attempts[0];
 const overlay=a.path.length>1&&b.path.length>1&&a.start&&b.start&&JSON.stringify(a.route)===JSON.stringify(b.route);
 const values=series.map(x=>x.value).filter(Number.isFinite),max=Math.max(1,...values);
 view(`<button onclick="progressPage()">← Прогресс</button><h1>${latest.probe.name}</h1><article><h2>${latest.probe.measure}</h2><div class="scroll"><div class="chart">${series.slice().reverse().map(x=>`<div class="bar"><b>${val(x.value,latest.probe.unit)}</b><i style="height:${x.value==null?0:Math.max(2,115*x.value/max)}px"></i><small>${date(x.time)}</small></div>`).join('')}</div></div></article>${overlay?`<article><h2>Первый и последний след</h2>${drawTrace(a,b)}<p>Зелёная линия — последний замер, оранжевая — первый. Показаны первые попытки.</p>${light('Воспроизвести оба следа',`playTestTrace(${i})`)}</article>`:''}`,4);
}
function playTestTrace(i){
 const series=testSeries()[i];playPair(series[0].row.attempts[0],series.at(-1).row.attempts[0]);
}
function playPair(a,b,speed=1){
 const aLine=$('#path1'),bLine=$('#path2');
 cancelAnimationFrame(raf);
 const start=clock(),duration=Math.max(a.ms,b.ms,1);
 function tick(now){
  if(!aLine.isConnected||!bLine.isConnected)return;
  const ms=Math.max(0,now-start)*speed;
  renderPair(a,b,ms);
  if(ms<duration)raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
}
function renderPair(a,b,ms){
 for(const [line,trace] of [[$('#path1'),a],[$('#path2'),b]])line?.setAttribute('points',poly(trace.path.filter(t=>t[0]<=ms).map(t=>t.slice(1)),a.width,a.height));
 if($('#pairPosition'))$('#pairPosition').value=ms;
}
function seedExample(){
 for(const days of [0,7,14,21]){
  const time=addDays(Date.now(),-days),tid=id();
  const items=probes.map(({id:idx},i)=>{
   const attempts=Array.from({length:3},(_,j)=>{const drift=4+days*.34+i+j;return {ok:j<3-Math.floor(days/10),reason:j<3-Math.floor(days/10)?'Успех':'Отклонение',input:touchOnly?'touch':'mouse',width:500,height:340,route:[[180,660],[490,440],[810,330]],tolerance:40,start:[180,660],path:[[0,180,660],[480,490,440+drift*8],[820,810,330]],error:drift,meanDev:drift,scene:{control:87-days},rt:480+days*9+i*30,ms:820,px:310,exits:0,stops:0}});
   return {idx,time,id:id(),sid:tid,hand:0,level:0,device:deviceKey(),zone:[...profile.zone],engine:version,goal:3,done:attempts.filter(a=>a.ok).length,miss:attempts.filter(a=>!a.ok).length,attempts,sec:2.5,early:false,test:true};
  });
  profile.tests.push({id:tid,kind:days===21?'first':days?'short':'full',name:'Демонстрационный замер',time,hand:0,zone:[...profile.zone],device:deviceId,items,protocol,complete:true});
 }
 seedPractice();save();
}

const phrase=r=>storyOf(r)?.[2]||(r.idx===54?'073820516942'.slice(0,r.level+3):['ДА','ДОМ','МАМА','ПАПА','ПРИВЕТ','Я_ДОМА','ДОБРЫЙ','Я_РЯДОМ','КАК_ДЕЛА','ВСЁ_ХОРОШО'][r.level]);
function segmentGap(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=cap(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);return distance(p,{x:a.x+x*t,y:a.y+y*t})}
function pathGap(p,line){let d=Infinity;for(let i=1;i<line.length;i++)d=Math.min(d,segmentGap(p,line[i-1],line[i]));return d}
function dailyShape(r,P,w,h){
  const L=r.level,d=storyStep(r),k=tasks[r.idx][5],size=Math.min(w,h),center=P(50,50),rad=size*.36,story=storyOf(r);
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
 const arc=(start,turn)=>seq(40,t=>({x:center.x+(r.hand?-1:1)*rad*Math.sin(start+t*turn),y:center.y-rad*Math.cos(start+t*turn)}));
 let road=[],keys=[],labels=[],target=0,note=tasks[r.idx][1],radius=size*(.108-.004*L),tol=size*(.107-.0065*L),word='';
 if(k==='dial'||k==='message'){
   word=phrase(r);labels=k==='dial'?[...'1234567890']:[...new Set(word+'АБВГДЕЁЖЗИКЛМНОПРСТУФХЦЧШ')].slice(0,Math.max(new Set(word).size,8+L));
  if(k==='message')labels.sort((a,b)=>a.localeCompare(b,'ru'));
   const cols=k==='dial'?3:Math.ceil(Math.sqrt(labels.length)),rows=Math.ceil(labels.length/cols);
   if(r.hand)labels=labels.map((v,i)=>labels[Math.floor(i/cols)*cols+Math.min(cols,labels.length-Math.floor(i/cols)*cols)-1-i%cols]);
  keys=labels.map((v,i)=>P(k==='dial'&&i===9?50:(.5+i%cols)*100/cols,(.5+Math.floor(i/cols))*100/rows));
  radius=Math.min(w/cols,h/rows)*(.46-.012*L);target=labels.indexOf(word[d]);road=[keys[target]];
  note=`${k==='dial'?'Номер':'Текст'}: ${word} · ${word.slice(0,d)}[${word[d]}]${word.slice(d+1)}`;
  }else if(story&&['call','zip','write'].includes(k)){
   road=layoutPath(sectionCode(r)).map(q=>P(q.x,q.y));note=story[1];
  }else if(story&&(k==='time'||k==='lock')){
   const marks=story[2].split(',').map(Number),i=d%(marks.length-1),from=marks[i],to=marks[i+1];
   road=arc(from*Math.PI/6,(to-from)*Math.PI/6);
   note=k==='time'?`Переведите стрелку с ${from} на ${to}.`:`Поверните ключ от ${from} к отметке ${to}.`;
  }else if(k==='call'){
  road=[P(29-L*1.6,50),P(71+L*1.6,50)];if(L>=3&&d%2)road.reverse();
 }else if(k==='lock'||k==='time'){
  const tick=Math.PI/6,start=k==='lock'?-Math.PI/2:0,n=2+(L+3*d)%9;
   road=arc(start,k==='lock'?(1.2+L*.21)*(d%2?-1:1):tick*n*(r.hand?-1:1));
  if(k==='time')note=d%2?`Минутная стрелка: поставьте 12:${String(5*n).padStart(2,'0')}.`:`Часовая стрелка: поставьте ${n}:00.`;
  }else if(k==='coin'){
   labels=story?story[2].split(':')[0].split(','):['1','2','5','10'].slice(0,2+Math.floor(L/4));target=story?labels.indexOf(story[2].split(':')[1].split(',')[d]):(d+L)%labels.length;
  keys=labels.map((_,i)=>P((i+.5)*100/labels.length,23));road=[P(30+20*(d%3),77),keys[target]];
 }else if(k==='zip')road=seq(28,t=>P(50+(L<3?0:L*1.6)*Math.sin(Math.PI*t)*(d%2?-1:1),84-68*t));
 else if(k==='write'){
  const samples=[['Черта',[[15,50],[85,50]]],['Угол',[[20,23],[20,76],[80,76]]],['Треугольник',[[50,20],[80,76],[20,76],[50,20]]],['1',[[32,38],[54,20],[54,80]]],['2',[[24,38],[38,21],[62,21],[74,37],[27,78],[76,78]]],['Л',[[20,77],[48,20],[80,77]]],['И',[[22,20],[22,78],[78,20],[78,78]]],['М',[[15,77],[15,24],[50,58],[85,24],[85,77]]],['МИ',[[10,73],[10,27],[26,54],[42,27],[42,73],[55,73],[55,27],[55,73],[88,27],[88,73]]],['МИР',[[8,70],[8,30],[18,51],[29,30],[29,70],[40,70],[40,30],[40,70],[62,30],[62,70],[74,70],[74,30],[89,30],[89,50],[74,50]]]];
  const [title,path]=samples[L];road=path.map(([x,y])=>P(r.hand?100-x:x,y));note=`${title} · от 1 по линии, без отрыва`;radius=Math.min(radius,size*.065);
 }else if(k==='pattern'){
  keys=seq(9,(_,i)=>P(18+32*(i%3),18+32*Math.floor(i/3)));
   road=(story?[...sectionCode(r)].map(Number):(d%2?[6,3,0,1,4,7,8,5,2]:[0,4,2,5,8,7,6,3,1]).slice(0,3+Math.floor(2*L/3))).map(i=>keys[i]);
 }else if(k==='paint'){
   radius=size*(.155-.006*L);road=seq(100,t=>({x:center.x+rad*.72*t*Math.cos(8*Math.PI*t),y:center.y+rad*.72*t*Math.sin(8*Math.PI*t)}));
 }
 return {road,keys,labels,target,radius,tol,word,note,k,center,rad};
}
const coords=ps=>ps.map(p=>`${p.x},${p.y}`).join(' ');
function exampleMotion(idx,L,hand,chapter=null){
  const {road,k,keys,word,labels}=dailyShape({idx,level:L,hand,done:0,chapter},(x,y)=>({x:hand?200-x*2:x*2,y:y*1.1}),200,110);
 const points=word?[...word].slice(0,5).map(s=>keys[labels.indexOf(s)]):road;
 const path='M'+coords(points).split(' ').join(' L');
  return `<svg class="guide" viewBox="0 0 200 110" role="img" aria-label="Демонстрация: ${tasks[idx][0]}"><rect width="200" height="110" rx="15" fill="#e9f1e6"/><g transform="translate(64 20)" opacity=".5">${objectArt(k,'dailyGuide'+artSerial++)}</g><path d="${path}" stroke="#307e70" stroke-width="3" stroke-dasharray="5 3" fill="none"/>${[points[0],points.at(-1)].map((p,i)=>`<circle cx="${p.x}" cy="${p.y}" r="7" fill="${i?'#2b695b':'#eeb955'}"/>`).join('')}<g ${allowMotion()?'':`transform="translate(${points[0].x} ${points[0].y})"`}><path d="M-4 13V-6a4 4 0 1 1 8 0v9c8-3 12 3 8 11l-2 4H0z" fill="#f5c18d" stroke="#6e4839" stroke-width="1.5"/>${allowMotion()?`<animateMotion dur="3s" repeatCount="indefinite" path="${path}"/>`:''}</g></svg>`;
}
function dailyGame(r,board,P,normal,say,w,h,aw,ah){
 const shape=dailyShape(r,P,aw,ah),{road,keys,labels,target,radius:R,tol,word,note,k,center:C,rad}=shape;
 const first=road[0],last=road.at(-1),paint=k==='paint',free=k==='coin',timed=k==='time'||k==='lock';
 const disk=(q,r,fill,text='',stroke='#21594e')=>`<circle cx="${q.x}" cy="${q.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/><text x="${q.x}" y="${q.y}" font-size="${r*.97}" text-anchor="middle" dy=".34em" fill="#123d37" font-weight="bold">${text}</text>`;
 const line=(pts,col,width,extra='')=>`<polyline points="${coords(pts)}" fill="none" stroke="${col}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
   const uid='daily'+artSerial++,collection=r.chapter??r.level,choice=(r.painting??collection*5)%5;
  const object=(q,size,key)=>`<g transform="translate(${q.x-size} ${q.y-size}) scale(${size/38})">${objectArt(key,uid+key)}</g>`;
  let art='',cells=[],filled=0,step=1,invalid=false,prev,trail=[],outside=false,coverage=0;
 if(word)art=keys.map((q,j)=>disk(q,R,j===target&&r.level<4?'#ffda7d':'white',labels[j])).join('');
 else if(paint){
  const pitch=rad/16;
  for(let j=-16;j<=16;j++)for(let i=-16;i<=16;i++){
     const theta=Math.atan2(j,i),edge=paintRim(collection,choice,theta);
    if(Math.hypot(i,j)<=edge)cells.push({x:C.x+i*pitch,y:C.y+j*pitch,index:(j+16)*33+i+16,zone:(i>=0?1:0)+(j>=0?2:0)});
  }
   art=cells.map(p=>`<rect data-paint x="${p.x-pitch/2}" y="${p.y-pitch/2}" width="${pitch+.55}" height="${pitch+.55}" fill="${['#fff9e9','#f5eddb','#f8f3e5','#f1e8d4'][p.zone]}"/>`).join('');
    art+=`<g opacity=".9" transform="translate(${C.x-rad*.8} ${C.y-rad*.8}) scale(${rad/50})">${paintingLine(collection,choice)}</g>`;
 }else{
  if(timed){art+=disk(C,rad*1.14,'#fff8e7');if(k==='time'){
    for(let j=1;j<=12;j++)art+=disk({x:C.x+Math.sin(j*Math.PI/6)*rad*(r.chapter!=null&&r.hand?-1:1),y:C.y-Math.cos(j*Math.PI/6)*rad},rad*.115,'white',j);
   art+=line([C,{x:C.x,y:C.y-rad*(r.done%2?.55:1)}],'#203f39',3);
   }else art+=disk(C,R,'#f1bf64')+object(C,R,skinObject(r.idx,'lock'))}
   if(k==='write')art+=Array.from({length:5},(_,i)=>line([{x:C.x-aw*.44,y:C.y+(i-2)*ah*.16},{x:C.x+aw*.44,y:C.y+(i-2)*ah*.16}],'#809891',1)).join('');
   if(free)art+=`<g opacity=".43">${object({x:C.x,y:C.y-R*.75},R*1.65,skinObject(r.idx,'coin'))}</g>`+keys.map((q,j)=>disk(q,R,'white',labels[j])).join('');
  if(k==='pattern')art+=keys.map(q=>disk(q,R*.7,'#d8efeb')).join('');
   if(!free)art+=line(road,'#fff',tol*2)+line(road,k==='zip'?'#8e755a':'#347865',k==='zip'?tol*.66:3,'stroke-dasharray="4 5"');
   if(k==='pattern')art+=road.filter((q,j)=>road.indexOf(q)===j).map(q=>disk(q,R,'white',road.map((p,j)=>p===q?j+1:null).filter(Boolean).join('·'))).join('');
   else if(!free)art+=disk(last,R*.88,'#b6e7bb',k==='time'?(storyOf(r)?storyOf(r)[2].split(',')[storyStep(r)%(storyOf(r)[2].split(',').length-1)+1]:String(2+(r.level+3*r.done)%9)):'✓');
 }
  board.innerHTML=`<svg class="route" viewBox="0 0 ${w} ${h}">${art}<g id="stroke"><polyline fill="none" stroke="#d78041" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g class="daily-object">${disk({x:0,y:0},R,paint?'#34846944':'#ffdc86',free?labels[target]:'')}${!paint&&!free&&!profile.prefs.plain?object({x:0,y:0},R*.86,k==='lock'?'key':skinObject(r.idx,k)):''}</g></g></svg>`;
  const layer=$('#stroke'),moving=layer.querySelector('.daily-object'),track=layer.querySelector('polyline'),pixels=board.querySelectorAll('[data-paint]'),required=55+4*r.level;
  const story=storyOf(r);if(story&&!profile.prefs.plain){const svg=board.querySelector('svg');svg.insertAdjacentHTML('afterbegin',`<g opacity=".7" pointer-events="none">${propAt(story[3],w*.13,h*.12,Math.min(w,h)*.23)}${propAt(story[3],w*.87,h*.9,Math.min(w,h)*.18)}</g>`)}
 function show(q){
   if(word){layer.setAttribute('visibility','hidden');return}
   moving.setAttribute('transform',`translate(${q.x} ${q.y})`);
    if(paint){say(`${paintingNames[collection][choice]} · закрашено ${Math.floor(coverage)}% из ${required}% · выходов: ${exits}`);return}
   track.setAttribute('points',coords(timed?[C,q]:trail));
   if(timed)track.setAttribute('stroke-width',k==='lock'?9:5);
 }
 let exits=0;
 say(note);show(paint?C:first);
 function begin(a){
  prev=a.p;a.aim=first;a.error=distance(a.p,first);a.rt=Math.round(a.start-ready);
  return paint||a.error<=R;
 }
 function move(a,p){
  if(word){if(distance(p,first)>R+3)invalid=true;return}
  const n=Math.min(400,Math.max(1,Math.ceil(distance(prev,p)/3)));
  for(let i=1;i<=n;i++){
   const q=mixPt(prev,p,i/n);
   if(paint){
    let inside=false;
    for(let j=0;j<cells.length;j++){const cell=cells[j],d=(q.x-cell.x)**2+(q.y-cell.y)**2;
     if(d<(rad/16)**2)inside=true;
      if(!cell.used&&d<=R*R){cell.used=true;pixels[j].setAttribute('fill',paintingColors[(choice+cell.zone)%5]);filled++}}
    if(!inside&&!outside)exits++;outside=!inside;coverage=100*filled/cells.length;continue;
   }
   if(free)continue;
   const off=pathGap(q,road);a.samples++;a.off+=off;a.maxOff=Math.max(a.maxOff,off);
   if(off>tol+1){invalid=true;if(!outside)exits++}outside=off>tol+1;
   while(step<road.length&&distance(q,road[step])<=tol*.82)step++;
    if(k==='pattern'&&keys.some(v=>distance(q,v)<R*.65&&!road.slice(0,step+1).includes(v)&&(!storyOf(r)||pathGap(v,road)>R*.65)))invalid=true;
  }
  if(trail.length<350)trail.push(p);prev=p;show(p);
 }
 function release(a){
  a.exits=exits;
  if(word)return [!invalid,'Удерживайте касание на клавише'];
   if(paint){a.coverage=Math.round(coverage);a.error=null;a.aim=null;const ok=coverage>=required&&exits<=Math.max(0,3-Math.floor(r.level/3));if(ok)a.paint=cells.filter(p=>p.used).map(p=>p.index);return [ok,`Закрашено ${Math.floor(coverage)}%, выходов: ${exits}`]}
  a.aim=last;a.error=distance(a.last,last);
  const reached=a.error<=(free?R:tol)&& (free||step===road.length);
  a.lost=!reached&&a.error>R;
  return [!invalid&&reached,invalid?'Вышли за дорожку':free?'Проверьте отделение':'Доведите до метки'];
 }
 const ready=clock();
 return {begin,move,release,shape,route:paint||word?[]:road.map(normal),tolerance:tol};
}

let trainingMode='free',lastPress=null;
const warning='«Снова в руках» предназначено для самостоятельной практики игровых движений. Приложение не заменяет медицинскую диагностику, лечение и назначенную реабилитацию. При использовании после заболевания или травмы согласуйте занятия со специалистом. При возникновении боли прекратите упражнение.';
const interests=[['Кнопки телефона',54,59],['Проведение пальцем',53,56],['Мелкие движения',60,55],['Письмо',58,44],['Плавность',61,56,31],['Перенос предметов',57,40],['Координация руки и зрения',55,45,60],['Последовательные действия',62,59,54]];
const preferred=()=>[...new Set(profile.priorities.flatMap(i=>interests[i].slice(1)))];
const allowMotion=()=>!profile.prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const joinOptions=(options,current)=>options.map(([key,name])=>`<option value="${key}" ${String(key)===String(current)?'selected':''}>${name}</option>`).join('');
const optionField=(key,title,options,current,action='')=>`<label class="field">${title}<select id="${key}" onchange="${action}">${joinOptions(options,current)}</select></label>`;
const controls=[['simple','Простое меню',['Нет','Да']],['text','Размер текста',['Обычный','Увеличенный','Крупный']],['size','Размер кнопок',['Обычный','Увеличенный','Крупный']],['theme','Цветовая тема',['Светлая','Тёмная']],['contrast','Контрастность',['Обычная','Повышенная']],['plain','Игровая графика',['Детальная','Упрощённая']],['motion','Анимации',['Полные','Сокращённые','Отключены']],['side','Управление',['Стандартное','Слева','Справа']],['vibration','Тактильный отклик',['Нет','Обычный','Усиленный']],['delay','Защита от повтора',['250 мс','500 мс','800 мс','Выкл.']]];
function preferences(){
 const fixed=[2,3,5,10,15];
 view(`<h1>Удобство и нагрузка</h1><article><div class="choice-grid">${controls.filter(([key])=>native||key!=='vibration').map(([key,name,labels])=>optionField(key,name,labels.map((v,i)=>[i,v]),profile.prefs[key]||0)).join('')}</div><p>Настройки касаются меню. Скорость регистрации движений на поле остаётся прежней.</p>${optionField('length','Верхняя граница активной игры',[...fixed.map(m=>[m,m+' мин']),[0,'Своё время']],fixed.includes(profile.minutes)?profile.minutes:0,"$('#customTime').hidden=+this.value!==0")}<div id="customTime" ${fixed.includes(profile.minutes)?'hidden':''}><label class="field">Минуты (1–60)<input id="minutes" type="number" min="1" max="60" value="${profile.minutes}"></label></div>${btn('Применить','applyPreferences()')}</article>`,6);
}
controls.push(['hideStreak','Огонёк серии',['Показывать','Скрыть']]);
function applyPreferences(){
 const m=+$('#length').value||+$('#minutes').value;
 if(!Number.isInteger(m)||m<1||m>60)return alert('Укажите от 1 до 60 целых минут.');
 profile.minutes=m;for(const [key] of controls)if($('#'+key))profile.prefs[key]=+$('#'+key).value;
 save();profilePage();
}
function priorityPanel(){return `<article><h2>Приоритеты для программы</h2><div class="choice-grid">${interests.map(([n],i)=>`<label><input class="priority" type="checkbox" value="${i}" ${profile.priorities.includes(i)?'checked':''}> ${n}</label>`).join('')}</div>${btn('Сохранить цели','savePriorities()')}</article>`}
function savePriorities(){profile.priorities=Array.from(document.querySelectorAll('.priority:checked'),e=>+e.value);save();program()}
function resetPlan(){if(confirm('Снять текущий план? История и замеры сохранятся.')){delete profile.routes[plannedContext()];save();program()}}
function clearRecords(){if(confirm('Удалить всю историю игр, замеров, достижений, заметки к целям и программы этого профиля? Отменить удаление нельзя.')){
  const before=profile;profile={...profile,rows:[],sessions:[],tests:[],versions:[],precision:[],routes:{},stories:{},awards:[],awardDates:{},paintings:{},milestones:{},goals:profile.goals.map(g=>({...g,notes:[]}))};
 if(!save())profile=before;resetFilters();resetProgress();shown=[];replayData=null;backHome();
}}
function quick(){const ids=[...new Set([...preferred(),53,57,56,...gameIds])].filter(allowed).slice(0,2);setup(ids,null,null,'short')}
function planStep(){const {idx,level,hand,phase,why,chapter}=queue[position],story=chapterOf(idx,chapter);run=null;practice=false;view(`<article class="panel center"><small>${phase||'Упражнение'} · ${position+1} из ${queue.length}</small><h1>${tasks[idx][0]}</h1>${story?chapterPreview(idx,chapter,hand):`<p>${tasks[idx][1]}</p>`}${why?`<p class="tiny">${why}</p>`:''}<div id="guide">${exerciseGuide(idx,level,hand,chapter)}</div>${btn('Продолжить','begin()')}${light('Посмотреть ещё раз','replayGuide()')}${light('Пробная попытка','begin(true)')}${light('Пропустить','skipStep()')}${light('Завершить','endSession(false)')}</article>`)}
function skipStep(){session.skipped=true;setStepStatus('skip');save();if(session.steps){position=nextPlanIndex(queue);if(position>=0)return planStep();return endSession(false)}if(++position<queue.length)planStep();else endSession(false)}
function guideSetup(){
 const idx=queue[0].idx;
 if(assessment)return;
 const start=$('.setup .btn');
  if(!planUsed)start.insertAdjacentHTML('beforebegin',optionField('mode','Режим занятия',[['free',`Свободный · до ${profile.minutes} мин`],['calm',`Спокойный · без спешки, до ${profile.minutes} мин`],['short',`Короткое · до ${Math.min(2,profile.minutes)} мин`]],trainingMode));
   else start.insertAdjacentHTML('beforebegin',`<p>${queue.filter(i=>gameIds.includes(i.idx)).length} игр · до ${planUsed.minutes||profile.minutes} мин активной практики. Разминка и завершение отдельно.</p><details class="record"><summary>Почему выбраны эти игры? · Замена</summary>${planOutline(queue,true)}</details>`);
  if(queue.length>1)start.insertAdjacentHTML('beforebegin',`<p>Сначала: ${tasks[idx][0]}. ${tasks[idx][1]}</p>`);
   start.insertAdjacentHTML('afterend',light('Пробная попытка','launch(true)')+light('Посмотреть ещё раз','replayGuide()'));
    if(trainingSkins[idx]&&!planUsed)start.insertAdjacentHTML('beforebegin',optionField('skin','Оформление',[[-1,'По сюжету'],...trainingSkins[idx].map((name,i)=>[i,name]),[3,'Менять по дням']],profile.prefs.skins?.[idx]??-1,`profile.prefs.skins={...profile.prefs.skins,[${idx}]:+this.value};if(+this.value<0)delete profile.prefs.skins[${idx}];save()`));
   if(idx===61&&!planUsed)start.insertAdjacentHTML('beforebegin','<div id="painting-choice"></div>');
    $('.setup h1').insertAdjacentHTML('afterend','<div id="guide"></div>');
    if(queue.length===1&&!planUsed&&queue[0].chapter!=null){
     const sel=$('#level');sel.value=queue[0].level;sel.parentNode.firstChild.textContent='Нагрузка (отдельно от сюжета)';
     $('#guide').insertAdjacentHTML('beforebegin','<div id="chapter-intro"></div>');
   $('#hand').addEventListener('change',()=>{const h=+$('#hand').value;queue[0].hand=h;queue[0].chapter=nextChapter(idx,h);sel.value=chapterState(idx,h).level??profile.rows.find(r=>r.hand===h&&r.idx===idx)?.level??0;refreshChapterSetup()});
     sel.addEventListener('change',refreshChapterSetup);refreshChapterSetup();return;
    }
   const update=()=>{const l=$('#level')?+$('#level').value:queue[0].level;$('#guide').innerHTML=exerciseGuide(idx,l,$('#hand')?+$('#hand').value:queue[0].hand);if($('#painting-choice'))$('#painting-choice').innerHTML=optionField('painting','Рисунок',paintingNames[l].map((name,i)=>[i,name]),selectedPainting(l)%5,`profile.prefs.paintChoice={...profile.prefs.paintChoice,[${l}]:+this.value};save()`)};
   update();for(const el of document.querySelectorAll('#level,#hand'))el.addEventListener('change',update);
}
function decorate(tab){
 const p=profile.prefs,s=$('section'),title=$('section h1')?.textContent;
  main.className=[p.simple?'simple':'',p.contrast?'contrast':'',p.theme&&!p.contrast?'dark-theme':'',p.plain?'plain-art':'',p.motion?'motion'+p.motion:'',p.side?'side'+p.side:'',p.text||p.simple?'large':''].join(' ');
 main.style.setProperty('--hit',Math.max(p.simple?64:48,[48,56,68][p.size||0])+'px');
  main.style.setProperty('--reading',Math.max(p.simple?20:17,readingSizes[p.text||0])+'px');
  if(p.simple&&tab>=0){const nav=$('nav');nav.classList.remove('bottom-nav');nav.outerHTML=tab===0?'':`<div class="toolbar">${light('← Сегодня','page()')}<details><summary>Ещё</summary>${nav.outerHTML}</details></div>`}
  if(tab===0&&p.simple)$('.day-card')?.classList.add('simple-home');
 if(tab===1&&$('.release-title'))$('.release-title').insertAdjacentHTML('beforeend',`<div class="toolbar">${btn('Короткое занятие','quick()')}${light('Персональное','program()')}${light('К разминке',"$('.warmup').open=true;$('.warmup').scrollIntoView()")}</div>`);
 if(title==='Бытовые цели')$('section h1').insertAdjacentHTML('afterend',priorityPanel());
    if($('.setup:not(.day-setup)'))guideSetup();
    if(tab===6&&title==='Профиль')$('.profile-intro').insertAdjacentHTML('beforeend',light('Размер текста','readingPage()'));
    if($('#guide')&&!assessment){const item=$('.day-setup')?queue[nextPlanIndex(queue)]:$('.setup')?queue[0]:queue[position];if(item&&gameIds.includes(item.idx))$('#guide').insertAdjacentHTML('beforebegin',light('▶ Как играть · посмотреть видео',`openTutorial(${item.idx},this)`))}
   if(tab===4&&$('.progress-card')&&!progressFilter.large){$('section h1').insertAdjacentHTML('afterend',`<details class="record"><summary>Мои игровые сюжеты</summary>${gameIds.map(idx=>`<p>${tasks[idx][0]} · ${chapterState(idx,progressFilter.hand).cleared.length}/10</p>`).join('')}</details>`)}
 if(tab===2&&title==='Тестирование')s.insertAdjacentHTML('beforeend',precisionCard());
 if(tab===3&&title==='Моя программа')$('section h1').insertAdjacentHTML('afterend',`<div class="toolbar">${light('Цели в быту','goalsPage()')}${light(`До ${profile.minutes} мин`,'preferences()')}</div>`);
  if($('.report')){const days=new Set(ownSessions(reportRows).filter(s=>s.kind==='plan').map(s=>dayNumber(s.time)));$('.report').insertAdjacentHTML('beforeend',reportExtras(reportRows)+[...days].map(d=>dailyTotals(profile.sessions.filter(s=>s.hand===profile.hand&&dayNumber(s.time)===d),profile.rows)).join(''))}
 if(title==='След движения'&&replayData)markers(replayData.a);
 if(tab===2&&$('.summary')&&$('article table')&&shown.length){const i=shown.findIndex(r=>title===tasks[r.idx][0]&&$('section>p')?.textContent.startsWith(when(r.time)));if(i>=0)$('article').insertAdjacentHTML('beforeend',motionSummary(shown[i])+light('Сравнить по дате',`compareTraces(${i})`))}
  if($('.game')&&$('.demo-banner'))$('.demo-banner').textContent='Вымышленный пример';
   if(tab===3&&$('.focus-card'))$('.focus-card').outerHTML=dayCard(planForDay());
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('.board')||b.textContent.includes('больно'))return;
 const now=clock(),delay=[250,500,800,0][profile.prefs.delay||0];
 const cancel=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(lastPress&&e.detail&&now-lastPress.time<delay&&Math.hypot(e.clientX-lastPress.x,e.clientY-lastPress.y)<18)return cancel();
 lastPress={time:now,x:e.clientX,y:e.clientY};
 if(session&&/^(Стоп|Завершить|Выйти из примера)/.test(b.textContent)&&!confirm('Завершить занятие сейчас?'))cancel();
},true);

let precisionRun=null;
const completedPrecision=t=>t.state==='Готово'&&t.samples.length===20&&t.samples.every(a=>a.status==='tap');
function precisionCard(){
 const first=profile.precision.filter(t=>completedPrecision(t)&&sameTestContext(t)).at(-1);
 return `<article><h2>Точность касаний</h2><p>Отдельное задание на 20 целей. ${first?'Следующий ориентир: '+date(addDays(first.time,28))+'.':'Можно выполнить перед началом программы и повторить через 28 дней.'} В план тренировок не входит.</p>${light('Открыть задание','precisionPage()')}</article>`;
}
function precisionScore(t){
 const valid=t.samples.filter(a=>a.status==='tap'),miss=valid.filter(a=>!a.ok).length,skipped=t.samples.filter(a=>a.status==='skip').length;
 return `Промахи: ${miss} из ${valid.length} (${pct(miss,valid.length)}). Попадания: ${pct(valid.length-miss,valid.length)}. Расстояние от центра: ${val(mean(valid.map(a=>a.error)),' px')}. Реакция: ${val(mean(valid.map(a=>a.rt)),' мс')}. Пропущено: ${skipped}, прервано: ${t.samples.length-valid.length-skipped}, не начато: ${20-t.samples.length}.`;
}
function precisionHistory(){
 return profile.precision.map((t,i)=>{
   const prior=completedPrecision(t)&&profile.precision.slice(i+1).reverse().find(b=>completedPrecision(b)&&b.signature===t.signature&&dayGap(t.time,b.time)>=28);
  const delta=prior?(t.samples.filter(a=>!a.ok).length-prior.samples.filter(a=>!a.ok).length)*5:null;
  return `<div class="strip"><b>${when(t.time)} · ${hands[t.hand]} · ${t.input==='touch'?'палец':t.input==='mouse'?'мышь':'—'}</b><p>${completedPrecision(t)?'Полный замер':'Неполный замер'} · ${precisionScore(t)}</p>${prior?`<p>За ${dayGap(t.time,prior.time)} дн. с ${date(prior.time)}: доля промахов ${delta>0?'+':''}${delta} п. п.</p>`:''}</div>`;
 }).join('');
}
function precisionPage(){view(`<h1>Точность касаний</h1><article><p>Коснитесь центра каждой цели один раз. Засчитывается первое касание поля. Условия фиксированы. Полные замеры сравниваются через 28 дней или позже на том же устройстве, с той же рукой, полем и способом ввода.</p>${settings(profile.hand,null)}${wellnessFields('Перед началом')}${btn('Начать 20 касаний','beginPrecision()')}<p class="tiny">Игровой замер. Для исследования нужна отдельная оценка специалистов.</p></article><article><h2>Результаты</h2>${precisionHistory()||'Здесь появится первый замер.'}</article>`,2)}
function beginPrecision(){
 const pre=wellness(),t={id:id(),time:Date.now(),pre,hand:+$('#hand').value,zone:[...profile.zone],device:deviceId,state:'Прервано',samples:[],input:''};
 profile.precision.unshift(t);precisionRun=t;
 if(pre.pain>0)return endPrecision(true);
 view(`<div class="game"><div class="row"><button onclick="pausePrecision()">Пауза</button><strong></strong><button onclick="stopPrecision()">Стоп</button></div><p>Коснитесь центра круга.</p><div class="board" aria-label="Поле контрольного задания"></div><div class="controls"><button class="danger" onclick="endPrecision(true)">Мне больно</button><button onclick="takePrecision('skip')">Пропустить</button></div></div>`);
  const board=$('.board'),largeText=main.classList.contains('large');if(largeText)main.classList.remove('large');
  board.style.height=Math.max(150,Math.min(480,innerHeight-board.getBoundingClientRect().top-100))+'px';if(largeText)main.classList.add('large');
 t.w=board.clientWidth;t.h=board.clientHeight;t.ratio=devicePixelRatio;t.radius=Math.floor(Math.min(23,t.w*t.zone[2]/1000,t.h*t.zone[3]/1000));
 board.onpointerdown=e=>{
  const input=pointerInput(e);
   if(e.button!==0||!e.isPrimary||!['touch','mouse'].includes(input)||touchOnly&&input!=='touch'||t.input&&t.input!==input)return;
  e.preventDefault();const bounds=board.getBoundingClientRect();
  takePrecision('tap',{x:e.clientX-bounds.left,y:e.clientY-bounds.top},input);
 };
 nextPrecision();
}
let currentDot=null,dotTimer=0,dotFrame=0;
function cancelDot(){clearTimeout(dotTimer);cancelAnimationFrame(dotFrame);currentDot=null}
function nextPrecision(){
 const t=precisionRun,i=t.samples.length,b=$('.board');cancelDot();b.innerHTML='';
 if(i===20)return endPrecision(false,true);
 if(!save())return endPrecision();
 $('.game strong').textContent=`${i+1} / 20`;
 const [x,y,w,h]=t.zone,n=(i*7+3)%20,col=n%4,row=Math.floor(n/4);
 const q={x:t.w*(x+w*(.5+(t.hand?3-col:col))/4)/100,y:t.h*(y+h*(.5+row)/5)/100};
 dotTimer=setTimeout(()=>{if(precisionRun!==t||!b.isConnected||t.samples.length!==i)return;
  b.innerHTML=`<div class="target" style="--size:${2*t.radius}px;left:${q.x}px;top:${q.y}px;background:#176052;color:white">•</div>`;
  dotFrame=requestAnimationFrame(()=>{if(precisionRun===t&&b.isConnected&&i===t.samples.length)currentDot={...q,start:clock()}});
 },300);
}
function takePrecision(status,p,input){
 const t=precisionRun,q=currentDot;if(!t||!q)return;
 const entry={status,x:q.x,y:q.y};
 if(status==='tap'){
  if(!samePrecisionField(t))return pausePrecision();
  const error=distance(q,p);t.input=input;
  t.signature=JSON.stringify([1,t.device,t.hand,t.zone,t.w,t.h,t.radius,t.ratio,input]);
  Object.assign(entry,{point:p,error,rt:Math.round(clock()-q.start),ok:error<=t.radius});
 }
 t.samples.push(entry);nextPrecision();
}
function pausePrecision(){if(!precisionRun||$('#precisionPause'))return;if(!$('.board'))return stopPrecision();cancelDot();$('.board').innerHTML='';$('.game').hidden=true;
 $('section').insertAdjacentHTML('beforeend',`<article id="precisionPause"><h1>Пауза</h1><p>После перерыва замер сохранится отдельно как неполный.</p>${btn('Продолжить','resumePrecision()')}${light('Мне больно','endPrecision(true)')}${light('Завершить','stopPrecision()')}</article>`);precisionRun.paused=true;save()}
function samePrecisionField(t){const b=$('.board');return b&&b.clientWidth===t.w&&b.clientHeight===t.h&&devicePixelRatio===t.ratio}
function resumePrecision(){if($('.game').hidden){$('#precisionPause').remove();$('.game').hidden=false;if(!samePrecisionField(precisionRun))return endPrecision();nextPrecision()}}
function stopPrecision(){if(confirm('Завершить контрольное задание?'))endPrecision()}
function endPrecision(pain=false,complete=false){
 const t=precisionRun;if(!t)return;cancelDot();precisionRun=null;
 if(!complete&&t.samples.length<20)t.samples.push({status:'interrupted'});
 t.state=complete&&!t.paused?'Готово':'Прервано';t.painStop=pain;
 if(pain)profile.sessions.unshift({id:t.id,time:t.time,hand:t.hand,pre:t.pre,kind:'test',painStop:true,state:'Прервано'});
 save();view(`<article class="panel"><h1>${pain?'Остановка из-за боли':'Итоги касаний'}</h1><p>${precisionScore(t)}</p>${wellnessFields('После задания')}${btn('Сохранить и выйти','closePrecision()')}</article>`);
}
function closePrecision(){const t=profile.precision[0];t.post=wellness();if(t.post.pain>0){t.state='Прервано';if(!t.painStop)profile.sessions.unshift({id:t.id,time:t.time,hand:t.hand,pre:t.pre,post:t.post,kind:'test',state:'Прервано'})}save();precisionPage()}
window.addEventListener('resize',()=>{if(precisionRun&&!samePrecisionField(precisionRun))pausePrecision()});

const spread=xs=>{const avg=mean(xs);return xs.length>1?Math.sqrt(mean(xs.map(x=>(x-avg)**2))):null};
// Resample by elapsed time, so a higher pointer event rate does not give extra weight.
function motionMetrics(t,a,normal){
 const end=[t.ms,...normal(a.last)];if(t.path.at(-1)[0]!==t.ms)t.path.push(end);else t.path[t.path.length-1]=end;
 if(t.path.length<3||t.px<6)return;
 const xy=([x,y])=>({x:x*t.width/1000,y:y*t.height/1000}),points=t.path.map(([ms,x,y])=>({ms,...xy([x,y])}));
 const template=t.route.map(xy);
 if(template.length>1){
  let goal=0,max=-1;
  for(let i=1;i<template.length;i++)goal+=distance(template[i-1],template[i]);
  for(const p of points){const d=pathGap(p,template);if(d>max){max=d;t.farthest=[p.x,p.y]}}
  if(t.ok&&goal>0)t.efficiency=Math.round(100*Math.min(1,goal/t.px));
 }
 const speeds=[],stops=[];let turns=0,prev=points[0],heading,stationary=0,still=0,j=1;
 const step=Math.max(50,Math.ceil(t.ms/200));
 for(let ms=step;ms<=t.ms;ms+=step){
  while(j<points.length-1&&points[j].ms<ms)j++;
  const b=points[j],c=points[j-1],p=mixPt(c,b,(ms-c.ms)/Math.max(1,b.ms-c.ms));
  const d=distance(p,prev);speeds.push(d*1000/step);
  if(d<.003*Math.min(t.width,t.height)){
   still+=step;if(still>=350&&still-step<350)stops.push([p.x,p.y]);
  }else{
   if(still>=350)stationary+=still;still=0;
   const angle=Math.atan2(p.y-prev.y,p.x-prev.x);
   if(heading!=null&&Math.cos(angle-heading)<.25)turns++;heading=angle;
  }prev=p;
 }
 if(speeds.length>=4&&mean(speeds)>0)Object.assign(t,{turns,variation:Math.round(100*spread(speeds)/mean(speeds)),stops:stops.length,stopPoints:stops,still:stationary+(still>=350?still:0)});
}
const rowKey=r=>JSON.stringify([r.idx,r.hand,r.level,r.device,r.engine,r.zone,r.goal,!!r.calm,inputsOf(r),r.attempts[0]?.width,r.attempts[0]?.height,r.idx===61?r.painting??'legacy':null,r.chapter??null,r.offset||0]);
const trialRate=a=>a.length?100*a.filter(t=>t.ok).length/a.length:null;
function needsBreak(r){
 const a=r.attempts,n=a.length;if(n<6||r.breakOffered||new Set(a.map(t=>`${t.width}:${t.height}:${t.input}`)).size!==1)return false;
 if(trialRate(a.slice(0,3))>=66&&a.slice(-3).every(t=>!t.ok)){r.breakOffered=true;return true}return false;
}
function motionSummary(r){
 const a=r.attempts,n=Math.floor(a.length/2),v=k=>values([r],k);
 const part=list=>`точность ${val(trialRate(list),'%')}, ошибок ${list.filter(t=>!t.ok).length}, скорость ${val(mean(list.map(t=>t.speed).filter(Number.isFinite)),' px/с')}, остановки ${val(mean(list.map(t=>t.still).filter(Number.isFinite)),' мс')}`;
 return `<div class="strip"><b>${tasks[r.idx][0]}</b><p>${[['Начало действия','latency',' мс'],['Разброс скорости внутри жеста','variation','%'],['Путь относительно образца','efficiency','%'],['Резкие повороты','turns',''],['Покрытие','coverage','%'],['Средняя скорость','speed',' px/с']].map(([name,k,u])=>v(k).length?`${name}: ${val(mean(v(k)),u)}`:'').filter(Boolean).join(' · ')}</p>${a.some(t=>t.lost!=null)?`<p>Прерывания контакта и ранние отрывы: ${a.filter(t=>t.lost).length}. Разброс длительности: ${val(spread(v('ms')),' мс')}.</p>`:''}${n?`<p>Начало: ${part(a.slice(0,n))}.<br>Конец: ${part(a.slice(-n))}.</p>`:''}</div>`;
}
// Describe recorded attempts, not a clinical norm. A skip or a break isn't a failed attempt.
function attemptFeedback(done,miss){
 if(!done&&!miss)return 'Пока нет попыток для оценки.';
 if(!miss)return done===1?'Получилось с первой попытки.':'Все попытки удались.';
 if(!done)return 'Пока ни одна попытка не удалась.';
 if(done>miss)return 'Хорошо получилось: большинство попыток удались.';
 return done===1?'Получилось, хотя не сразу.':'Часть попыток удалась, часть потребовала повтора.';
}
function sessionSummary(rows){
 const plannedGames=session.kind==='plan'&&Array.isArray(session.lineup);
 const counted=plannedGames?rows.filter(r=>gameIds.includes(r.idx)):rows;
 const finished=counted.filter(r=>!r.early&&r.done>0).length;
 const expected=plannedGames?session.lineup.length:session.planned;
 const feedback=sum(counted,total)===0&&rows.some(r=>r.phase==='Разминка'&&!r.early&&r.done>0)
  ?'Разминка выполнена. В играх пока нет записанных попыток.'
  :attemptFeedback(sum(counted,r=>r.done),sum(counted,r=>r.miss));
 return `<div class="results"><p>${feedback}</p></div><p>${plannedGames?'Игры завершены':'Завершено заданий'}: ${finished}${expected!=null?' из '+expected:''}.</p>`;
}
for(const [name,key,u] of [['Неравномерность скорости','variation','%'],['Резкие повороты','turns',''],['Остановки','stops',''],['Эффективность пути','efficiency','%'],['От появления до касания','latency',' мс']])plots.push([name,u,rs=>mean(values(rs,key))]);
function weekPage(){
 const periods=[0,7].map(k=>profile.rows.filter(r=>{let d=dayGap(Date.now(),r.time);return d>=k&&d<k+7}));
 const groups=new Map();for(const [i,list] of periods.entries())for(const r of list){let key=rowKey(r);if(!groups.has(key))groups.set(key,[[],[]]);groups.get(key)[i].push(r)}
 const ranked=[...groups.values()].filter(([a])=>a.length&&rate(a)!=null).sort(([a],[b])=>rate(b)-rate(a));
 const label=r=>`${tasks[r.idx][0]} · ${hands[r.hand]} · ${levels[r.level]} · ${inputsOf(r)==='mouse'?'мышь':'касание'}`;
 view(`<h1>Обзор недели</h1>${periods.map((rows,i)=>`<article><h2>${i?'Предыдущие':'Последние'} 7 дней</h2><p>Занятий: ${ownSessions(rows).length} · игр завершено: ${rows.filter(r=>!r.early).length} · ${dur(sum(rows,r=>r.sec||0))}</p>${wellnessSummary(rows)}</article>`).join('')}<article><h2>По сопоставимым играм</h2>${ranked.length?`<p>Самая высокая точность: ${label(ranked[0][0][0])}.</p>${ranked.length>1&&rate(ranked.at(-1)[0])<rate(ranked[0][0])?`<p>Больше доля ошибок: ${label(ranked.at(-1)[0][0])}.</p>`:''}`:'Пока нет попыток.'}${ranked.map(([a,b])=>`<div class="strip"><b>${label(a[0])}</b>${[b,a].map((rs,i)=>`<p>${i?'Сейчас':'Ранее'}: ${val(rate(rs),'%')} · ${val(mean(values(rs,'speed')),' px/с')} · разброс скорости ${val(mean(values(rs,'variation')),'%')}</p>`).join('')}</div>`).join('')}<p class="tiny">Меньший разброс скорости означает более ровный темп. Повороты могут быть частью задания. Прочерк означает, что данных для расчёта нет.</p></article>`,4);
}
const heatColors=['#e3e6e5','#9bdeaf','#f8e382','#ffb978','#f59a93'];
function heatCells(rows){
 const [x,y,w,h]=rows[0].zone,cells=Array.from({length:16},()=>[]);
 for(const t of attempts(rows))if(t.aim){const [a,b]=t.aim;cells[cap(Math.floor((b/10-y)*4/h),0,3)*4+cap(Math.floor((a/10-x)*4/w),0,3)].push(t)}
 return cells.map(list=>{const score=trialRate(list);return {n:list.length,ok:list.filter(t=>t.ok).length,score,color:list.length<3?0:score>=90?1:score>=75?2:score>=50?3:4,dev:mean(list.map(t=>t.error).filter(Number.isFinite)),time:mean(list.map(t=>t.ms).filter(Number.isFinite)),reaction:mean(list.map(t=>t.rt).filter(Number.isFinite))}});
}
let activeMap=[];
function heatGrid(cells,interactive){return `<div class="heat">${cells.map(({n,score,color},i)=>`<${interactive?'button':'span'} style="background:${heatColors[color]}" ${interactive?`onclick="cellDetail(${i})"`:''}>${color?val(Math.round(score),'%'):'·'}<small>${n} шт.</small></${interactive?'button':'span'}>`).join('')}</div><p class="tiny">По положению цели в удобной зоне. Доля успешных заданий: зелёный ≥90%, жёлтый ≥75%, оранжевый ≥50%, красный &lt;50%. Точка — меньше трёх наблюдений.</p>`}
function cellDetail(i){const c=activeMap[i];awardMilestone('heat');$('#cell').textContent=`Ряд ${1+Math.floor(i/4)}, столбец ${1+i%4}. Успехи: ${c.ok} из ${c.n} (${val(c.score,'%')}). Ошибок: ${c.n-c.ok}. Отклонение: ${val(c.dev,' px')}. Жест: ${val(c.time,' мс')}. Реакция: ${val(c.reaction,' мс')}.`}
const mappable=rows=>rows.filter(r=>r.attempts.some(t=>t.aim)&&r.attempts.every(t=>t.width===r.attempts[0].width&&t.height===r.attempts[0].height));
function mapLabel(r){const a=r.attempts[0];return `${tasks[r.idx][0]}${storyOf(r)?' — '+storyOf(r)[0]:''}${r.painting!=null?' — '+paintingNames[Math.floor(r.painting/5)][r.painting%5]:''} · ${hands[r.hand]} · ${levels[r.level]} · ${inputsOf(r)==='mouse'?'мышь':inputsOf(r)==='touch'?'палец':'другой ввод'} · ${a.width}×${a.height} · ${r.zone.join('/')} · ${r.goal} повт. ${r.calm?'спокойно':''}`}
function accuracyMap(period=28,hand=profile.hand,idx=-1,choice=0){
  const base=profile.rows.filter(r=>r.hand===hand&&(idx<0||r.idx===idx));
  const rows=mappable(base.filter(r=>period===-1?r.sid===base[0]?.sid:!period||dayGap(Date.now(),r.time)>=0&&dayGap(Date.now(),r.time)<period));
 const variants=[...new Map(rows.map(r=>[rowKey(r),r])).values()],selected=variants[choice];
 activeMap=selected?heatCells(rows.filter(r=>rowKey(r)===rowKey(selected))):[];
 const change="accuracyMap(+$('#range').value,+$('#mapHand').value,+$('#mapIdx').value";
 view(`<h1>Карта точности</h1><article>${optionField('range','Период',[[-1,'Последнее занятие'],[7,'7 дней'],[14,'14 дней'],[28,'28 дней'],[0,'Весь период']],period,change+')')}${optionField('mapHand','Рука',hands.map((s,i)=>[i,s]),hand,change+')')}${optionField('mapIdx','Упражнение',[[-1,'Все варианты'],...tasks.map((t,i)=>[i,t[0]]).filter(([i])=>i!==51&&i!==52)],idx,change+')')}${selected?optionField('conditions','Условия',variants.map((r,i)=>[i,mapLabel(r)]),choice,change+',+this.value)')+heatGrid(activeMap,true)+'<p id="cell" aria-live="polite">Нажмите на ячейку для подробностей.</p>':'<p>Пока нет попыток с известной целью в этих условиях. Попробуйте «Набери номер».</p>'}</article>`,4);
}
function compareTraces(i,index=0){
 const row=shown[i];if(!row)return progressTraces();
 const list=[row,...profile.rows.filter(r=>r!==row&&r.time<=row.time&&compatible(r,row))],r=list[index]||row;
 const signature=t=>JSON.stringify([t.input,t.width,t.height,t.route,t.aim,t.tolerance]);
 const first=new Map();
 r.attempts.forEach((t,k)=>{if(t.path?.length>1&&!first.has(signature(t)))first.set(signature(t),k)});
 let pair,caption;
 for(let j=row.attempts.length-1;j>=0;j--){
  const x=row.attempts[j],k=first.get(signature(x));
  if(k==null||x.path?.length<2||!x.path||r===row&&j<=k)continue;
  pair=[x,r.attempts[k]];caption=`Пунктир — первая подходящая попытка № ${k+1}, сплошная линия — последняя № ${j+1}. Образец и условия совпадают.`;break;
 }
 if(pair)awardMilestone('trace');
 view(`<h1>Сравнение движений</h1>${optionField('traceDate','Сравнить с',list.map((x,k)=>[k,k?when(x.time):'Первой попыткой в этой игре']),index,`compareTraces(${i},+this.value)`)}<p>Текущая запись: ${when(row.time)}.</p>${pair?drawTrace(...pair)+`<p>${caption}</p><p>Продолжительность: ${val(pair[1].ms,' мс')} → ${val(pair[0].ms,' мс')}. Резкие повороты: ${val(pair[1].turns)} → ${val(pair[0].turns)}. Потеря контакта: ${pair[1].lost?'да':pair[1].lost===false?'нет':'—'} → ${pair[0].lost?'да':pair[0].lost===false?'нет':'—'}.</p>`:'<p>Нет двух движений по одинаковому образцу.</p>'}<div class="toolbar">${light('Попытки',`attemptPage(${i})`)}${light('Другие записи','progressTraces()')}</div>`,4);
  if(pair){
   markers(pair[0]);
   $('.figure').insertAdjacentHTML('beforebegin',`<div class="toolbar"><button id="pairPlay" class="light">Воспроизвести оба следа</button><button id="pairSlow" class="light">Медленно × 0,25</button>${light('Пауза','cancelAnimationFrame(raf)')}${light('Масштаб',"$('.figure').classList.toggle('trace-expanded')")}</div><label class="field">Позиция воспроизведения<input id="pairPosition" type="range" min="0" max="${Math.max(1,...pair.map(a=>a.ms))}" value="${Math.max(...pair.map(a=>a.ms))}"></label>`);
   $('#pairPlay').onclick=()=>playPair(...pair);$('#pairSlow').onclick=()=>playPair(...pair,.25);
   $('#pairPosition').oninput=e=>{cancelAnimationFrame(raf);renderPair(...pair,+e.target.value)};
 }
}
function markers(a){const svg=$('.figure svg');if(!svg)return;svg.insertAdjacentHTML('beforeend',(a.stopPoints||[]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" stroke="#164777" stroke-width="3" fill="white"/>`).join('')+(a.farthest?`<rect x="${a.farthest[0]-5}" y="${a.farthest[1]-5}" width="10" height="10" fill="#9d3e1c"/>`:''));$('.figure').insertAdjacentHTML('afterend','<p>Круги — остановки от 0,35 с. Квадрат — наибольшее удаление от образца.</p>')}
let reportRows=[],reportVisuals={};
function reportExtras(rows){
 const eligible=mappable(rows),base=eligible[0],set=base?eligible.filter(r=>compatible(r,base)):[],cells=base?heatCells(set):[],trace=attempts(rows).find(t=>t.path?.length>2&&t.route?.length>1);
 const series=set.slice(0,20).reverse().filter(r=>total(r)).map(r=>Math.round(rate([r])));
 const plans=profile.versions.filter(p=>ownSessions(rows).some(s=>s.program===p.id));
 reportVisuals={colors:cells.map(c=>heatColors[c.color]),counts:cells.map(c=>`${c.ok}/${c.n}`),series,route:trace?.route||[],path:trace?.path.map(x=>x.slice(1))||[],label:base?mapLabel(base):'',trace:trace?tasks[rows.find(r=>r.attempts.includes(trace)).idx][0]:''};
 return `<article><h2>Занятия и цели</h2><p>Завершено занятий: ${ownSessions(rows).filter(s=>s.state==='Завершено').length}. Цели: ${[...profile.priorities.map(i=>interests[i][0]),...profile.goals.map(g=>html(g.name))].join(', ')||'не выбраны'}.</p>${plans.map(p=>`<p>${date(p.time)}: ${p.items.map(i=>tasks[i.idx][0]+' · '+levels[i.level]).join(', ')}</p>`).join('')}<h2>Точность касаний · все замеры</h2>${precisionHistory()||'<p>Нет замеров.</p>'}</article>${base?`<article><h2>Карта и динамика точности</h2><p>${mapLabel(base)}</p>${heatGrid(cells,false)}<p>Последние игры, от ранней к поздней: ${series.join(' → ')} %</p><svg viewBox="0 0 320 100">${series.map((v,i)=>`<rect x="${i*320/series.length}" y="${100-v}" width="${260/series.length}" height="${v}" fill="#257664"/>`).join('')}</svg></article>`:''}${trace?`<article><h2>Пример движения · ${reportVisuals.trace}</h2>${drawTrace(trace)}</article>`:''}`;
}
function seedPractice(){
 for(let day=0;day<15;day++){
   const time=addDays(Date.now(),-day),sid=id(),input=touchOnly?'touch':'mouse';
  const a=Array.from({length:8},(_,i)=>{const ok=(day+i)%Math.max(3,10-Math.floor(day/2))!==0,x=200+i%4*200,y=i<4?340:660;
   return {input,ok,width:360,height:400,reason:ok?'Успех':'Промах',aim:[x,y],start:[x,820],path:[[0,x,820],[340,x+day*3,730],[700,x+(ok?12:94),y]],route:[[x,820],[x,y]],ms:700,px:124,speed:177,variation:22+day,error:ok?4:34,stops:0,exits:0}});
  const done=a.filter(x=>x.ok).length;
   profile.rows.push({id:id(),sid,time,finishedAt:time,finishDay:dayNumber(time),startDay:dayNumber(time),idx:57,level:0,hand:0,zone:[...profile.zone],device:deviceKey(),engine:version,attempts:a,done,miss:8-done,goal:4,sec:25,pauses:0,early:false});
  profile.sessions.push({id:sid,time,kind:'free',hand:0,pre:{pain:0,fatigue:1},post:{pain:0,fatigue:2},state:'Завершено'});
 }
}

const progressMetrics=[
 ['accuracy','Точность','%','Доля успешных попыток.',a=>a.map(t=>t.ok?100:0),100,1],
 ['speed','Скорость движения',' px/с','Среднее расстояние за секунду. Более быстрое движение не обязательно лучше.',a=>a.map(t=>t.speed)],
 ['reaction','Реакция на сигнал',' мс','Время от сигнала до первого касания.',a=>a.map(t=>t.rt),0,-1],
 ['smooth','Ровность движения','%','Разброс скорости: меньшее число означает более ровный темп.',a=>a.map(t=>t.variation),0,-1],
 ['hold','Устойчивость удержания',' px','Среднее смещение пальца внутри цели.',a=>a.map(t=>t.meanDev),0,-1],
 ['deviation','Отклонение от образца',' px','Среднее расстояние от заданной траектории.',a=>a.map(t=>t.meanDev),0,-1],
 ['stops','Количество остановок','','Среднее число остановок на попытку.',a=>a.map(t=>t.stops)],
 ['still','Время остановок',' мс','Средняя длительность остановок на попытку.',a=>a.map(t=>t.still)],
 ['contact','Потери контакта','%','Доля попыток с прерыванием контакта.',a=>a.map(t=>typeof t.lost==='boolean'?Number(t.lost)*100:null),100],
 ['activity','Занятия','','Количество начатых занятий с записью в истории.',(_,s)=>s.map(()=>1)],
  ['duration','Время практики',' мин','Сумма времени игры без пауз.',(_,s,r)=>r.map(x=>(x.sec||0)/60)],
  ['games','Завершённые игры','','Количество полностью пройденных игр, без разминки и проб.',(_,s,r)=>r.filter(x=>gameIds.includes(x.idx)&&!x.early).map(()=>1)],
 ['pain','Боль после занятия',' /10','Ваша отметка, если её сохранили после занятия.',(_,s)=>s.map(x=>x.post?.pain>=0?x.post.pain:null),10],
 ['fatigue','Усталость после занятия',' /10','Ваша отметка, если её сохранили после занятия.',(_,s)=>s.map(x=>x.post?.fatigue>=0?x.post.fatigue:null),10]
];
let progressFilter,progressPoints=[],progressRows=[],calendarMonth=0;
const resetProgress=()=>{progressFilter={days:28,hand:profile.hand,exercise:-1,level:-1,conditions:0,metric:'accuracy',compare:false,large:false,from:'',to:''};progressPoints=[];progressRows=[];calendarMonth=0};
const dateField=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dateStart=value=>value?Date.parse(value+'T00:00:00'):null;
function progressData(p,now=Date.now()){
 const metric=progressMetrics.find(m=>m[0]===p.metric)||progressMetrics[0],name=metric[0],motion=progressMetrics.indexOf(metric)<9;
 const [,,, ,getValues]=metric;
 const from=p.days===-1?dateStart(p.from):p.days?addDays(now,1-p.days):null,to=p.days===-1?dateStart(p.to)??now:now;
 const days=from==null?0:dayGap(to,from)+1;
 const within=(time,offset=0)=>time<=now&&dayGap(to,time)>=offset&&(from==null||dayGap(time,from)>=-offset);
 const matching=profile.rows.filter(r=>r.hand===p.hand&&(p.exercise<0||r.idx===p.exercise)&&(p.level<0||r.level===p.level));
 const hasValue=r=>{
  if(r.test||r.early||r.pauses||!r.attempts?.length||inputsOf(r).includes('/')||!inputsOf(r)||!r.attempts.every(a=>a.width===r.attempts[0].width&&a.height===r.attempts[0].height))return false;
  if(name==='hold'&&tasks[r.idx][2]!=='hold'||name==='deviation'&&tasks[r.idx][2]==='hold')return false;
  return getValues(r.attempts,[],[r]).some(Number.isFinite);
 };
 const candidates=motion?matching.filter(r=>hasValue(r)&&within(r.time)):[];
 const options=[...new Map(candidates.slice().reverse().map(r=>[rowKey(r),r])).values()].sort((a,b)=>b.time-a.time);
 const selected=options[p.conditions]||options[0];
 const relevant=motion?(selected?matching.filter(r=>compatible(r,selected)&&hasValue(r)):[]):matching;
 function series(offset){
  const rows=relevant.filter(r=>within(r.time,offset));
  const ids=new Set(rows.map(r=>r.sid)),sessions=profile.sessions.filter(s=>s.kind!=='test'&&(s.hand===p.hand||s.hand==null)&&within(s.time,offset)&&(p.exercise<0&&p.level<0||ids.has(s.id)));
  const buckets=new Map(),bin=time=>{const key=dayNumber(time);if(!buckets.has(key))buckets.set(key,{time,rows:[],sessions:[]});return buckets.get(key)};
  for(const row of rows)bin(row.time).rows.push(row);
  if(!motion)for(const session of sessions)bin(session.time).sessions.push(session);
  for(const bin of buckets.values()){
   const values=getValues(attempts(bin.rows),bin.sessions,bin.rows).filter(Number.isFinite);
    bin.n=values.length;bin.value=values.length?(['activity','duration','games'].includes(name)?sum(values,x=>x):mean(values)):null;
  }
  return {rows,sessions,points:[...buckets.values()].filter(x=>x.n).sort((a,b)=>a.time-b.time)};
 }
 const current=series(0),previous=p.compare&&days>0?series(days):null;
 return {metric,options,selected,current,previous,days,valid:from==null||days>0};
}
function progressGraph(points,metric,previous=[],shift=0,interactive=false){
 if(!points.length&&!previous.length)return '';
 const [,,, , ,limit]=metric,all=[...points,...previous];
 const scaleMax=limit||Math.max(1,Math.ceil(Math.max(...all.map(p=>p.value))/4)*4);
 const dates=[...points.map(p=>dayNumber(p.time)),...previous.map(p=>dayNumber(p.time)+shift)];
 const lo=Math.min(...dates),hi=Math.max(...dates);
 const x=(time,offset)=>57+(lo===hi?.5:(dayNumber(time)+offset-lo)/(hi-lo))*273;
 const y=value=>149-127*value/scaleMax;
 const group=(list,offset,cls)=>`<g class="${cls}">${list.length>1?`<polyline points="${list.map(p=>`${x(p.time,offset)},${y(p.value)}`).join(' ')}"/>`:''}${list.map((p,i)=>`<circle cx="${x(p.time,offset)}" cy="${y(p.value)}" r="3.9" ${interactive?`onclick="progressPoint(${offset?points.length+i:i})"`:''}><title>${date(p.time)}: ${val(p.value,metric[2])}</title></circle>`).join('')}</g>`;
 const labels=[lo,Math.round((lo+hi)/2),hi].filter((v,i,a)=>a.indexOf(v)===i);
 return `<svg class="progress-graph" viewBox="0 0 348 177" role="img" aria-label="${metric[1]} по датам">${[0,1,2,3,4].map(i=>{const v=scaleMax*i/4;return `<path class="graph-rule" d="M51 ${y(v)}H338"/><text x="45" y="${y(v)+4}" text-anchor="end">${val(v,metric[2])}</text>`}).join('')}${group(previous,shift,'past-line')}${group(points,0,'current-line')}${labels.map(d=>`<text x="${lo===hi?193.5:57+273*(d-lo)/(hi-lo)}" y="169" text-anchor="middle">${new Date(d*86400000).toLocaleDateString('ru-RU',{timeZone:'UTC',day:'numeric',month:'short'})}</text>`).join('')}</svg>${interactive?`<div class="toolbar graph-dates" aria-label="Измерения по датам">${all.slice(-10).map((p,i)=>light(`${date(p.time).slice(0,5)} · ${val(p.value,metric[2])}`,`progressPoint(${Math.max(0,all.length-10)+i})`)).join('')}</div>${all.length>10?optionField('graphDate','Любое измерение',all.map((p,i)=>[i,`${date(p.time)} · ${val(p.value,metric[2])}`]),-1,'progressPoint(+this.value)'):''}<p id="progress-point" aria-live="polite"></p>`:''}`;
}
function progressPoint(i){
 const p=progressPoints[i],metric=progressMetrics.find(m=>m[0]===progressFilter.metric);if(!p)return;
 $('#progress-point').innerHTML=`${date(p.time)} · ${metric[1]}: <b>${val(p.value,metric[2])}</b> · наблюдений: ${p.n}. ${light('Открыть день',`activityDay(${dayNumber(p.time)})`)}`;
}
function progressFinding(points,metric){
 if(points.length<2)return 'Для сравнения нужны измерения в разные дни.';
 const a=points[0],b=points.at(-1),delta=Math.round((b.value-a.value)*10)/10,percent=metric[2]==='%';
 const message=!delta?'На этих двух датах значения совпали.':metric[6]&&a.n>=3&&b.n>=3?(delta*metric[6]>0?'Последнее значение лучше первого в этой игровой задаче.':'Последнее значение хуже первого в этой игровой задаче.'):'Сравнение первого и последнего измеренных дней.';
 return `<div class="progress-result"><div><small>Было · ${date(a.time)}</small><strong>${val(a.value,metric[2])}</strong></div><div><small>Стало · ${date(b.time)}</small><strong>${val(b.value,metric[2])}</strong></div></div><p>${delta?`Изменение: <b>${delta>0?'+':''}${val(delta,percent?' п.п.':metric[2])}</b>. `:''}${message}</p>`;
}
function setProgress(key,value){
  progressFilter[key]=value;if(key!=='conditions')progressFilter.conditions=0;analysisPage();
}
function analysisPage(){
 awardMilestone('progress');
 const p=progressFilter,{metric,options,selected,current,previous,days,valid}=progressData(p),{points}=current;
 progressPoints=[...points,...previous?.points||[]];progressRows=current.rows;
 const filters=`<div class="choice-grid">${optionField('progressMetric','Показатель',progressMetrics.map(m=>[m[0],m[1]]),p.metric,"setProgress('metric',this.value)")}${optionField('progressRange','Период',[[7,'7 дней'],[14,'14 дней'],[28,'28 дней'],[0,'Всё время'],[-1,'Даты на выбор']],p.days,"setProgress('days',+this.value)")}</div>${p.days===-1?`<div class="formrow"><label class="field">С даты<input type="date" value="${html(p.from)}" onchange="setProgress('from',this.value)"></label><label class="field">По дату<input type="date" value="${html(p.to)}" onchange="setProgress('to',this.value)"></label></div>`:''}`;
 const details=`<details class="record progress-filters" ${p.exercise>=0||p.level>=0||options.length>1?'open':''}><summary>Рука, упражнение и условия</summary><div class="choice-grid">${optionField('progressHand','Рука',hands.map((x,i)=>[i,x]),p.hand,"setProgress('hand',+this.value)")}${optionField('progressExercise','Упражнение',[[-1,'Любое'],...tasks.map((t,i)=>[i,t[0]]).filter(([i])=>i!==51&&i!==52)],p.exercise,"setProgress('exercise',+this.value)")}${optionField('progressLevel','Сложность',[[-1,'Любая'],...levels.map((x,i)=>[i,x])],p.level,"setProgress('level',+this.value)")}${options.length?optionField('progressConditions','Сопоставимая серия',options.map((r,i)=>[i,html(mapLabel(r))]),Math.max(0,options.indexOf(selected)),"setProgress('conditions',+this.value)"):''}</div>${selected?`<p class="tiny">${html(mapLabel(selected))}</p>`:''}</details>`;
 const sessions=profile.sessions.filter(s=>s.kind!=='test'&&(s.hand===p.hand||s.hand==null)&&s.time<=Date.now()&&(!p.days||p.days>0&&dayGap(Date.now(),s.time)<p.days||p.days<0&&(!p.from||dateField(s.time)>=p.from)&&(!p.to||dateField(s.time)<=p.to)));
 const practiced=sum(profile.rows.filter(r=>sessions.some(s=>s.id===r.sid)),r=>r.sec||0);
 view(`<h1>Мой прогресс</h1><article class="progress-card ${p.large?'large-graph':''}">${p.large?light('Свернуть график',"setProgress('large',false)"):filters}<h2>${metric[1]}</h2><p>${metric[3]}</p>${selected?`<p class="series-label">${tasks[selected.idx][0]} · ${hands[selected.hand]} рука · ${levels[selected.level]}</p>`:''}${valid&&progressPoints.length?progressGraph(points,metric,previous?.points,days,true)+progressFinding(points,metric):`<p class="notice">${valid?'Пока нет измерений для этого показателя и фильтра. Выберите другой показатель или выполните упражнение.':'Начало периода должно быть не позже конца.'}</p>`}${p.large?'':details}<div class="toolbar">${days>0?light(p.compare?'Убрать прошлый период':'Сравнить с предыдущим периодом',`setProgress('compare',${!p.compare})`):''}${!p.large&&progressPoints.length?light('Развернуть график',"setProgress('large',true)"):''}</div>${previous?`<p class="tiny">Пунктир — предыдущий период (${previous.points.length} дат); даты сдвинуты для сравнения.</p>`:''}</article>${p.large?'':`<div class="progress-result activity-cards"><div><small>Занятий завершено</small><strong>${sessions.filter(s=>s.state==='Завершено').length}</strong></div><div><small>Активная практика</small><strong>${dur(practiced)}</strong></div></div><article><h2>Подробности и отчёты</h2><div class="toolbar">${light('Календарь активности','activityCalendar()')}${light('Обзор недели','weekPage()')}${light('Сравнить движения','progressTraces()')}${light('Карта точности','accuracyMap()')}${light('История игр и CSV','stats()')}${light('Отчёт PDF','report(progressRows)')}${light('Точность касаний · исследование','precisionPage()')}</div></article><details class="record"><summary>Контрольные замеры</summary>${testTable(testSeries())}${light('К тестированию','testPage()')}</details>`}`,4);
 $('section h1').textContent='Подробный анализ';$('section h1').insertAdjacentHTML('beforebegin',light('← Моя неделя','progressPage()'));
}
function progressPreview(){
 const data=progressData({...progressFilter,hand:profile.hand,days:28,metric:'accuracy',exercise:-1,level:-1,conditions:0,compare:false});
 return `<article class="progress-preview"><h2>Ваш прогресс</h2>${data.current.points.length?`<p>${tasks[data.selected.idx][0]} · точность за 28 дней</p>${progressGraph(data.current.points.slice(-12),data.metric)}`:'<p>Первые результаты появятся здесь после занятия.</p>'}${light('Открыть прогресс','progressPage()')}</article>`;
}
function activityCalendar(shift=0){
 awardMilestone('calendar');
 calendarMonth+=shift;const now=new Date(),month=new Date(now.getFullYear(),now.getMonth()+calendarMonth,1),last=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 const completed=new Map(),tests=new Set(profile.tests.map(t=>dayNumber(t.time)));
 for(const s of profile.sessions)if(s.kind!=='test'){
  const d=dayNumber(s.time),status=s.state==='Завершено'?2:1;completed.set(d,Math.max(completed.get(d)||0,status));
 }
 view(`<h1>Календарь активности</h1><div class="toolbar">${light('← Предыдущий месяц','activityCalendar(-1)')}${light('Следующий месяц →','activityCalendar(1)')}</div><article><h2>${month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</h2><div class="activity-grid">${[1,2,3,4,5,6,0].map(d=>`<b>${weekdays[d]}</b>`).join('')}${'<span></span>'.repeat((month.getDay()+6)%7)}${Array.from({length:last},(_,i)=>{const date=addDays(+month,i),d=dayNumber(date),status=completed.get(d),test=tests.has(d),label=status===2?'Готово':status===1?'Часть':test?'Замер':d>dayNumber(+now)?'Будет':'Нет';return `<button class="activity-${test?'test':status||0}" onclick="activityDay(${d})" aria-label="${i+1}: ${label}${test&&status?', есть замер':''}"><b>${i+1}</b><small>${label}${status&&test?' · З':''}</small></button>`}).join('')}</div><p class="tiny">Готово — занятие завершено; часть — выполнена часть; З — контрольный замер.</p></article>${light('К прогрессу','progressPage()')}`,4);
}
function activityDay(d){
  const rows=profile.rows.filter(r=>rowDay(r)===d),ids=new Set(rows.map(r=>r.sid)),sessions=profile.sessions.filter(s=>(s.dateId??dayNumber(s.time))===d||ids.has(s.id)),earned=Object.entries(profile.awardDates).filter(([,time])=>dayNumber(time)===d);
  const dayResult=rows.length?`<p>${attemptFeedback(sum(rows,r=>r.done),sum(rows,r=>r.miss))} Время занятий: ${dur(sum(rows,r=>r.sec||0))}.</p>`:'';
  view(`<h1>${date(addDays(Date.now(),d-dayNumber(Date.now())))}</h1>${sessions.length||rows.length?`<article><h2>Занятия</h2>${sessions.map(s=>`<p>${s.kind==='test'?'Контрольный тест':s.kind==='plan'?'По программе':'Свободное занятие'} · ${outcome(s)}${s.painStop?' · остановка при боли':''}. До: боль ${val(s.pre?.pain>=0?s.pre.pain:null)}, усталость ${val(s.pre?.fatigue>=0?s.pre.fatigue:null)}. После: боль ${val(s.post?.pain>=0?s.post.pain:null)}, усталость ${val(s.post?.fatigue>=0?s.post.fatigue:null)}.</p>`).join('')}${dayResult}</article>`:'<p>За эту дату занятий не записано.</p>'}${earned.length?`<article><h2>Достижения</h2>${earned.map(([id])=>`<p>${awardTitle(isNaN(+id)?id:+id)}</p>`).join('')}</article>`:''}<div class="toolbar">${light('К календарю','activityCalendar()')}${light('К прогрессу','progressPage()')}</div>`,4);
   const freeIds=new Set(sessions.filter(s=>s.kind==='free').map(s=>s.id));
   const groups=[['Разминка и завершение',rows.filter(r=>r.idx<31)],['Свободные игры',rows.filter(r=>gameIds.includes(r.idx)&&freeIds.has(r.sid))]];
   $('section h1').insertAdjacentHTML('afterend',dailyTotals(sessions,rows)+groups.filter(([,rs])=>rs.length).map(([label,rs])=>`<article><h2>${label}</h2><p>${rs.map(r=>tasks[r.idx][0]).join(', ')} · ${dur(sum(rs,r=>r.sec||0))}</p></article>`).join(''));
}
function progressTraces(){
 shown=profile.rows.filter(r=>r.attempts.some(t=>t.path?.length>1)).slice(0,50);
 view(`<h1>Сравнить движения</h1><p>Выберите запись. Затем можно выбрать более раннюю попытку по тому же образцу.</p>${shown.length?shown.map((r,i)=>`<p>${light(`${tasks[r.idx][0]} · ${when(r.time)}`,`compareTraces(${i})`)}</p>`).join(''):'<p>Здесь появятся упражнения с записанной траекторией.</p>'}${light('К прогрессу','progressPage()')}`,4);
}

// Each entry adds a piece to the same landscape. Coordinates use a 600 × 370 viewBox.
const scenery=[
 [1,'Домик',`<path fill="#ffe4ab" d="M252 224v-60h84v60z"/><path fill="#ca6640" d="M236 171l58-47 57 47z"/><path fill="#226256" d="M268 224v-34h19v34zM304 187h17v17h-17z"/>`],
 [2,'Тропа','<path d="M277 223q-65 21 32 47l37-5q-103-23-62-42" fill="#fff1bf"/>'],
 [3,'Сосновая роща',...[ [140,211],[170,189],[194,208] ].map(([x,y])=>`<path fill="#275e54" d="M${x} ${y}l-23 2 17-33h-10l20-47 19 47h-10l16 33z"/>`)],
 [4,'Колодец','<ellipse fill="#537678" cx="374" cy="219" rx="18" ry="10" stroke="#ffe6b0" stroke-width="6"/>'],
 [5,'Мост','<path fill="none" stroke="#9b622d" stroke-width="14" d="M103 252q31-39 84 5"/>'],
 [6,'Облака','<path fill="#fff" opacity=".86" d="M72 82a20 20 0 0 1 22-23 26 26 0 0 1 50 3 18 18 0 0 1 18 20zm220-23a16 16 0 0 1 18-15 20 20 0 0 1 39 2 14 14 0 0 1 14 13z"/>'],
 [7,'Яблоня','<path stroke="#764d32" stroke-width="10" d="M410 211v-63"/><circle cx="410" cy="155" r="33" fill="#38875c"/><path stroke="#f3ab50" stroke-width="10" stroke-linecap="round" d="M395 144h1m19 23h1m5-27h1"/>'],
 [8,'Ласточки','<path fill="none" stroke="#294d53" stroke-width="4" d="M177 99q13-6 21 7 6-14 20-12m2-19q10-3 15 6 5-10 15-8"/>'],
 [9,'Лодка','<g class="sail"><path fill="#92472a" d="M84 303h72l-13 14H96z"/><path fill="#fff5d6" d="M118 298v-39l-28 39zm5-34v34h26z"/></g>'],
 [10,'Кот','<path fill="#bf582b" d="M317 231q-7-9-1-17l-1-9 8 6h5l7-6-1 10q5 9-1 16z"/><path fill="none" stroke="#bf582b" stroke-width="5" d="M332 229q24 2 14-11"/>'],
 [11,'Ограда','<path stroke="#fff4cf" stroke-width="5" d="M374 249h73m-66-14v21m14-21v21m14-21v21m14-21v21m14-21v21"/>'],
 [12,'Сад',...Array.from({length:9},(_,i)=>`<circle fill="${['#ffcc54','#e16c43','#ffeed0'][i%3]}" cx="${371+i*9}" cy="${231+i%3*3}" r="5"/>`)],
 [14,'Утята',...[0,1,2].map(i=>`<path fill="#ffdc73" d="M${225+i*27} ${318-i*5}q9 2 12-1a5 5 0 1 1 7 0q-7 17-19 1"/>`)],
 [16,'Горы','<path fill="#678b81" d="M0 149l34-53 42 53zm512 0 44-51 44 51z"/>'],
 [18,'Пристань','<path stroke="#885c3a" stroke-width="9" d="M435 259l55 48m-39-45v24m38 7v22"/>'],
 [20,'Вторая лодка','<g class="sail"><path fill="#244756" d="M482 314h69l-16 13h-42z"/><path fill="#ffaf68" d="M517 309v-40l-30 40zm4-31v31h20z"/></g>'],
 [22,'Мельница','<path fill="#fff3cc" d="M187 230l12-70h32l10 70z"/><path fill="#b65e33" d="M190 166l24-28 25 28z"/><g class="mill"><path fill="#835134" d="M211 170l-6-42h12v42l42-7v12h-42l6 42h-12v-42l-42 6v-12z"/></g>'],
 [24,'Цветник',...Array.from({length:12},(_,i)=>`<circle fill="${i%2?'#cf7488':'#fff1bd'}" cx="${155+i*7}" cy="${239+i%3*3}" r="4"/>`)],
 [26,'Фонарь','<path stroke="#323f37" stroke-width="4" d="M264 255v-24"/><circle fill="#ffcb50" cx="264" cy="231" r="7"/>'],
 [28,'Кит','<path fill="#316982" d="M329 319q32-31 64-4l21-2q-9-11-1-15 13-1 11 10 6-12 17-5-3 16-25 15z"/>'],
 [30,'Маяк','<path fill="#fff1cd" d="M462 227l9-109h23l12 109z"/><path fill="#bc5539" d="M466 183h35l3 24h-40zm4-43h26l3 23h-31zm-9-28 21-20 21 20z"/><path fill="#ffcf56" stroke="#4a5149" stroke-width="4" d="M471 113h23v21h-23z"/>']
];
const islandExtras=[
 ['Дом у берега','case',246,201],['Теплица','window',343,204],['Беседка','arch',117,217],['Мастерская','workshop',332,218],['Смотровая площадка','focus',393,181],['Водяная мельница','two',173,217],['Лодка у берега','river',482,308],['Парусник','river',113,314],['Клумба','fruit',158,245],['Садовая ограда','parallel',392,254],['Небольшой фонтан','honey',297,244],['Кролик','leaf',238,249],['Белка','rotate',398,199],['Пёс','focus',269,245],['Бабочка','butterfly',351,150],['Рыбы','ocean',428,320],['Черепаха','lemon',187,270],['Чайки','river',135,119],['Фонари','light',291,221],['Роща','garden',169,190]
];
function islandObject(i,uid){
 const path=(d,fill,stroke='none',w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const ellipse=(x,y,rx,ry,color)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
 const line=(d,color='#594f3b',w=2)=>path(d,'none',color,w);
 const wall=(base,side,roof)=>path('M11 36 42 24 65 37v24L34 72 11 59z',base)+path('M34 46 65 35v26L34 72z',side)+path('M6 37 24 14 52 9 71 31 35 47z',roof)+path('M35 47 52 9 71 31z','#995639')+path('M40 51l8-3v13l-8 3zm13-4 7-2v9l-7 2z','#fce5a3')+path('M19 43l10 4v15l-10-5z','#765641');
 const animal=(body,ears,tail,fur)=>ellipse(39,58,25,6,'#34513b42')+path(tail,fur,'#795e47',2)+path(body,fur,'#795e47',2)+path(ears,fur,'#795e47',2)+ellipse(51,36,2,2,'#34483d')+line('M26 55v5m17-6v6','#795e47',3);
 const art=[
  ()=>wall('#e8c38f','#c7a476','#c57651'),
  ()=>path('M6 39 27 18l32-9 13 24v26L41 70 6 56z','#b4ddc7','#527765',2)+path('M7 39l34 12 30-18-12-24-31 9z','#def3df')+line('M7 39l34 12 30-18m-30 18v18m-1-18 17-37M19 36v23m35-16v20m7-27v22M19 31l34 12','#749887',2),
  ()=>ellipse(40,60,27,10,'#ba9668')+line('M16 34v22m47-23v23m-24-13v21','#9a6f47',4)+path('M6 34 37 11 71 32 39 44z','#b27c52')+path('M37 11l2 33 32-12z','#965e40')+line('M17 51l19 8 26-9','#caac76',3),
  ()=>wall('#d4b9a2','#a48e7a','#678e81')+path('M47 15v-9l6-2v14z','#97775e')+line('M17 54l9 4m-7-11v12','#e5d7bc',2),
  ()=>path('M9 38 40 26l28 13-32 13z','#bf976a')+line('M14 40v25m47-23v19m-26-10v20M13 42l20 17 25-12M11 37V25l24 11 32-12v14m-32-3v16','#977553',3)+path('M34 34l11-15 6 4-11 15z','#54756f'),
  ()=>wall('#d8bda0','#b39a79','#ba7858')+ellipse(63,56,10,16,'#88603f')+ellipse(63,56,7,12,'#c5a575')+line('M63 43v25m-8-12h17m-14-9 10 18m-10 0 10-17','#79573c',2),
  ()=>path('M5 48q34 7 67-11L59 56q-33 17-50 4z','#925f42')+path('M7 47q33-7 62-12-21 20-57 18z','#d8b180')+line('M22 46l7 7m13-14 8 7','#987552',3),
  ()=>path('M9 49q28 5 60-8l-9 14q-28 13-42 4z','#9a6748')+path('M35 45V9L14 47z','#fff1ba')+path('M39 14v29l25-6z','#d9885f')+line('M37 9v41','#866c45',2),
  ()=>ellipse(39,53,30,11,'#a98257')+Array.from({length:11},(_,j)=>{const x=17+(j*19)%44,y=45+j%3*3;return line(`M${x} ${y}v-8`,'#648551',2)+ellipse(x,y-9,4,3,['#d98e6f','#edc77a','#b9839d'][j%3])}).join(''),
  ()=>line('M8 47l24 11 39-15M8 39l24 11 39-15m-58-1v16m13-10v16m12-11v16m14-22v16m13-22v16','#e9d0a1',4),
  ()=>ellipse(38,58,29,10,'#8ca49c')+ellipse(38,55,25,7,'#b1deda')+path('M31 54l4-18h7l5 18z','#a5bcb3')+ellipse(39,36,15,5,'#c7dcd0')+line('M38 38V13m0 20q-9-23-15-9m15 9q10-23 16-13','#c9f1e6',3),
  ()=>animal('M18 51q2-15 20-15 0-12 13-11 14 1 12 13l-7 8-3 10H24z','M43 29q-9-20-3-23 6 1 9 20m2 0q0-19 6-19 5 2 0 20z','M19 46q-10-6-11 2t11 7z','#ede1c6'),
  ()=>animal('M24 53q2-13 14-18 1-13 14-11 12 3 6 16l-8 6 6 9-24 3z','M44 28l1-14 8 11 7-6 1 12z','M30 49Q6 64 9 32q0-24 16-23 15 5 7 18-13 15-2 22z','#c28856'),
  ()=>animal('M16 51V35l24 2q1-12 14-11l10 9 6 4-3 6-14 1-7 11H22z','M45 28l-6-7-4 3 3 14q7 3 9-10z','M17 39Q6 27 10 20 18 19 21 39z','#caa783'),
  ()=>objectArt('butterfly',uid),
  ()=>[0,1,2].map(j=>`<g transform="translate(${j*14} ${j%2*12}) scale(.55)">${path('M9 48q17-22 39-9l13-9v26l-13-8q-20 16-39 0z',['#74aba5','#d5b17a','#6b9ca6'][j])}${ellipse(21,42,2,2,'#34595a')}</g>`).join(''),
  ()=>ellipse(36,52,25,10,'#748f6b')+ellipse(59,48,9,6,'#a4b586')+path('M14 51q5-31 30-24 13 4 14 21z','#70936f')+line('M19 45l12-11 10 9 9-6m-19-3-3 14m13-5-1 6','#b6bc84')+line('M20 53l-5 5m29-5 5 6','#91a37a',4)+ellipse(62,46,1.3,1.3,'#375046'),
  ()=>path('M9 37q15-9 26 5 10-20 30-15-17 4-26 23-12-12-30-13z','#f8efda','#698186',1.6)+path('M28 20q6-5 13 1 7-9 15-6-9 4-14 12-6-5-14-7z','#fff7e8'),
  ()=>line('M23 58V31q0-9 8-9m11 40V26q0-9 8-9','#625d4e',3)+path('M25 22h13l-3 14h-7zm20-5h13l-3 14h-7z','#ffe29a','#72644b',2),
  ()=>[0,1,2].map(j=>`<g transform="translate(${j*18} ${j%2*9})">${line('M18 55V26','#937953',4)}${path('M5 44l7-15H8l11-24 13 24h-5l8 15z',j%2?'#649278':'#477c67')}</g>`).join('')
 ];
 return art[i]();
}
const awardRules=[];
function awardSeries(prefix,category,quantity,thresholds,title,icon,unit){
 thresholds.forEach((amount,i)=>awardRules.push({id:prefix+(i+1),category,quantity,amount,title:`${title} ${amount}`,icon,description:`Отметка за ${amount} ${unit}.`}));
}
awardSeries('start','Знакомство','sessions',[1,2,3,4,5,6,7,8,9,10],'Практика ·','leaf','занятий');
awardSeries('warm','Разминка','warm',[1,3,5,8,11,14,18,22,27,31],'Разминки ·','balance','разных разминок');
awardSeries('game','Игры','games',[1,2,4,6,8,10,12,14,16,18,20,22,24,27,30],'Игры ·','chord','разных игр');
awardSeries('home','Бытовые задачи','daily',[1,2,3,4,5,6,7,8,9,10],'Бытовые игры ·','call','разных бытовых игр');
awardSeries('plan','Программа','planDays',[1,2,4,7,10,14,18,21,24,28],'Дни программы ·','numbers','дней одного цикла');
const recordsAwards=[['Первый контрольный замер','tests',1,'bull'],['Второй контрольный замер','tests',2,'bull'],['Три контрольных замера','tests',3,'bull'],['Открыт прогресс','progress',1,'ink'],['Изучена карта точности','heat',1,'tile'],['Сравнены движения','trace',1,'stream'],['Открыт календарь','calendar',1,'numbers'],['Первый отчёт','report',1,'post'],['Первый исследовательский тест','precision',1,'bull'],['Два исследовательских теста','precision',2,'bull']];
recordsAwards.forEach(([title,quantity,amount,icon],i)=>awardRules.push({id:'record'+i,category:'Прогресс',quantity,amount,title,icon,description:'Событие в истории: '+title.toLowerCase()+'.'}));
islandExtras.forEach(([title,icon],i)=>awardRules.push({id:'island'+i,category:'Мой остров',quantity:'sessions',amount:3+i*3,title,icon,description:`Открывается после ${3+i*3} завершённых занятий без отметки боли.`}));
awardSeries('long','Долгосрочная практика','sessions',[12,15,20,25,30,40,50,60,70,85,100,120,150,180,220],'Завершённые занятия ·','expedition','завершённых занятий');
const awardTitle=value=>scenery.find(x=>x[0]===value)?.[1]||awardRules.find(x=>x.id===value)?.title||'Достижение';
function updateAwards(){
 const completed=profile.sessions.filter(s=>s.kind!=='test'&&s.state==='Завершено'&&!latestPain(s)),count=completed.length;
 const validIds=new Set(completed.map(s=>s.id)),ids=[...new Set(profile.rows.filter(r=>validIds.has(r.sid)&&!r.early&&r.done>0).map(r=>r.idx))];
 const cycles=new Map();
 for(const s of completed)if(s.kind==='plan'){
  const cycle=s.cycle||profile.versions.find(p=>p.id===s.program)?.anchor||s.program;
  if(!cycles.has(cycle))cycles.set(cycle,new Set());cycles.get(cycle).add(dayKey(s.time));
 }
 const counters={...profile.milestones,sessions:count,warm:ids.filter(i=>i<31).length,games:ids.filter(i=>gameIds.includes(i)).length,daily:ids.filter(i=>i>=53).length,planDays:Math.max(0,...[...cycles.values()].map(v=>v.size)),tests:profile.tests.filter(validTest).length,precision:profile.precision.filter(completedPrecision).length};
 const give=(id,time=Date.now())=>{if(!profile.awards.includes(id)){profile.awards.push(id);profile.awardDates[id]=time}};
 for(const [n] of scenery)if(n<=count)give(n,completed[count-n].time);
 for(const r of awardRules)if((counters[r.quantity]||0)>=r.amount)give(r.id);
 return count;
}
function awardMilestone(key){if(!profile.milestones?.[key]){profile.milestones={...profile.milestones,[key]:1};updateAwards();save()}}
const islandPalette=[['Утро','#f7d2ac','#a9d8db','#f7d391'],['День','#c1e9e1','#72bdc1','#f5ce62'],['Вечер','#f5bd9a','#78aab5','#f7a85f'],['Ночь','#293f63','#286177','#ffebbe']];
const seasonPalette=[['Весна','#d0df8c','#799a57'],['Лето','#b2cc77','#5c8d60'],['Осень','#dbb75f','#a6754c'],['Зима','#f1f7fb','#a0c0bd']];
let islandCamera=[0,0,1],selectedDecoration=-1;
function islandViewport(){const [x,y,z]=islandCamera;return `${300-300/z+x} ${185-185/z+y} ${600/z} ${370/z}`}
function islandMove(dx,dy,dz=0){const [x,y,z]=islandCamera,newZ=cap(z+dz,1,2.65);islandCamera=[cap(x+dx,-300+300/newZ,300-300/newZ),cap(y+dy,-185+185/newZ,185-185/newZ),newZ];$('.lagoon').setAttribute('viewBox',islandViewport())}
function islandArt(uid,interactive=true){
 const time=new Date(),hour=time.getHours(),slot=profile.prefs.islandTime||0,season=profile.prefs.islandSeason||0;
 const period=slot?slot-1:hour<6||hour>=21?3:hour<9?0:hour>=17?2:1;
 const [caption,sky,sea,sun]=islandPalette[period],[seasonName,land,grass]=seasonPalette[season?season-1:Math.floor((time.getMonth()+10)%12/3)];
 const unlocked=scenery.filter(([n])=>profile.awards.includes(n)),animate=interactive&&allowMotion()&&!profile.prefs.stillIsland;
 const grad=(name,a,b)=>`<linearGradient id="${uid}${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
 const fill=name=>`url(#${uid}${name})`;
 const extra=islandExtras.map(([title,icon,x,y],i)=>{
  if(!profile.awards.includes('island'+i))return '';
  const pos=profile.prefs.decor?.[i]||0;
  return `<g class="island-piece piece-${i}" ${interactive?`onclick="islandSelect(${i})"`:''} transform="translate(${x-17+pos*27} ${y-32+Math.abs(pos)*13}) scale(.45)"><title>${title}</title><g>${islandObject(i,uid+'extra'+i)}</g></g>`;
 }).join('');
 return `<svg class="lagoon ${animate?'animated':''}" viewBox="${interactive?islandViewport():'0 0 600 370'}" role="img" aria-label="${caption} на острове. ${seasonName}. ${unlocked.map(x=>x[1]).join(', ')}">
 <defs>${grad('sky',sky,period===3?'#426580':'#e6f4e7')}${grad('sea',sea,period===3?'#173e58':'#398799')}${grad('shore','#ffebad','#ac8855')}${grad('land',land,grass)}</defs>
 <rect width="600" height="370" fill="${fill('sky')}"/><circle cx="422" cy="75" r="45" fill="${sun}" opacity=".16"/><circle cx="422" cy="75" r="29" fill="${sun}"/>
 ${period===3?Array.from({length:25},(_,i)=>`<circle cx="${(i*113+40)%600}" cy="${(i*53+21)%125}" r="${i%3===0?1.8:1}" fill="#ffefcd"/>`).join(''):''}
 <path d="M0 149 70 108l38 24 38-25 96 46zm406 2 80-43 26 13 29-17 59 36v14z" fill="#719b97" opacity=".4"/><path fill="${fill('sea')}" d="M0 149h600v221H0z"/>
 <g class="waves" fill="none" stroke="#e6ffef" stroke-linecap="round" opacity=".49">${Array.from({length:27},(_,i)=>{const x=(27+i*81)%600,y=160+(i*43)%206;return `<path d="M${x} ${y}q17 -4 ${22+i%5*3} 0" stroke-width="${i%4+1}"/>`}).join('')}</g>
 <ellipse cx="299" cy="245" rx="254" ry="78" fill="#173d46" opacity=".19"/><ellipse cx="299" cy="234" rx="248" ry="65" fill="#beefdb" opacity=".49"/>
 <path d="M69 224q92-89 215-56 147-50 247 54l-11 23q-150 93-426 22z" fill="${fill('shore')}"/>
 <path d="M76 226q100-91 222-56 146-49 226 52-129 75-448 4z" fill="${fill('land')}"/>
 <path d="M76 226q109-92 221-55 135-48 226 51" fill="none" stroke="#eef4b3" opacity=".55" stroke-width="4"/><path d="M91 239q102 47 252 29" fill="none" stroke="#ffedb4" stroke-width="4" opacity=".58"/>
 <path d="M164 220q35-23 71-6 17 9 35 2l18-4q-14 18-70 6-25-8-54 9z" fill="#73b7ba" opacity=".7"/>
 ${profile.awards.includes(16)?'<path d="M84 186l47-63 22 29 18-18 37 50-57 18z" fill="#799489"/><path d="M106 157l25-34 19 25-15-6-10 12-5-6z" fill="#eff2dc"/><path d="M153 164l12 1q-16 17-10 24 5 9 8 21l-9 6q-6-21-9-26-4-9 8-26z" fill="#a9ded6"/><path d="M157 167q-10 15-7 23l7 18" fill="none" stroke="#e0f3da" stroke-width="2"/>':''}
 ${unlocked.map(([,label,...art])=>`<g><title>${label}</title>${art.join('')}</g>`).join('')}${extra}${period===3&&profile.awards.includes(30)?'<path class="beacon" d="M482 120 600 96v55z" fill="#fce494" opacity=".29"/>':''}</svg>`;
}
function islandSelect(i){selectedDecoration=i;islandPage()}
function placeDecoration(place){if(selectedDecoration<0)return;profile.prefs.decor={...profile.prefs.decor,[selectedDecoration]:place};save();islandPage()}
function islandPage(){
 const count=updateAwards();
 const discovered=profile.awards.filter(id=>typeof id==='string').length;
 const art=islandArt('island');
 view(`<h1>Мой остров</h1><p>${count} завершённых занятий без отметки боли · ${discovered} из ${awardRules.length} достижений. Пропуски ничего не отнимают.</p><div class="island-frame">${art}</div><div class="toolbar island-tools">${light('Увеличить','islandMove(0,0,.45)')}${light('Уменьшить','islandMove(0,0,-.45)')}${light('← Сдвинуть','islandMove(-43,0)')}${light('Сдвинуть →','islandMove(43,0)')}${light('↑ Выше','islandMove(0,-35)')}${light('↓ Ниже','islandMove(0,35)')}</div><details class="record"><summary>Вид острова и постройки</summary><div class="choice-grid">${optionField('islandTime','Время суток',[[0,'Автоматически'],...islandPalette.map(([name],i)=>[i+1,name])],profile.prefs.islandTime||0,'profile.prefs.islandTime=+this.value;save();islandPage()')}${optionField('islandSeason','Сезон',[[0,'Автоматически'],...seasonPalette.map(([name],i)=>[i+1,name])],profile.prefs.islandSeason||0,'profile.prefs.islandSeason=+this.value;save();islandPage()')}${optionField('islandDecoration','Открытые украшения',[[-1,'Выберите украшение'],...islandExtras.map(([name],i)=>[i,name]).filter(([i])=>profile.awards.includes('island'+i))],selectedDecoration,'islandSelect(+this.value)')}</div>${selectedDecoration>=0?`<p>${islandExtras[selectedDecoration][0]}: место на острове.</p><div class="toolbar">${light('Левее','placeDecoration(-1)')}${light('По центру','placeDecoration(0)')}${light('Правее','placeDecoration(1)')}</div>`:''}${allowMotion()?light(profile.prefs.stillIsland?'Включить анимацию':'Остановить анимацию','profile.prefs.stillIsland=!profile.prefs.stillIsland;save();islandPage()'):''}</details><article><h2>Коллекция</h2><p>Ранее открытые постройки сохранены.</p>${btn('Альбом достижений','awardAlbum()')}</article>`,5);
}
function awardAlbum(){
 updateAwards();
 const groups=[...new Set(awardRules.map(r=>r.category))];
 const card=(id,title,icon,description)=>`<div class="award-card">${objectSvg(icon)}<div><h3>${title}</h3><p>${description}</p><small>${profile.awards.includes(id)?'Открыто'+(profile.awardDates[id]?' · '+date(profile.awardDates[id]):''):'Пока закрыто'}</small></div></div>`;
 view(`<h1>Альбом достижений</h1><p>${profile.awards.filter(id=>typeof id==='string').length} из ${awardRules.length}. Накопленные достижения остаются с вами.</p>${groups.map(g=>`<details class="record"><summary>${g}</summary>${awardRules.filter(r=>r.category===g).map(r=>card(r.id,r.title,r.icon,r.description)).join('')}</details>`).join('')}<details class="record"><summary>Ранее открываемые объекты острова</summary>${scenery.map(([id,title])=>card(id,title,'garden',`Объект за ${id} завершённых занятий.`)).join('')}</details>${light('К острову','islandPage()')}`,5);
}

const nextPlanIndex=items=>items.findIndex(i=>!i.status);
function planForDay(now=Date.now()){
 const dateId=dayNumber(now),hand=profile.hand;
 const existing=profile.sessions.find(s=>s.kind==='plan'&&s.hand===hand&&(s.dateId??dayNumber(s.time))===dateId&&(s.steps||s.state==='Завершено'||s.activeMs>=s.budgetMs));
 const route=routeForToday(),day=existing?.planDay??(route?dayGap(now,route.anchor):0);
 const pain=profile.sessions.some(s=>(s.hand==null||s.hand===hand)&&latestPain(s)&&(s.painDay??s.dateId??dayNumber(s.time))===dateId);
 if(existing){const items=existing.steps||[],next=nextPlanIndex(items);return {dateId,day,items,next,existing,pain,route,minutes:existing.budgetMs/60000,limited:existing.activeMs>=existing.budgetMs,complete:next<0}}
 const overdue=route&&day>=28;if(!route||overdue)return {dateId,day,items:[],next:-1,route,pain,overdue};
 const caution=makeRoute(now)?.advice,minutes=caution?Math.min(3,profile.minutes):profile.minutes;
 const items=dayItems(route,now,minutes).map(i=>caution?{...i,n:1}:i);
 return {dateId,day,route,pain,minutes,items,next:nextPlanIndex(items)};
}
function planList(items){const next=nextPlanIndex(items);return `<ol class="day-steps">${items.map((i,k)=>`<li><small>${i.phase} · ${i.status==='done'?'готово':i.status==='skip'?'пропущено':k===next?'следующее':'впереди'}</small><b>${tasks[i.idx][0]}</b>${storyOf(i)?`<span>${storyOf(i)[0]}</span>`:''}</li>`).join('')}</ol>`}
function dayCard(p){
 const {items,next,existing}=p,gameSteps=items.filter(i=>gameIds.includes(i.idx)),done=gameSteps.filter(i=>i.status==='done').length;
 let title='Программа на сегодня',description='',label='',action='launchToday()';
 if(p.pain||p.complete||p.limited){title=p.pain?'Сегодня занятие остановлено':p.limited?'Время занятия завершено':'Программа на сегодня завершена';description=p.pain?'Вы отметили боль. Сегодня можно отдохнуть.':'';label='Посмотреть итог дня';action=`activityDay(${p.dateId})`}
 else if(!p.route){const tested=testHistory().length;description=tested?'По вашим замерам готов подбор игр.':'Начнём с короткой оценки, чтобы подобрать игры.';label=tested?'Посмотреть и принять подбор':'Подобрать первую программу';action=tested?'program()':'testPage()'}
 else if(p.overdue){description='Пройден 28-дневный цикл.';label='Открыть программу';action='program()'}
 else if(next<0){description='Для текущих настроек нет доступных заданий.';label='Выбрать доступные игры';action='allowedPage()'}
 else {const item=items[next];title=dailyFocus[p.day][0];description=`${existing?'Следующее задание':'Сначала'}: ${tasks[item.idx][0]}${storyOf(item)?' — '+storyOf(item)[0]:''}.`;label=existing?'Продолжить: '+tasks[item.idx][0]:item.phase==='Разминка'?'Начать с разминки':'Начать: '+tasks[item.idx][0]}
 if(existing&&items.length&&!p.pain&&!p.complete&&!p.limited)description+=` Осталось активного времени: ${dur(Math.max(0,existing.budgetMs-existing.activeMs)/1000)}.`;
 return `<article class="hero release-hero day-card"><small>Программа на сегодня${items.length?' · день '+(p.day+1)+' из 28':''}</small><h2>${title}</h2>${items.length?`<p>${hands[profile.hand]} рука · до ${p.minutes} мин</p><div class="day-meter"><strong>${done} из ${gameSteps.length} игр</strong><progress max="${gameSteps.length||1}" value="${done}"></progress></div>`:''}<p>${description}</p>${btn(label,action)}${items.length?`<details class="record"><summary>Состав занятия</summary>${planList(items)}</details>`:''}</article>`;
}
function prepareDay(calm=false){
 const p=planForDay();if(p.pain||p.complete||p.limited)return activityDay(p.dateId);if((!p.route&&!p.existing)||p.overdue)return program();
 const s=p.existing,items=copy(p.items);for(const i of items)if(!i.status&&!allowed(i.idx))i.status='skip';
 if(nextPlanIndex(items)<0){if(s){s.steps=items;s.skipped=true;save();return today()}return allowedPage()}
 const plan={id:s?.program||p.route?.id,cycle:s?.cycle||p.route?.cycle,anchor:p.route?.anchor,day:p.day,dateId:p.dateId,minutes:p.minutes,name:dailyFocus[p.day][0],input:s?.planInput||p.route?.input,items,resumeId:s?.id};
 setup(items.map(i=>i.idx),plan,null,calm||s?.mode==='calm'?'calm':'free');
}
function renderDaySetup(){
 const item=queue[nextPlanIndex(queue)],story=storyOf(item),old=$('.day-setup #pain')?wellness():null;
 view(`<div class="setup panel day-setup"><button onclick="backHome()">← Главная</button><article><small>${item.phase} · ${hands[item.hand]} рука</small><h1>${tasks[item.idx][0]}</h1>${story?`<h2>${story[0]}</h2>`:''}<p>${story?.[1]||tasks[item.idx][1]}</p><div id="guide">${exerciseGuide(item.idx,item.level,item.hand,item.chapter)}</div>${wellnessFields('Как вы себя чувствуете?')}${btn('Начать задание','launch()')}<details class="record"><summary>Состав, объяснения и замена</summary>${planOutline(queue,true)}</details>${light('Попробовать без записи','launch(true)')}${light('Посмотреть ещё раз','replayGuide()')}</article></div>`);
 if(old){$('#pain').value=old.pain;$('#fatigue').value=old.fatigue;$('#well-note').value=old.note}
 if(!planUsed.resumeId)$('#guide').insertAdjacentHTML('afterend',optionField('day-mode','Режим занятия',[['free','Персональный'],['calm','Спокойный']],trainingMode,'trainingMode=this.value'));
}
function launchDay(trial,pre){
 if(planUsed.dateId!==dayNumber(Date.now()))return backHome();
 const previous=profile.sessions.find(s=>s.id===planUsed.resumeId);
 if(!trial&&session&&live)return;
 if(previous&&!trial&&previous.activeMs>=previous.budgetMs)return activityDay(planUsed.dateId);
 if(!previous&&pre.fatigue>=6&&pre.pain<=0&&queue.filter(i=>gameIds.includes(i.idx)).length>2&&confirm('Отмечена усталость. Сократить занятие до двух игр?')){
  const games=queue.filter(i=>gameIds.includes(i.idx));queue=queue.filter(i=>!gameIds.includes(i.idx)||i===games[0]||i===games.at(-1));planUsed.minutes=Math.min(3,planUsed.minutes);planUsed.items=copy(queue);
 }
 session=previous&&!trial?previous:{id:id(),time:Date.now(),kind:'plan',program:planUsed.id,hand:profile.hand,dateId:planUsed.dateId,planDay:planUsed.day,cycle:planUsed.cycle,planInput:planUsed.input,activeMs:0,budgetMs:planUsed.minutes*60000,pre,post:null};
 session.mode=previous?.mode||(trainingMode==='calm'?'calm':'personal');session.state=pre.pain>0?'Прервано':'Идёт';
 for(const i of queue)i.calm=session.mode==='calm';
 session.steps=copy(queue);session.planned=queue.length;session.lineup=queue.filter(i=>gameIds.includes(i.idx)).map(i=>({idx:i.idx,chapter:i.chapter}));
 if((!trial||pre.pain>0)&&!profile.sessions.includes(session))profile.sessions.unshift(session);
 if(!trial)planUsed.resumeId=session.id;
 if(pre.pain>0){session.painStop=true;session.painDay=dayNumber(Date.now());save();return backHome()}
 if(!trial&&!save())return backHome();sid=session.id;position=nextPlanIndex(queue);run=null;practice=false;begin(trial);
}
function setStepStatus(status){if(!session?.steps||practice||!queue[position])return;queue[position].status=status;session.steps[position].status=status;if(status==='skip')session.skipped=true}

function today(){
 const h=new Date().getHours(),greeting=h<6?'Доброй ночи':h<12?'Доброе утро':h<18?'Добрый день':'Добрый вечер',p=planForDay();
 const shortcuts=`<div class="toolbar">${light('Игры','gamesPage()')}${light('Моя программа','program()')}${light('Мой прогресс','progressPage()')}${light('Профиль','profilePage()')}</div>`;
 const more=`${light('Контрольные замеры','testPage()')}${light('Короткое занятие','quick()')}${light('Разминка','gamesPage();openWarmup()')}${!demo?light('Вымышленный пример','enterDemo()'):''}`;
 view(`<header class="day-greeting"><h1>${greeting}${profile.name?', '+html(profile.name):''}!</h1>${streakBadge()}</header>${dayCard(p)}${profile.welcome==='offer'&&!demo?`<p>${light('Добавить имя для приветствия','namePage()')}</p>`:''}${shortcuts}<button class="island-cover" onclick="islandPage()">${islandArt('home',false)}<strong>Мой остров →</strong></button><details class="record"><summary>Ещё</summary><div class="toolbar">${more}</div></details>`,0);
}

function plural(n,one,few,many){const a=n%10,b=n%100;return b>=11&&b<=14?many:a===1?one:a>=2&&a<=4?few:many}
const daysText=n=>`${n} ${plural(n,'день','дня','дней')}`;
const trainingRow=r=>!r.test&&(r.idx>=0&&r.idx<31||gameIds.includes(r.idx));
const completedRow=r=>trainingRow(r)&&r.early===false&&r.done>0;
const rowDay=r=>r.finishDay??r.startDay??dayNumber(r.time);

// A later, same-day observation provides an upper bound on a legacy finish time.
// Without that bound the row remains in history, but does not create a streak day.
function migrateCompletionDays(){
 const events=[Date.now(),...profile.sessions.map(s=>s.time),...profile.rows.map(r=>r.time)].filter(Number.isFinite).sort((a,b)=>a-b);
 const next=new Map();for(let i=events.length-2;i>=0;i--)if(events[i]<events[i+1])next.set(events[i],events[i+1]);
 for(const r of profile.rows){if(r.startDay!=null||!Number.isFinite(r.time))continue;
  r.startDay=dayNumber(r.time);const upper=next.get(r.time);
  if(completedRow(r)&&upper&&r.time+(r.ms||0)<=upper&&dayNumber(upper)===r.startDay)r.finishDay=r.startDay;
 }
}
function streakInfo(today=dayNumber(Date.now())){
 const days=[...new Set(profile.rows.filter(r=>completedRow(r)&&Number.isInteger(r.finishDay)&&r.finishDay<=today).map(r=>r.finishDay))].sort((a,b)=>a-b);
 let previous=null,length=0,record=0;for(const day of days){length=previous===day-1?length+1:1;record=Math.max(record,length);previous=day}
 return {active:previous>=today-1?length:0,record,today:previous===today};
}
function flame(){const uid='flame'+artSerial++;return `<svg viewBox="0 0 50 56" class="flame" aria-hidden="true"><defs><linearGradient id="${uid}" x2=".65" y2="1"><stop stop-color="#ffda70"/><stop offset=".58" stop-color="#f7993b"/><stop offset="1" stop-color="#ce542d"/></linearGradient></defs><ellipse cx="25" cy="51" rx="13" ry="3" fill="#754317" opacity=".19"/><path d="M24 3c4 10 1 13 7 18 3-2 5-6 4-10 10 10 15 26 6 35-8 9-24 9-32-1C0 32 11 23 15 14c0 5 1 8 3 9 4-7 7-13 6-20Z" fill="url(#${uid})" stroke="#925020" stroke-width="1.3"/><path d="M24 27c2 6 1 8 5 10l3-5c6 9 3 16-6 17-9 0-13-7-9-13l3 2z" fill="#ffdf84"/></svg>`}
function streakBadge(){if(profile.prefs.hideStreak)return '';const s=streakInfo();if(!s.active)return '';return `<span class="streak-badge">${flame()} ${daysText(s.active)} подряд${s.today?'':' · сегодня ещё не занимались'}</span>`}
function streakResult(first){if(profile.prefs.hideStreak)return '';const s=streakInfo();return `<div role="status" class="streak-result ${first?'first-flame':'again-flame'}">${flame()}<span>${first?'Сегодня вы позанимались':'Сегодня уже зачтено'}<strong>${s.active===1?'Первый день занятий':daysText(s.active)+' подряд'}</strong></span></div>`}

function namePage(first=false){
 view(`<article class="panel welcome"><small>Личный профиль · на этом устройстве</small><h1>Как к вам обращаться?</h1><p>Будем использовать это имя в приветствии. Можно оставить поле пустым.</p><label class="field">Имя или псевдоним<input id="personal-name" maxlength="40" autocomplete="off" value="${html(profile.name)}"></label><div class="toolbar">${btn(first?'Продолжить':'Сохранить',`saveName(${first})`)}${first?light('Пропустить','saveName(true,true)'):light('Отмена','profilePage()')}</div></article>`);
}
function saveName(first,skip=false){profile.name=skip?'':$('#personal-name').value.trim().slice(0,40);profile.welcome=first?'reading':'done';if(!save()){alert('Имя не удалось сохранить. Попробуйте ещё раз.');return}first?readingPage(true):profilePage()}
const readingSizes=[17,20,23];
const readingLabels=['Обычный','Увеличенный','Крупный'];
function readingPage(first=false){
 const initial=profile.prefs.text??(first?1:0);
 view(`<article class="panel reading-panel" id="reading-panel"><small>Размер текста</small><h1>Какой текст вам удобно читать?</h1><p id="reading-example">Поставьте палец на чашку и плавно ведите её к блюдцу.</p><strong id="reading-label" aria-live="polite"></strong><div class="reading-choices"><button id="read-smaller">А− Мельче</button><button id="read-larger">А+ Крупнее</button></div><button class="btn">Мне удобно</button>${first?'':light('Отмена','profilePage()')}</article>`,first?-1:6);
 let choice=initial;
 function update(){const size=Math.max(profile.prefs.simple?20:17,readingSizes[choice]);$('#reading-example').style.setProperty('font-size',size+'px','important');$('#reading-label').textContent=readingLabels[choice];$('#read-smaller').disabled=choice===0;$('#read-larger').disabled=choice===2}
 $('#read-smaller').onclick=()=>{choice=Math.max(0,choice-1);update()};$('#read-larger').onclick=()=>{choice=Math.min(2,choice+1);update()};
 $('#reading-panel .btn').onclick=()=>{const old=profile.prefs.text,stage=profile.welcome;profile.prefs.text=choice;if(first)profile.welcome='done';if(!save()){profile.prefs.text=old;profile.welcome=stage;return alert('Размер текста не сохранён. Попробуйте ещё раз.')}first?today():profilePage()};update();
}
function favoriteButton(idx){const on=profile.favorites.includes(idx);return `<button class="favorite-toggle" aria-label="${on?'Убрать из избранного':'В избранное'}: ${tasks[idx][0]}" aria-pressed="${on}" onclick="toggleFavorite(${idx},this)"><span aria-hidden="true">${on?'♥':'♡'}</span> ${on?'В избранном':'В избранное'}</button>`}
function toggleFavorite(idx,button){const previous=profile.favorites;profile.favorites=previous.includes(idx)?previous.filter(i=>i!==idx):[...previous,idx];if(!save()){profile.favorites=previous;return alert('Изменение не сохранено.')}if(screen===6)profilePage();else{const parent=button.parentNode;button.outerHTML=favoriteButton(idx);parent.querySelector('.favorite-toggle').focus()}}
function favoriteCards(){return profile.favorites.length?profile.favorites.map(idx=>`<div class="favorite-entry">${icon(idx)}<div><b>${tasks[idx][0]}</b><small>${chapterOf(idx,nextChapter(idx,profile.hand))[0]}</small></div>${allowed(idx)?light('Продолжить',`setup([${idx}])`):'<small>Игра отключена в настройках</small>'}${favoriteButton(idx)}</div>`).join(''):'<p>Отметьте сердцем игру в каталоге. Здесь можно будет продолжить её сюжет.</p>'+light('Выбрать игру','gamesPage()')}

function observationKey(r){
 if(!completedRow(r)||r.pauses||!r.attempts?.length||!r.device||!r.engine)return null;
 const a=r.attempts,first=a[0];if(!first.input||!first.width||!first.height||!a.every(t=>t.input===first.input&&t.width===first.width&&t.height===first.height))return null;
 // Compare target layouts, not where the user's finger happened to land. Retries may repeat a layout.
 const layouts=[...new Set(a.map(t=>JSON.stringify([t.route||[],t.aim||null,t.tolerance??null])))];
 if(!a.some(t=>t.aim||t.route?.length))return null;
 return JSON.stringify([rowKey(r),layouts]);
}
function weeklyFinding(rows){
 const earlier=new Map();let pair=null;
 for(const row of rows.slice().sort((a,b)=>(a.finishedAt||a.time)-(b.finishedAt||b.time))){const key=observationKey(row);if(!key)continue;const prev=earlier.get(key);if(prev&&(prev.finishedAt||prev.time)<(row.finishedAt||row.time))pair=[prev,row];earlier.set(key,row)}
 if(pair){const [a,b]=pair;return `<small>Было → стало</small><h2>${tasks[b.idx][0]}</h2><p>${storyOf(b)?storyOf(b)[0]+' · ':''}${hands[b.hand]} рука · ${levels[b.level]}</p><div class="progress-result"><div><small>Было · ${date(a.time)}</small><strong>${a.done} из ${total(a)}</strong></div><div><small>Стало · ${date(b.time)}</small><strong>${b.done} из ${total(b)}</strong></div></div><p>Успешные попытки в одинаковых условиях.</p>`}
 const latest=rows.filter(completedRow).sort((a,b)=>(b.finishedAt||b.time)-(a.finishedAt||a.time))[0];return latest?`<small>Последнее завершение</small><h2>${tasks[latest.idx][0]}</h2><p>${storyOf(latest)?'Пройден сюжет «'+storyOf(latest)[0]+'».':latest.idx<31?'Разминка выполнена.':'Игра завершена.'} Для сравнения пока нет двух сопоставимых записей.</p>`:'<h2>Ваш первый результат</h2><p>После первого завершённого задания здесь появится итог.</p>';
}
function progressPage(){
 awardMilestone('progress');const now=Date.now(),d=dayNumber(now),monday=d-(new Date(now).getDay()+6)%7,rows=profile.rows.filter(trainingRow);
 const active=rows.filter(r=>total(r)||r.ms>0||r.sec>0),week=active.filter(r=>rowDay(r)>=monday&&rowDay(r)<=d);
 const count=new Set(week.map(rowDay)).size,games=week.filter(r=>completedRow(r)&&gameIds.includes(r.idx)).length;
 const cells=Array.from({length:7},(_,i)=>{const day=monday+i,t=addDays(now,day-d),used=week.some(r=>rowDay(r)===day),future=day>d;return `<button class="week-day ${used?'visited':''}" ${future?'disabled':''} ${day===d?'aria-current="date"':''} aria-label="${date(t)}: ${future?'будущий день':used?'есть занятия':'нет занятий'}" onclick="activityDay(${day})"><small>${weekdays[(i+1)%7]}</small><b>${new Date(t).getDate()}</b><span>${used?'✓':future?'':'·'}</span></button>`}).join('');
 view(`<h1>Мой прогресс</h1><article class="week-card"><small>С понедельника по воскресенье</small><h2>Моя неделя</h2><p>${count?'Вы занимались '+daysText(count)+' и завершили '+games+' '+plural(games,'игру','игры','игр')+'.':'На этой неделе пока нет занятий.'}</p><div class="week-days">${cells}</div></article><article class="week-finding">${weeklyFinding(rows)}</article><div class="toolbar">${btn('Итоги сегодня',`activityDay(${d})`)}${light('Подробный анализ','analysisPage()')}</div>`,4);
}

function openTutorial(idx,trigger){
 if(!gameIds.includes(idx)||live||document.getElementById('lesson-dialog'))return;
 const dialog=document.createElement('dialog');dialog.id='lesson-dialog';dialog.setAttribute('aria-labelledby','lesson-title');
 dialog.innerHTML=`<h2 id="lesson-title">${tasks[idx][0]}</h2><p>Первый уровень · ${chapterOf(idx,0)[0]}</p><video playsinline muted preload="auto" aria-label="Прохождение первого уровня"></video><p class="lesson-state" aria-live="polite">Открываем видео…</p><div class="toolbar"><button id="lesson-toggle" class="btn">Смотреть</button><button id="lesson-restart" class="light">С начала</button><button id="lesson-close" class="light">Закрыть видео</button></div>`;
 main.appendChild(dialog);dialog.showModal();const video=dialog.querySelector('video'),toggle=$('#lesson-toggle'),status=dialog.querySelector('.lesson-state');let url;
 function playMovie(){video.play().catch(()=>{if(dialog.open&&!video.error){toggle.textContent='Смотреть';status.textContent='Нажмите «Смотреть».'}})}
 function dispose(){video.pause();video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);dialog.remove();if(trigger?.isConnected)trigger.focus()}
 dialog.addEventListener('close',dispose,{once:true});dialog.oncancel=e=>{e.preventDefault();closeTutorial()};$('#lesson-close').onclick=closeTutorial;
 toggle.onclick=()=>{if(video.paused){if(video.ended)video.currentTime=0;playMovie()}else video.pause()};$('#lesson-restart').onclick=()=>{video.currentTime=0;playMovie()};
 video.onplaying=()=>{toggle.textContent='Пауза';status.textContent='Видео без звука · показано касание пальцем'};
 video.onpause=()=>{if(!video.ended){toggle.textContent='Продолжить видео';status.textContent='Видео на паузе'}};
 video.onended=()=>{toggle.textContent='Повторить';status.textContent='Первый уровень пройден. Можно попробовать самому.'};
 function unavailable(){toggle.disabled=true;$('#lesson-restart').disabled=true;status.textContent='Видео не удалось открыть. Закройте его, чтобы посмотреть схему движения или попробовать без записи.'}
 video.onerror=()=>{if(dialog.open)unavailable()};
 try{const data=native?Device.tutorial(idx):document.getElementById('lesson-data-'+idx)?.textContent;
  if(data){const raw=atob(data),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));video.src=url}
  else if(!native&&!browserDemo)video.src='assets/tutorials/'+idx+'.mp4';else throw Error('Missing recording');
  playMovie();
 }catch{unavailable()}
}
function closeTutorial(){const dialog=document.getElementById('lesson-dialog');if(dialog?.open){dialog.querySelector('video').pause();dialog.close()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)document.querySelector('#lesson-dialog video')?.pause()});

const offlineLabel=document.getElementById('offline-label');
const offlineRetry=document.getElementById('offline-retry');
const dismissOffline=document.getElementById('offline-hide');
let registration;
function offlineState(text,retry=false,done=false){
 offlineLabel.textContent=text;offlineRetry.hidden=!retry;dismissOffline.hidden=!done;
 if(retry)offlineLabel.parentElement.hidden=false;
}
async function prepareOffline(){
 if(!('serviceWorker' in navigator)){offlineState('Офлайн-режим недоступен. Откройте эту страницу в Safari.');return}
 offlineState('Подготавливаем игры и видео для занятий без интернета…');
 try{
  registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  function watch(worker){if(!worker)return;worker.addEventListener('statechange',()=>{
   if(worker.state==='redundant'&&!registration.waiting)offlineState('Загрузка прервалась. Подключитесь к интернету и продолжите.',true);
   if(worker.state==='installed'&&registration.active)offlineState('Обновление готово. Закройте тренажёр после занятия и откройте снова.',false,true);
  })}
  registration.onupdatefound=()=>watch(registration.installing);watch(registration.installing);
  if(registration.waiting)offlineState('Обновление готово. Оно применится после закрытия тренажёра.',false,true);
  else if(navigator.serviceWorker.controller)navigator.serviceWorker.controller.postMessage('status');
 }catch{offlineState('Не удалось подготовить офлайн-режим. Проверьте соединение и свободное место.',true)}
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('message',e=>{
  if(e.data?.type==='progress')offlineState(`Загружаем игры и видео: ${Math.floor(100*e.data.completed/e.data.total)}%.`);
  if(e.data?.type==='ready'&&navigator.serviceWorker.controller&&!registration?.waiting)offlineState('Готово. Теперь можно заниматься без интернета.',false,true);
  if(e.data?.type==='incomplete'&&e.source?.state!=='installing')offlineState('Не все файлы сохранены. Подключитесь к интернету и продолжите загрузку.',true);
 });
 navigator.serviceWorker.addEventListener('controllerchange',()=>navigator.serviceWorker.controller?.postMessage('status'));
}
offlineRetry.onclick=async()=>{
 offlineState('Продолжаем загрузку…');const worker=navigator.serviceWorker?.controller;
 if(worker)worker.postMessage('resume');else await prepareOffline();
 if(registration&&!registration.installing)try{await registration.update()}catch{if(!worker)offlineState('Загрузка ещё не завершена. Проверьте соединение.',true)}
};
dismissOffline.onclick=()=>{offlineLabel.parentElement.hidden=true};
const vaultNotice=document.getElementById('vault-notice');
function storageState(state){
 const problem=state==='failed'||state==='conflict';vaultNotice.hidden=state==='saved';
 vaultNotice.classList.toggle('problem',problem);
 vaultNotice.querySelector('span').textContent=state==='saving'?'Сохранение…':state==='conflict'?'История изменилась в другом окне. Закройте лишнее окно и откройте сохранённую историю.':'Изменения ещё не сохранены. Проверьте свободное место.';
 const action=vaultNotice.querySelector('button');action.hidden=!problem;
 if(problem){if(live||precisionRun)pause();action.textContent=state==='failed'?'Повторить сохранение':'Открыть сохранённую историю';action.onclick=()=>state==='failed'?window.iosVault.retry():location.reload()}
}
async function startIphone(){
 prepareOffline();
 try{
  await window.iosVault.open(storageState);installPictures();boot();
  if(matchMedia('(display-mode: standalone)').matches||navigator.standalone){navigator.storage?.persist?.().catch(()=>{})}
 }catch{main.innerHTML='<article><h1>Личное хранилище недоступно</h1><p>История не изменена. Откройте тренажёр в обычном окне Safari или с экрана «Домой» и проверьте свободное место.</p><button class="btn" onclick="location.reload()">Попробовать снова</button></article>'}
}
startIphone();
