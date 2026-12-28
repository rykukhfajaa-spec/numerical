/* The ten districts, in the order the train visits them. */
window.CITY_STOPS = [
  { id: 'metro', url: 'metro/index.html', hue: '#e5412d', name: 'البرمجة', page: 'مترو البرمجة', lang: 'Python', hi: 'print("أهلًا بيك")',
    text: '15 خط و76 محطة، من أول سؤال يعني إيه برمجة لحد الواجهات والباك إند والموبايل والذكاء الاصطناعي.', in: '76 محطة، ومكتبة فيها 4,075 بلاي ليست وفيديو وقناة' },
  { id: 'data', url: 'data/index.html', hue: '#c93f6d', name: 'تحليل البيانات', page: 'وردة البيانات', lang: 'SQL', hi: "SELECT 'أهلًا بيك' AS hi;",
    text: '12 مرحلة من Excel وSQL لحد Python وPower BI والمشاريع، والسؤال الواحد محلول بست أدوات قدام بعض.', in: '560 درس، حوالي 119 ساعة' },
  { id: 'problems', url: 'problems/index.html', hue: '#9a4fb5', name: 'البروبلم سولفينج', page: 'من الرمادي للأحمر', lang: 'C++', hi: 'cout << "Accepted";',
    text: '8 مراحل على رتب Codeforces: علامة كل فكرة في المسألة، والدرس اللي بيشرحها، ومسائل تثبّتها.', in: '48 موضوع و628 مسألة مختارة، وبنك فيه 9,949 مسألة' },
  { id: 'radar', url: 'radar/index.html', hue: '#2f8a74', name: 'الرادار', page: 'رادار البرمجة والداتا', lang: 'Git', hi: 'git pull  # هات الجديد',
    text: 'مين تتابعه عشر دقايق في اليوم علشان تفضل فاهم إيه الجديد في البرمجة والداتا والذكاء الاصطناعي.', in: '255 مصدر، وقايمة بعشرة تبدأ بيهم' },
  { id: 'german', code: 'de', url: 'de/index.html', hue: '#e3a92e', name: 'الألماني', page: 'الألماني', hi: 'Guten Tag', hiAr: 'نهارك سعيد',
    text: 'من A1 لـ C2، ومعاه مدرّب der وdie وdas وقطر بيرتّب الجملة قدامك.', in: '56 موضوع و149 درس مختار، و55 كورس كامل' },
  { id: 'french', code: 'fr', url: 'fr/index.html', hue: '#3b7fc4', name: 'الفرنساوي', page: 'الفرنساوي', hi: 'Bonjour', hiAr: 'صباح الخير',
    text: 'من A1 لـ C2، ومعاه مدرّب على الحروف اللي بتتكتب وما بتتنطقش.', in: '55 موضوع و136 درس مختار، و47 كورس كامل' },
  { id: 'spanish', code: 'es', url: 'es/index.html', hue: '#e2762f', name: 'الإسباني', page: 'الإسباني', hi: 'Hola', hiAr: 'أهلًا',
    text: 'من A1 لـ C2، ومعاه ميزان بيفرّق لك بين ser وestar.', in: '52 موضوع و133 درس مختار، و49 كورس كامل' },
  { id: 'italian', code: 'it', url: 'it/index.html', hue: '#3f9a5e', name: 'الإيطالي', page: 'الإيطالي', hi: 'Ciao', hiAr: 'أهلًا',
    text: 'من A1 لـ C2، ومعاه مكنة بتطلّع أداة أي كلمة: il ولا lo ولا l’.', in: '50 موضوع و144 درس مختار، و38 كورس كامل' },
  { id: 'chinese', code: 'zh', url: 'zh/index.html', hue: '#cf3a35', name: 'الصيني', page: 'الصيني', hi: '你好', hiAr: 'أهلًا، وبتتنطق نيهاو',
    text: 'من النغمات والبينين لحد HSK 9، ومعاه رسم الحروف خطوة بخطوة.', in: '48 موضوع و126 درس مختار، و49 كورس كامل' },
  { id: 'english', code: 'en', url: 'en/index.html', hue: '#3d5fa8', name: 'الإنجليزي', page: 'الإنجليزي', hi: 'Hello', hiAr: 'أهلًا',
    text: 'من A1 لـ C2 ولحد IELTS، ومعاه الاتناشر زمن على خط واحد.', in: '49 موضوع و141 درس مختار، و45 كورس كامل' }
];
