// Sohbet süzgeci: kaba söz, tehdit, cinsel içerik, reklam ve kişisel bilgi içeren yazı hiç gitmez.
// Hem gönderirken hem gösterirken çalışır. Bağlam anlamaz: şikâyet ve gizleme bu yüzden ayrıca vardır.
const kucuk = s => s.toLocaleLowerCase('tr'), HARF = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '€': 'e' }
const E = '[a-zçğıöşü]*'
// Sözcüğün tamamına bakılır; "götür", "sıçra", "siklon", "eksiktir", "sikke" gibi masum sözcükler dışarıda kalır. Çift harfler teke indirilmiş yazılır.
const tam = l => new RegExp('^(' + l.join('|') + ')$')
const KABA = tam([
  // cinsel organ ve cinsel argo
  `am[ıi]na(ko${E}|s${E}|k${E})?`, 'am[ıi]n([ıi]|[ıi]n|da|dan|[ıi]za|[ıi]z[ıi])', 'am[ıi]m[ıi]?', `am[cj][ıiu][kğg]${E}`, 'am[kq]' + E, 'amsala[kgğ]' + E, 'amug' + E, 'am[gğ]uard',
  `sik(?!l|h|a(?!y[ıi]m)|ma|[ıi]nt|[ıi]c[ıi]|[ıi]l[dm]|[ıi]s[ıi]?[tkl]|e$)${E}`, 's[ıi][kg]t[ıi]r(git|in|lan|ol|[ıi]n[ıi]z)?(?<!^s[ıi]kt[ıi]r[ıi]n[ıi]z)(?<!^sıktır)', `has+[ıi]kt[ıi]r${E}`, 'has(it)?ir' + E, 'hasti?r' + E, 'bisiktir' + E,
  `yara[kğ](?!a$)${E}`, 'yarag[ıi]' + E, 'dalyara[kgğ]' + E, `göt(?!ür|eb)${E}`, 'got(u|le|lu|ver|o[sş]|ten)' + E, `[td]a[sş][şs]?a[kğ]${E}`, 'çük(ü|üm|ün|üne|ünü|ler)?', 'penis(?!il)' + E, 'va[gj]in' + E, 'vajen', 'vulva', '[kc]l[ıi]toris' + E, 'testis' + E, 'malafat' + E, 'zeker', 'dılak', 'bızır', 'kuku(su|m|n)?', 'pipi(si|m|n|ni)?', 'popo(su|m|n|sunu|nu)?', `kıç(?!tank)${E}`, 'meme(n|m|si|sini|ler' + E + ')?',
  'domal(?!an[ıi]?$)' + E, 'sakso(cu|ya|yu|su)?', 'anal', 'sevi[sş](m|t|i|e|ş)' + E, 'mast[uü]rb' + E, 'orgazm' + E, 'ereksiyon' + E, 'sperm(?!a[sç])' + E, 'dildo' + E, 'vibratör' + E, 'abazan' + E, 'döl(ü|ler|lerin|lerini)?', '[ıi]cine?bosal' + E, 'sokay[ıi]m', 'sokim', 'sokuk',
  // kişiye söven sözler
  'oç((lar|su|ta|u|lu)' + E + '|a)?', `or[ou][sş][pb][uüıio]${E}`, 'piç' + E, 'pics[iı]n', 'pi[cç]l(er|i[kgğ])' + E, '[iı][bp]ne' + E, `kah[pb]e${E}`, `kanc[ıi][kgğ]${E}`, `pezev[ea]n[kgğ]${E}`, `gavat${E}`, 'kavat(?!a$)' + E, 'godo[sş](lar)?', 'deyus' + E, 'dümbü[kğ]' + E, `kaltak${E}`, 'kalta[gğ]' + E, 'sürtü[kğ]' + E, 'surtuk', 'fah[iı][sş]e' + E, 'keva[sş]e' + E, 'şıl[ıi][kğ]' + E, '[sş][ıi]rf[ıi]nt[ıi]' + E, 'yosma(lar)?', 'aşüfte' + E, 'kerhane' + E, 'genelev' + E, 'pu[şs]t(?!ül|ul)' + E, 'yav[şs]a[kğ]' + E, 'nono[sş]' + E, 'kulampara', 'o[gğ]lanc[ıi]', 'lez[bz]?o' + E, 'lavu[kğ]' + E,
  `[şs]erefs[iı]z${E}`, 'haysiyetsiz' + E, 'namu[sş]+uz' + E, 'soysuz' + E, 'ahlaks[ıi]z' + E, 'ger[iı]zekal[ıi]' + E, 'sala[kğ]' + E, 'aptal' + E, 'ahma[kğ]' + E, 'dangala[kğ]' + E, 'embesil' + E, 'andaval' + E, 'avanak' + E, 'beyinsiz' + E, 'moron(lar|sun)?', 'hödü[kğ]' + E, 'hıyar(to|a[ğg]as[ıi])' + E, 'e[sş]o[gğ]l[ue]' + E, 'e[sş]ole[sş]e[kğ]', 'malsın', '[uü]?lan', 'ulen', 'kıro(lar)?', 'geber(?!it)' + E, 'defol(un|up)?', 'zıkım' + E,
  // dışkı argosu
  'bok(?!s|e)' + E, 'boksun(uz)?', `s[ıi]ç(?!r|an)${E}`, 'sict[ıi]' + E, 'sic(ar[ıi]m|ars|ay[ıi]m|ma|mi[sş])' + E, 'osur' + E,
  // bitişik söylenenler ve yabancı küfürler
  'anan[ıi](z[ıi])?', 'anan[ıi]s' + E, 'avrad[ıi]n[ıi]' + E, 'kodu(m|ğum|gum|um)un' + E, 'koydu[ğg]umun' + E, '(mother)?f(uc?|c)k(er|ers|ing|in|ed|of|you|u)?', '(bul)?shit' + E, 'b[iı]a?tch' + E, 'bi[aç]?tc', 'puss?y', 'cunt' + E, 'as+hole' + E, 'dick(s|head)?', 'cock(s|sucker)?', 'whore' + E, 'slut' + E, 'bastard' + E, 'boobs', 'bobs', 'tits', 'cum', 'wtf', 'stfu', 'kurwa', 'cyka', 'blyat', 'schei[sß]+e' + E, 'fotze' + E, 'arschloch', 'hurensohn' + E, 'schlampe' + E, 'putain', 'puta'])
