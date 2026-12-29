"""Türkiye'deki METAR istasyonları: kod -> (görünen ad, il)."""
ISTASYONLAR = {k: tuple(v.split("|")) for k, v in {
"LTAG":"Adana İncirlik|Adana","LTAF":"Adana Şakirpaşa|Adana","LTDB":"Çukurova|Adana","LTCP":"Adıyaman|Adıyaman",
"LTAH":"Afyonkarahisar|Afyonkarahisar","LTCO":"Ağrı|Ağrı","LTBT":"Akhisar|Manisa","LTAD":"Ankara Etimesgut|Ankara",
"LTAC":"Ankara Esenboğa|Ankara","LTAE":"Ankara Mürted|Ankara","LTAB":"Ankara Güvercinlik|Ankara","LTAI":"Antalya|Antalya",
"LTFG":"Gazipaşa-Alanya|Antalya","LTBD":"Aydın Çıldır|Aydın","LTBF":"Balıkesir|Balıkesir","LTFD":"Balıkesir Koca Seyit|Balıkesir",
"LTBG":"Bandırma|Balıkesir","LTCJ":"Batman|Batman","LTCU":"Bingöl|Bingöl","LTFE":"Milas-Bodrum|Muğla","LTBH":"Çanakkale|Çanakkale",
"LTCV":"Şırnak|Şırnak","LTBU":"Çorlu|Tekirdağ","LTBS":"Dalaman|Muğla","LTAY":"Denizli Çardak|Denizli","LTCC":"Diyarbakır|Diyarbakır",
"LTCA":"Elazığ|Elazığ","LTCD":"Erzincan|Erzincan","LTCE":"Erzurum|Erzurum","LTBI":"Eskişehir|Eskişehir",
"LTBY":"Eskişehir Hasan Polatkan|Eskişehir","LTAJ":"Gaziantep|Gaziantep","LTFK":"Gökçeada|Çanakkale","LTCW":"Yüksekova|Hakkâri",
"LTDA":"Hatay|Hatay","LTCT":"Iğdır|Iğdır","LTFC":"Isparta|Isparta","LTFM":"İstanbul|İstanbul","LTBA":"İstanbul Atatürk|İstanbul",
"LTFJ":"Sabiha Gökçen|İstanbul","LTBJ":"İzmir Adnan Menderes|İzmir","LTBL":"İzmir Çiğli|İzmir","LTFA":"İzmir Kaklıç|İzmir",
"LTFB":"Selçuk-Efes|İzmir","LTCN":"Kahramanmaraş|Kahramanmaraş","LTCF":"Kars|Kars","LTAL":"Kastamonu|Kastamonu",
"LTAU":"Kayseri|Kayseri","LTAN":"Konya|Konya","LTAT":"Malatya|Malatya","LTCR":"Mardin|Mardin","LTAP":"Amasya Merzifon|Amasya",
"LTCK":"Muş|Muş","LTAZ":"Nevşehir Kapadokya|Nevşehir","LTCB":"Ordu-Giresun|Ordu","LTFO":"Rize-Artvin|Rize",
"LTFH":"Samsun Çarşamba|Samsun","LTCS":"Şanlıurfa GAP|Şanlıurfa","LTCL":"Siirt|Siirt","LTCM":"Sinop|Sinop","LTAR":"Sivas|Sivas",
"LTAV":"Sivrihisar|Eskişehir","LTAW":"Tokat|Tokat","LTBQ":"Cengiz Topel|Kocaeli","LTCG":"Trabzon|Trabzon","LTBO":"Uşak|Uşak",
"LTCI":"Van|Van","LTBR":"Bursa Yenişehir|Bursa","LTAS":"Zonguldak Çaycuma|Zonguldak",
}.items()}

# Kaynaktaki konumu veya yüksekliği hatalı istasyonlar: (enlem, boylam, yükseklik m)
DUZELTME = {
    "LTCV": (37.3647, 42.0582, 624), "LTCN": (37.5388, 36.9535, 525), "LTCR": (37.2233, 40.6317, 529),
    "LTAR": (39.8138, 36.9035, 1598), "LTAW": (40.3200, 36.3700, 558), "LTAS": (41.5064, 32.0886, 12), "LTCD": (39.7102, 39.5270, 1156),
}

def duzelt(s):
    if s["id"] in DUZELTME: s["latitude"], s["longitude"], s["elevation"] = DUZELTME[s["id"]]
    return s