// Yalnız olduğu gibi yazılınca bakılır (rakam harfe çevrilmez): "5km", "4m", "0c" gibi ölçüler takılmasın. Çift harf korunur: "yaram" masum, "yarram" değil.
const KISA = tam(['am', 'amı', 'aq+', 'awk', 'mk', 'mq', 'oc', 'skt[ıi]?r' + E, 'siktr' + E, 'sk[ei]r[ıi]m', 'skey[ıi]m', 'sk[ıi]?m', 'sikko', 'hsktr', 'or[ou]?sp[uı]?', 'pzvn?k', 'p[ie]zvnk', 'yar+k', 'yr+k', 'yarra(m|k|ğ|n|s|ı|y)?' + E, 'gtvr?n?', 'amc[kğ]' + E, 'amna(k|ko|s)?' + E, 'dallama' + E, 'şıll[ıi][kğ]' + E, 'nigg(er|a)s?', 'faggots?', 'bzr'])
const BENZER = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', к: 'k', м: 'm', т: 't', α: 'a', ο: 'o', ι: 'i', κ: 'k', τ: 't', â: 'a', á: 'a', à: 'a', ä: 'a', ã: 'a', å: 'a', î: 'i', í: 'i', ì: 'i', ï: 'i', é: 'e', è: 'e', ê: 'e', ë: 'e', ó: 'o', ò: 'o', ô: 'ö', õ: 'o', ú: 'u', ù: 'u', û: 'u' } // başka alfabeden ya da şapkalı harfle gizlenen yazı
const teke = w => w.replace(/(.)\1+/g, '$1'), cevir = w => /\p{L}/u.test(w) ? [...w].map(c => HARF[c] ?? c).join('') : w
const kaba = w => {
  const k = [...kucuk(w.normalize('NFKC')).normalize('NFC')].map(c => BENZER[c] ?? c).join('').replace(/^!+|!+$/g, ''); if (/^sikke(?!y|r)|^sikkim$/.test(k)) return false
  const kq = k.replace(/q/g, 'k').replace(/w/g, 'v'), sonsuz = k.replace(/(?<=\p{L}{3})\d+$/u, '')
  return KISA.test(k) || KISA.test(k.replace(/(.)\1{2,}/g, '$1')) || [k, cevir(k), kq, cevir(kq), sonsuz].some(x => KABA.test(teke(x)))
}
// Tek tek masum, yan yana kaba olanlar
const OBEK = [/geri\s+zek[aâ]l[ıi]\p{L}*/giu, /(?<!\p{L})mal\s+(m[ıi]s[ıi]n|herif|değneği)\p{L}*/giu, /(?<!\p{L})[iı]t\s+o[ğg]lu(\s+[iı]t)?(?!\p{L})/giu, /(?<!\p{L})e[şs]+e[kğg]\s+(o[ğg]lu|herif)\p{L}*(\s+e[şs]+ek)?/giu, /(?<!\p{L})(hayvan|öküz|köpek)\s+herif\p{L}*/giu, /(?<!\p{L})kaşar\s+(karı|kız|orospu)\p{L}*/giu, /(?<!\p{L})s[ıi]kt[ıi]r\s+(git|lan|ol)(?!\p{L})/giu, /(?<!\p{L})pic\s+(kurusu|herif)\p{L}*/giu, /(?<!\p{L})(eb|sülal)en[ıi](n|zi|zin)?\s+(am|ör|s[iı]k|g[öo]t)\p{L}*/giu, /(?<![\d.,])31\s*[çc]ek(ti|iyo|en|er|me|sen|ece)\p{L}*/giu, /(?<!\p{L})(or\s*os\s*pu|sik\s*t[iı]r|pe\s*ze\s*venk|yar\s*rak|am\s*c[ıi]k|oro\s*spu)(?!\p{L})/giu,
  /(?<!\p{L})(s\*+[kg]|g\*+t|p\*+[çc]|s\*+k\p{L}+|s\*+\p{L}*t[iı]r\p{L}*|a\*+(k|q|ına|ina|na)|am\*+(k|na)|or\*+s?pu|y\*+(rak|rrak|ak|k)|i\*+ne|b\*+k)(?!\p{L})/giu] // s*k gibi yıldızla gizlenenler
const yildiz = w => { const l = [...w]; return l[0] + '*'.repeat(Math.max(2, l.length - 1)) }
const ENGEL = [
  ['kriz', /intihar\s+ed(ece|iyor|er)|kendimi\s+(öldür|as(aca|ar)|kes(ece|er))|yaşamak\s+istemiyorum/],
  ['tehdit', /(^|\s)(seni|sizi|onu|hepinizi|sana|size)\s(.{0,24}\s)?(öldür(ür|ece|me)|gebert|vuraca|keser(im|iz)|kesece|döver(im|iz)|dövece|yakar(ım|ız)|tecavüz)/],
  ['cinsel', /(^|[^a-zçğıöşü])(porn|seks(?!en|ek|iyon|tant)|sex|nudes?(?![a-z])|es[ck]ort|tecavüz|sikiş|pedofil|hentai|milf(?![a-z])|xnxx|xvideo|xhamster|onlyfans|grup\s*seks|escort)/],
  ['nefret', /[a-zçğıöşü]+\s+(dölü|piçi|piçleri)([^a-zçğıöşü]|$)/],
  ['reklam', /(^|[^a-zçğıöşü])(casino|bahis|slot\s*oyun|deneme\s+bonusu|kaçak\s+iddaa|evden\s+para\s+kazan|takipçi\s+(satın|hile)|kripto\s+sinyal)/],
  ['bag', /https?:|www\s*\.|t\.me\/|wa\.me\/|[a-z0-9-]\.(com|net|org|info|xyz|io|link|site|shop|online|app|co|tr)([^a-zçğıöşü]|$)|\b[a-z0-9-]+\s+(nokta|dot)\s+(com|net|org)|(^|\s)@[a-z0-9_.]{3,}|[a-z0-9._%+-]+@[a-z0-9-]+\./],
  ['kisisel', /(?<!\d)(\+?90|0)?[\s.-]*\(?5\d{2}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}(?!\d)|(?<!\d)0[\s.-]*\(?[234]\d{2}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}(?!\d)|\d{10,}|tr\d{2}[\s\d]{16,}|(sokak|sokağı|sk\.|cadde(si)?|cad\.|mahallesi|mah\.|apartmanı|apt\.)[^.]{0,30}(no|numara|daire|kapı|kat)\s*[:.]?\s*\d/]
]
export const SOZ = { kaba: 'Kaba söz içeren mesaj gönderilemiyor.', kriz: 'Zor bir an yaşanıyorsa 112 günün her saati açık. Yakındaki birine haber vermek de iyi gelir.', tehdit: 'Tehdit içeren mesaj gönderilemiyor.', cinsel: 'Cinsel içerikli mesaj gönderilemiyor.', nefret: 'Nefret içeren mesaj gönderilemiyor.', reklam: 'Reklam ve bahis mesajı gönderilemiyor.', bag: 'Bağlantı, kullanıcı adı ve e-posta paylaşılamıyor.', kisisel: 'Telefon, kimlik, hesap ve adres bilgisi paylaşılamıyor.' }
function tara(m, f) { // her kaba sözü f'nin verdiği yazıyla değiştirir
  m = m.replace(/(?<![\p{L}\d])\p{L}(?:[\s.\-_*\/|+~,:;'’]+\p{L}(?![\p{L}\d])){1,}/gu, w => { const b = w.replace(/[^\p{L}]/gu, ''); return (b.length > 2 ? kaba(b) : /^(oç|aq)$/i.test(b) && !/^o\s/i.test(w)) ? f(w) : w }) // s i k t i r, a.m.k
  for (const r of OBEK) m = m.replace(r, w => f(w))
  return m.replace(/[\p{L}\d@$!€]+(?:[.\-_*]+[\p{L}\d@$!€]+)*/gu, (w, yer, hep) => {
    const once = hep.slice(0, yer), sonra = hep.slice(yer + w.length), k = kucuk(w)
    if (k === 'am' && /\d\s*$/.test(once) || k === 'sik' && (/^\s+sik(?!\p{L})/iu.test(sonra) || /(^|[^\p{L}])sik\s+$/iu.test(once)) || k === 'ulan' && /^\s+bat/i.test(sonra) || k === 'siki' && /^\s+g[iı]y/i.test(sonra)) return w // 10 am; Türkçe harfsiz "sik sik yagiyor", "siki giyin"
    const b = w.replace(/[.\-_*]/g, ''); if (b !== w && (b.length > 2 || /^(oç|aq)$/i.test(b)) && kaba(b)) return f(w); return w.replace(/[\p{L}\d@$!€]+/gu, p => kaba(p) ? f(p) : p)
  })
}
const arin = s => String(s ?? '').normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u00ad]/g, '').replace(/[\u0300-\u036f]{2,}/g, '')
export function ayikla(s) { // yazarken: biten kaba sözcükleri siler. Sondaki "sik" bekletilir, "sik sik" olabilir
  let n = 0; const m = tara(arin(s), w => /^sik$/i.test(w) && /(^|[^\p{L}])sik\s*$/iu.test(s) ? w : (n++, '')); return n ? m.replace(/ {2,}/g, ' ').replace(/^\s+/, '') : s
}
export function suz(ham) { // { m: gösterilecek yazı, kaba: kaba söz var mı, engel: gitmeme nedeni }
  let m = arin(ham).replace(/(.)\1{4,}/gu, '$1$1$1'), var1 = false
  const k = kucuk(m), engel = ENGEL.find(([, r]) => r.test(k))?.[0] ?? ''
  m = tara(m, w => { var1 = true; return yildiz(w) })
  const h = m.match(/\p{L}/gu) ?? []; if (h.length > 11 && h.filter(c => c !== kucuk(c)).length / h.length > .8) { m = kucuk(m); m = m.charAt(0).toLocaleUpperCase('tr') + m.slice(1) } // bağıran yazı küçültülür
  return { m, kaba: var1, engel }
}
export const neden = s => { const x = suz(s); return x.engel || (x.kaba ? 'kaba' : '') } // boşsa yazı gidebilir
export const temizMi = s => !neden(s)
