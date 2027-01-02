"""Writes the questions of Ten Balls: python3 ten.py <folder of Cricsheet IPL matches>.

Every new question comes from the ball-by-ball data, and a question that two answers would fit is left out.
The older questions keep their words and answers. They only get a level here, and the easy ones get names to tap."""
import itertools, json, os, random, re, sys
from collections import Counter, defaultdict
from matches import Totals, side

HERE = os.path.dirname(os.path.abspath(__file__)); GAMES = os.path.join(HERE, "../../src/games")
N = json.load(open(os.path.join(HERE, "names.json")))
T = Totals(sys.argv[1]); R = random.Random(11)
EASY, MEDIUM, INSANE = "easy", "medium", "insane"
STARS = """Virat Kohli;Rohit Sharma;MS Dhoni;Shikhar Dhawan;David Warner;KL Rahul;Suresh Raina;AB de Villiers;Chris Gayle;Sanju Samson;Jos Buttler;Shubman Gill;Rishabh Pant;Hardik Pandya;Ravindra Jadeja;Jasprit Bumrah;R Ashwin;Yuzvendra Chahal;Sunil Narine;Andre Russell;Kieron Pollard;Dwayne Bravo;Lasith Malinga;Rashid Khan;Bhuvneshwar Kumar;Shane Watson;Glenn Maxwell;Yuvraj Singh;Virender Sehwag;Sachin Tendulkar;Gautam Gambhir;Brendon McCullum;Adam Gilchrist;Suryakumar Yadav;Shreyas Iyer;Yashasvi Jaiswal;Travis Head;Heinrich Klaasen;Abhishek Sharma;Ruturaj Gaikwad;Faf du Plessis;Pat Cummins;Mitchell Starc;Trent Boult;Ben Stokes;Steve Smith;Mohammed Shami;Mohammed Siraj;Arshdeep Singh;Harbhajan Singh;Zaheer Khan;Shane Warne;Dinesh Karthik;Vaibhav Sooryavanshi;Ishan Kishan;Quinton de Kock;Nicholas Pooran;Kagiso Rabada;Jofra Archer;Ajinkya Rahane;Rinku Singh;Kuldeep Yadav;Axar Patel;Kane Williamson;Sai Sudharsan;Matthew Hayden;Anil Kumble;Yusuf Pathan;Irfan Pathan;Rahul Dravid;Ricky Ponting;Sourav Ganguly;Shivam Dube;Krunal Pandya;Varun Chakaravarthy;Rajat Patidar;Phil Salt;Mitchell Marsh""".split(";")
assert all(s in N.values() for s in STARS), [s for s in STARS if s not in N.values()]
KNOWN = [p for p in T.played if p in N]
name = N.__getitem__
fame = {p: T.runs[p] + 22 * T.wickets[p] + 4 * T.played[p] for p in KNOWN}
star = {p for p in KNOWN if name(p) in STARS}
level_of = lambda p: EASY if p in star else MEDIUM if fame[p] >= 2400 else INSANE if fame[p] >= 700 else None
CITY = {"Chennai Super Kings": "Chennai", "Mumbai Indians": "Mumbai", "Royal Challengers Bangalore": "Bangalore", "Royal Challengers Bengaluru": "Bengaluru", "Kolkata Knight Riders": "Kolkata", "Delhi Daredevils": "Delhi", "Delhi Capitals": "Delhi", "Kings XI Punjab": "Punjab", "Punjab Kings": "Punjab", "Rajasthan Royals": "Rajasthan", "Sunrisers Hyderabad": "Hyderabad", "Deccan Chargers": "Deccan", "Gujarat Lions": "the Gujarat Lions", "Gujarat Titans": "the Gujarat Titans", "Pune Warriors": "Pune", "Rising Pune Supergiant": "Pune", "Rising Pune Supergiants": "Pune", "Lucknow Super Giants": "Lucknow", "Kochi Tuskers Kerala": "Kochi"}
cap = lambda text: text[0].upper() + text[1:]
num = lambda n: f"{n:,}"
many = lambda n, one, more=None: f"{num(n)} {one if n == 1 else more or one + 's'}"
when = lambda x: f"in the {x['year']} final" if x["stage"] == "Final" else f"in the {x['year']} playoffs" if x["stage"] else f"in {x['year']}"
pick = lambda pool, n: R.sample(sorted(pool), n)
mixed = lambda items: R.sample(list(items), len(items))
made = defaultdict(list)


def add(kind, level, ask, answer, fact="", options=None, **more):
    made[kind, level].append(dict(kind=kind, level=level, ask=ask, answers=[answer], **({"fact": fact} if fact else {}), **({"options": options} if options else {}), **more))


def choose(found, most=18, same=1):
    """A mixed few of the questions found, with no player the answer more than "same" times."""
    used, kept = Counter(), []
    for make, who in mixed(found):
        if len(kept) < most and used[who] < same: used[who] += 1; kept.append(make)
    for make in kept: make()


def tap(answer, pool, n=3): return mixed([answer, *pick({x for x in pool if x != answer}, n)])
sums = lambda p: ", ".join([many(T.played[p], "IPL match", "IPL matches")] + [many(T.runs[p], "run")] * (T.runs[p] >= 100) + [many(T.wickets[p], "wicket")] * (T.wickets[p] >= 5))
LEVELS = (EASY, MEDIUM, INSANE)
bowls = lambda p: 22 * T.wickets[p] > T.runs[p]


def nearest(pool, near, most=6):
    """The players who are closest to right, so that no option can be ruled out at a glance."""
    return {name(q) for q in sorted(mixed(sorted(pool)), key=near, reverse=True)[:most]}


def mates(p, team, year, but=()):
    """The team's other batters: first those who made the most runs that season, and then those of the seasons around it."""
    pool = {q for q in KNOWN if q != p and name(q) not in but and not bowls(q) and any(side(t) == side(team) for t, *_ in T.stints[q])}
    then = lambda q: team in T.season_teams.get((q, year), ())
    away = lambda q: min(max(a - year, year - b, 0) for t, a, b in T.stints[q] if side(t) == side(team))
    return nearest(pool, lambda q: (then(q), T.season_runs[q, year] if then(q) else -away(q)), 5)

# Follow the Teams
years = lambda a, b: str(a) if a == b else f"{a}–{b}"
path = {p: tuple((t, years(a, b)) for t, a, b in s) for p, s in T.stints.items()}
alike = Counter(path.values()); shape = {p: tuple(side(t) for t, _ in s) for p, s in path.items()}
for level in LEVELS:
    found = []
    for p in KNOWN:
        if level_of(p) != level or alike[path[p]] > 1 or not (2 if level == EASY else 3) <= len(path[p]) <= (4 if level == EASY else 5): continue
        def make(p=p, level=level):
            others = nearest({q for q in KNOWN if level_of(q) in (EASY, MEDIUM) and set(shape[q]) != set(shape[p])}, lambda q: (len(set(shape[q]) & set(shape[p])), q in star))
            add("trail", level, "Who played for these IPL teams, in this order?", name(p), sums(p) + ".", tap(name(p), others) if level == EASY else None, trail=[list(x) for x in path[p]])
        found.append((make, p))
    choose(found)

# Who Am I?
FROM = {"India": "Virat Kohli;Rohit Sharma;MS Dhoni;Shikhar Dhawan;KL Rahul;Suresh Raina;Sanju Samson;Shubman Gill;Rishabh Pant;Hardik Pandya;Ravindra Jadeja;Jasprit Bumrah;R Ashwin;Yuzvendra Chahal;Bhuvneshwar Kumar;Yuvraj Singh;Virender Sehwag;Sachin Tendulkar;Gautam Gambhir;Suryakumar Yadav;Shreyas Iyer;Yashasvi Jaiswal;Ruturaj Gaikwad;Mohammed Shami;Dinesh Karthik;Harbhajan Singh;Ajinkya Rahane;Yusuf Pathan;Robin Uthappa;Ambati Rayudu;Parthiv Patel;Piyush Chawla;Amit Mishra;Sandeep Sharma;Harshal Patel;Umesh Yadav;Mohit Sharma;Ashish Nehra;Manish Pandey;Murali Vijay;Nitish Rana;Rahul Tripathi;Mayank Agarwal;Prithvi Shaw;Jaydev Unadkat;Shardul Thakur;Deepak Chahar;Washington Sundar;Stuart Binny;Pragyan Ojha;Vinay Kumar;Praveen Kumar;Ashok Dinda;Karn Sharma;Dhawal Kulkarni;Munaf Patel;Manoj Tiwary;Saurabh Tiwary;Kedar Jadhav;Siddharth Trivedi;Shahbaz Nadeem;Rajat Bhatia;L Balaji;Naman Ojha;Irfan Pathan",
        "Australia": "David Warner;Shane Watson;Glenn Maxwell;Adam Gilchrist;Travis Head;Aaron Finch;Michael Hussey;James Faulkner;Marcus Stoinis;Mitchell Johnson;Nathan Coulter-Nile;Shaun Marsh;George Bailey;David Hussey;Brad Hodge;Andrew Tye;Josh Hazlewood;Dan Christian;Moises Henriques;Ben Cutting;Cameron White;Dirk Nannes;Ryan Harris;Doug Bollinger",
        "South Africa": "AB de Villiers;Faf du Plessis;Quinton de Kock;Kagiso Rabada;David Miller;Jacques Kallis;JP Duminy;Dale Steyn;Morne Morkel;Albie Morkel;Chris Morris;Imran Tahir;Anrich Nortje;Aiden Markram;Graeme Smith;Herschelle Gibbs;Wayne Parnell;Johan Botha",
        "West Indies": "Chris Gayle;Sunil Narine;Andre Russell;Kieron Pollard;Dwayne Bravo;Nicholas Pooran;Dwayne Smith;Jason Holder;Shimron Hetmyer;Lendl Simmons;Kevon Cooper;Evin Lewis;Alzarri Joseph", "England": "Jos Buttler;Ben Stokes;Jofra Archer;Sam Curran;Jonny Bairstow;Moeen Ali;Kevin Pietersen;Eoin Morgan;Chris Jordan;Liam Livingstone;Jason Roy;Phil Salt",
        "New Zealand": "Brendon McCullum;Trent Boult;Kane Williamson;Mitchell McClenaghan;Lockie Ferguson;Ross Taylor;Devon Conway;Mitchell Santner;Tim Southee;Jesse Ryder", "Sri Lanka": "Lasith Malinga;Mahela Jayawardene;Kumar Sangakkara;Muttiah Muralitharan;Thisara Perera;Sanath Jayasuriya;Wanindu Hasaranga;Angelo Mathews;Tillakaratne Dilshan;Farveez Maharoof", "Afghanistan": "Rashid Khan;Mujeeb Ur Rahman;Noor Ahmad", "Bangladesh": "Shakib Al Hasan;Mustafizur Rahman"}
country = {who: land for land, all_ in FROM.items() for who in all_.split(";")}
top_score = {}; top_spell = {}
for x in T.innings:
    if x["p"] not in top_score or (x["runs"], not x["out"]) > (top_score[x["p"]]["runs"], not top_score[x["p"]]["out"]): top_score[x["p"]] = x
for x in T.spells:
    if x["p"] not in top_spell or (x["wickets"], -x["runs"]) > (top_spell[x["p"]]["wickets"], -top_spell[x["p"]]["runs"]): top_spell[x["p"]] = x
runs_text = lambda x: f"{x['runs']}{'' if x['out'] else ' not out'}"
join = lambda items: items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1]
for level in LEVELS:
    found = []
    for p in KNOWN:
        if level_of(p) != level or name(p) not in country: continue
        def make(p=p, level=level):
            ball = bowls(p); b = top_spell[p] if ball else top_score[p]
            teams = list(dict.fromkeys(CITY[t] for t, *_ in T.stints[p]))
            clues = [f"My IPL numbers: {many(T.played[p], 'match', 'matches')} and {many(T.wickets[p], 'wicket') if ball else many(T.runs[p], 'run')}.",
                     f"My best {'bowling' if ball else 'score'} is {str(b['wickets']) + ' for ' + str(b['runs']) if ball else runs_text(b)}, against {CITY[b['other']]} {when(b)}.",
                     f"I am from {'the West Indies' if country[name(p)] == 'West Indies' else country[name(p)]}, and I first played in the IPL in {T.stints[p][0][1]}.",
                     f"I played for {join(teams)}." if len(teams) > 1 else f"I have only ever played for {teams[0]}."]
            pool = {q for q in KNOWN if level_of(q) in (EASY, MEDIUM) and set(shape[q]) != set(shape[p]) and bowls(q) == ball and set(shape[q]) & set(shape[p])}
            others = nearest(pool, lambda q: (country.get(name(q)) == country[name(p)], len(set(shape[q]) & set(shape[p])), q in star))
            add("clues", level, "Which player is talking?", name(p), "", tap(name(p), others) if level == EASY else None, clues=clues)
        found.append((make, p))
    choose(found)

# Famous Knocks, and a few famous spells
one_of = Counter((x["runs"], x["out"], x["team"], x["other"], x["year"], x["stage"]) for x in T.innings)
spell_of = Counter((x["wickets"], x["runs"], x["team"], x["other"], x["year"], x["stage"]) for x in T.spells)
found = defaultdict(list)
for x in T.innings:
    p = x["p"]
    if p not in N or one_of[x["runs"], x["out"], x["team"], x["other"], x["year"], x["stage"]] > 1: continue
    final = x["stage"] == "Final"
    if not (x["runs"] >= 100 or (final and x["runs"] >= 50)): continue
    level = EASY if p in star and (x["runs"] >= 115 or final) and x["year"] >= 2012 else MEDIUM if p in star or fame[p] >= 2000 else INSANE
    if level == MEDIUM and x["year"] < 2013: level = INSANE
    def make(x=x, p=p, level=level):
        add("innings", level, f"Who hit {runs_text(x)} for {CITY[x['team']]} against {CITY[x['other']]} {when(x)}?", name(p), f"It took {many(x['balls'], 'ball')}, with {many(x['fours'], 'four')} and {many(x['sixes'], 'six', 'sixes')}.", tap(name(p), mates(p, x["team"], x["year"])) if level == EASY else None)
    found[level].append((make, p))
for x in T.spells:
    p = x["p"]
    if p not in N or x["wickets"] < 5 or spell_of[x["wickets"], x["runs"], x["team"], x["other"], x["year"], x["stage"]] > 1: continue
    level = MEDIUM if p in star and x["year"] >= 2013 else INSANE
    def make(x=x, p=p, level=level): add("innings", level, f"Who took {x['wickets']} wickets for {x['runs']} runs for {CITY[x['team']]} against {CITY[x['other']]} {when(x)}?", name(p), sums(p) + ".")
    found[level].append((make, p))
for level in LEVELS: choose(found[level], 20)

# Missing Name
found = defaultdict(list)
for c in T.cards:
    rows = [r for r in c["rows"][:5]]
    if not all(p in N for p, *_ in rows) or len(rows) < 4 or not (c["total"] >= 225 or (c["stage"] == "Final" and c["total"] >= 140)): continue
    final = c["stage"] == "Final"
    for gap in rows:
        p = gap[0]
        if gap[1] < 30: continue
        level = EASY if p in star and c["year"] >= 2015 else MEDIUM if level_of(p) in (EASY, MEDIUM) else INSANE
        if level == MEDIUM and c["year"] < 2013: level = INSANE
        def make(c=c, rows=rows, p=p, level=level, final=final):
            won = c["outcome"].get("winner"); by = c["outcome"].get("by", {})
            fact = f"{cap(CITY[won])} won by {many(*(by['runs'], 'run') if 'runs' in by else (by['wickets'], 'wicket'))}." if won and by else ""
            add("card", level, "Whose name is missing?", name(p), fact, tap(name(p), mates(p, c["team"], c["year"], {name(q) for q, *_ in rows})) if level == EASY else None,
                card=dict(title=f"{c['team']} {c['total']}{'' if c['down'] == 10 else '–' + str(c['down'])} v {c['other']}, {c['year']}{' final' if final else ''}", rows=[["" if q == p else name(q), f"{r}{'' if o else '*'}", str(b)] for q, r, b, o in rows]))
        found[level].append((make, p))
for level in LEVELS: choose(found[level])

# Who Got Who?
found = defaultdict(list)
for who, other, ask, told in ((0, 1, "Which bowler has got {} out the most times in the IPL?", "{} did it {} times."), (1, 0, "Which batter has {} got out the most times in the IPL?", "It happened to {} {} times.")):
    table = defaultdict(Counter)
    for pair, n in T.duels.items(): table[pair[who]][pair[other]] = n
    for p, row in table.items():
        top = row.most_common(5)
        if p not in N or len(top) < 5 or top[0][1] == top[1][1] or top[0][1] < 4 or top[0][0] not in N: continue
        q, n = top[0]
        level = EASY if p in star and q in star and n >= 5 else MEDIUM if level_of(p) in (EASY, MEDIUM) and n >= 5 and level_of(q) != None else INSANE if level_of(p) in (EASY, MEDIUM) and level_of(q) in (EASY, MEDIUM) else None
        rest = [name(x) for x, _ in row.most_common(15)[1:] if x in N and bowls(x) == (who == 0)][:3]
        if not level or len(rest) < 3: continue
        def make(p=p, q=q, n=n, level=level, rest=rest, ask=ask, told=told): add("rival", level, ask.format(name(p)), name(q), told.format(name(q), n), None if level == INSANE else mixed([name(q), *rest]))
        found[level].append((make, q))
for level in LEVELS: choose(found[level], 18, 2)

# Odd One Out
NOW = ["Chennai Super Kings", "Mumbai Indians", "Royal Challengers Bengaluru", "Kolkata Knight Riders", "Delhi Capitals", "Punjab Kings", "Rajasthan Royals", "Sunrisers Hyderabad", "Gujarat Titans", "Lucknow Super Giants"]
squads = {t: [p for p in KNOWN if t in shape[p]] for t in NOW}
stay = lambda p, t: sum(b - a + 1 for x, a, b in T.stints[p] if side(x) == t)
for level in LEVELS:
    right = lambda p: p in star if level == EASY else level_of(p) in (EASY, MEDIUM)
    for n in range(14):
        team = NOW[n % (4 if level == EASY else 10)]
        inside = [p for p in squads[team] if right(p) and (level != INSANE or stay(p, team) <= 2) and (level != EASY or stay(p, team) >= 3)]
        outside = [p for p in KNOWN if right(p) and team not in shape[p] and (level == EASY or len(set(shape[p])) >= 3) and not any(name(p) in q["answers"] for l in LEVELS for q in made["odd", l])]
        if len(inside) < 3: continue
        middle = lambda p: (T.stints[p][0][1] + T.stints[p][-1][2]) / 2
        three = R.sample(inside, 3); when_ = sum(map(middle, three)) / 3
        odd = R.choice(sorted(outside, key=lambda p: abs(middle(p) - when_))[:5])
        add("odd", level, f"Three of them have played for {team} in the IPL. Who hasn’t?", name(odd), f"{name(odd)} played for {join(list(dict.fromkeys(CITY[t] for t, *_ in T.stints[odd])))}.", mixed([name(p) for p in (odd, *three)]))
hundreds = Counter(x["p"] for x in T.innings if x["runs"] >= 100); fives = Counter(x["p"] for x in T.spells if x["wickets"] >= 5)
for level, n in ((EASY, 2), (MEDIUM, 2), (INSANE, 2)):
    for feat, count, text, top, label in ((hundreds, T.runs, "hit an IPL hundred", top_score, runs_text), (fives, T.wickets, "taken five wickets in an IPL match", top_spell, lambda x: f"{x['wickets']} for {x['runs']}")):
        pool = [p for p in KNOWN if (level_of(p) == level if level != INSANE else level_of(p) in (MEDIUM, INSANE)) and count[p] >= (1500 if count is T.runs else 60)]
        yes, no = [p for p in pool if feat[p]], [p for p in pool if not feat[p]]
        for odd in R.sample(no, min(n, len(no))): add("odd", level, f"Three of them have {text}. Who hasn’t?", name(odd), f"The best by {name(odd)} is {label(top[odd])}.", mixed([name(p) for p in (odd, *R.sample(yes, 3))]))

# True or False
close = lambda count, a, b: a != b and 0.04 < abs(count[a] - count[b]) / max(count[a], count[b]) < 0.35
for level in LEVELS:
    pool = [p for p in KNOWN if level_of(p) == level or (level == INSANE and level_of(p) == MEDIUM)]
    batters, bowlers = [p for p in pool if T.runs[p] > 1200], [p for p in pool if T.wickets[p] > 50]
    truth = itertools.cycle(mixed([True, False, False, True]))
    used = set()
    def once(people): 
        if used & set(people): return False
        used.update(people); return True
    def say(text, right, fact): add("truth", level, text, "True" if right else "False", fact, ["True", "False"])
    for count, people, text, unit in ((T.sixes, batters, "{} has hit more IPL sixes than {}.", ("six", "sixes")), (T.wickets, bowlers, "{} has taken more IPL wickets than {}.", ("wicket", "wickets")), (T.runs, batters, "{} has more IPL runs than {}.", ("run", "runs")), (T.ducks, [p for p in batters if T.ducks[p] > 6], "{} has more IPL ducks than {}.", ("duck", "ducks"))):
        for _ in range(2):
            want = next(truth)
            pairs = [(a, b) for a in people for b in people if close(count, a, b) and (count[a] > count[b]) == want and not {a, b} & used]
            if not pairs: continue
            a, b = R.choice(pairs); once((a, b)); say(text.format(name(a), name(b)), want, f"{name(a)}: {many(count[a], *unit)}. {name(b)}: {many(count[b], *unit)}.")
    for feat, people, text, top, label in ((hundreds, batters, "{} has never hit an IPL hundred.", top_score, runs_text), (fives, bowlers, "{} has never taken five wickets in an IPL match.", top_spell, lambda x: f"{x['wickets']} for {x['runs']}")):
        for _ in range(3):
            want = next(truth); some = [p for p in people if (not feat[p]) == want and p not in used]
            if not some: continue
            p = R.choice(some); once((p,)); x = top[p]; say(text.format(name(p)), want, f"Best: {label(x)}, against {CITY[x['other']]} {when(x)}.")
    for _ in range(6):
        want = next(truth); p = R.choice([p for p in pool if p not in used and len(set(shape[p])) >= 3]); once((p,))
        t = R.choice(sorted(set(shape[p]) & set(NOW)) or NOW) if want else R.choice([t for t in NOW if t not in shape[p]])
        say(f"{name(p)} has played for {t} in the IPL.", want, f"IPL teams: {join(list(dict.fromkeys(CITY[t] for t, *_ in T.stints[p])))}.")

# The older questions
old = json.load(open(os.path.join(GAMES, "quiz/questions.json")))
E_, M_ = {}, {}
def level_for(i):
    y = int(m[1]) if (m := re.search(r"(\d{4})$", i)) else 0
    has = lambda *s: any(i.endswith(x) for x in s)
    def by(easy, medium): return EASY if easy else MEDIUM if medium else INSANE
    if i.startswith("winner-season"): return MEDIUM if int(i.split("-")[-1]) in (1, 11, 14, 15, 16, 17, 18, 19) else INSANE
    if i.startswith("winner-"): return by(y == 2008 or y >= 2013, True)
    if i.startswith("ipl-captain"): return by(y not in (2009, 2012, 2014, 2016), True)
    if i.startswith("orange-cap"): return by(y >= 2016, y in (2010, 2011, 2012, 2015))
    if i.startswith("purple-cap"): return by(y in (2011, 2020, 2022, 2023, 2025, 2026), y in (2013, 2015, 2016, 2017, 2019, 2021, 2024))
    if i.startswith("season-sixes"): return by(y in (2011, 2016, 2026), y >= 2017 or y in (2012, 2013))
    if i.startswith("final-award"): return by(y >= 2018, y in (2008, 2010, 2013, 2015, 2017))
    if i.startswith("odi-wc-winner"): return by(y == 1983 or y >= 1999, True)
    if i.startswith("t20-wc-winner"): return by(y in (2007, 2016, 2021, 2022, 2024, 2026), True)
    if i.startswith("odi-wc-best"): return by(y in (2003, 2011, 2023), y in (1996, 2007, 2015, 2019))
    if i.startswith("t20-wc-best"): return by(y in (2014, 2016, 2024, 2026), y in (2007, 2012, 2021, 2022))
    if "final-motm" in i: return by(i[:3] + str(y) in ("odi2011", "odi2019", "odi2023", "t202007", "t202024", "t202026"), y in (1983, 1992, 1999, 2003, 2007, 2009, 2014, 2016, 2021, 2022))
    if "final-lost" in i: return by(y in (2003, 2007, 2011, 2023, 2024, 2026), y >= 1999 or y == 1983)
    if "top-runs" in i: return by(y in (2003, 2014, 2019, 2022, 2023), y in (1996, 2007, 2011, 2015, 2021))
    if re.search("wc-(runs|wickets)", i): return by(has("runs", "wickets", "-india"), not has("bangladesh", "runs-afghanistan", "odi-wc-wickets-afghanistan", "odi-wc-wickets-england", "odi-wc-wickets-west-indies", "t20-wc-wickets-west-indies", "t20-wc-wickets-south-africa", "odi-wc-wickets-south-africa"))
    if i.startswith("nickname"): return by(has("hitman", "captain-cool", "universe-boss", "god-of-cricket", "the-wall", "mr-360", "mr-ipl", "gabbar", "big-show"), not has("white-lightning", "zulu", "whispering-death"))
    if i.startswith("team-"):
        big = has("chennai-super-kings", "mumbai-indians", "kolkata-knight-riders", "royal-challengers-bengaluru")
        return by(big and "-runs-" in i, "-runs-" in i or (big and "highest" not in i) or i == "team-highest-royal-challengers-bengaluru")
    raise ValueError(i)
season_sixes = defaultdict(Counter)
for x in T.innings: season_sixes[x["year"]][x["p"]] += x["sixes"]
# Options for questions that the IPL data can't help with: the captains of that season, and players who were at that World Cup.
CLOSE = {
    "ipl-captain-2008": "Shane Warne;MS Dhoni;Yuvraj Singh;Virender Sehwag",
    "ipl-captain-2010": "MS Dhoni;Sachin Tendulkar;Anil Kumble;Adam Gilchrist",
    "ipl-captain-2011": "MS Dhoni;Daniel Vettori;Sachin Tendulkar;Gautam Gambhir",
    "ipl-captain-2013": "Rohit Sharma;MS Dhoni;Rahul Dravid;Virat Kohli",
    "ipl-captain-2015": "Rohit Sharma;MS Dhoni;Virat Kohli;Shane Watson",
    "ipl-captain-2017": "Rohit Sharma;Steve Smith;Gautam Gambhir;David Warner",
    "ipl-captain-2018": "MS Dhoni;Kane Williamson;Dinesh Karthik;Ajinkya Rahane",
    "ipl-captain-2019": "Rohit Sharma;MS Dhoni;Shreyas Iyer;Kane Williamson",
    "ipl-captain-2020": "Rohit Sharma;Shreyas Iyer;David Warner;Virat Kohli",
    "ipl-captain-2021": "MS Dhoni;Eoin Morgan;Rishabh Pant;Virat Kohli",
    "ipl-captain-2022": "Hardik Pandya;Sanju Samson;Faf du Plessis;KL Rahul",
    "ipl-captain-2023": "MS Dhoni;Hardik Pandya;KL Rahul;Rohit Sharma",
    "ipl-captain-2024": "Shreyas Iyer;Pat Cummins;Sanju Samson;Faf du Plessis",
    "ipl-captain-2025": "Rajat Patidar;Shreyas Iyer;Shubman Gill;Hardik Pandya",
    "ipl-captain-2026": "Rajat Patidar;Shubman Gill;Shreyas Iyer;Pat Cummins",
    "odi-wc-best-2003": "Sachin Tendulkar;Sourav Ganguly;Ricky Ponting;Glenn McGrath",
    "odi-wc-best-2011": "Yuvraj Singh;Sachin Tendulkar;Zaheer Khan;Tillakaratne Dilshan",
    "odi-wc-best-2023": "Virat Kohli;Rohit Sharma;Mohammed Shami;Rachin Ravindra",
    "t20-wc-best-2014": "Virat Kohli;R Ashwin;Imran Tahir;Samuel Badree",
    "t20-wc-best-2016": "Virat Kohli;Joe Root;Jos Buttler;Tamim Iqbal",
    "t20-wc-best-2024": "Jasprit Bumrah;Rohit Sharma;Arshdeep Singh;Rahmanullah Gurbaz",
    "t20-wc-best-2026": "Sanju Samson;Abhishek Sharma;Suryakumar Yadav;Hardik Pandya",
    "odi-wc-final-motm-2011": "MS Dhoni;Gautam Gambhir;Yuvraj Singh;Mahela Jayawardene",
    "odi-wc-final-motm-2019": "Ben Stokes;Jos Buttler;Jofra Archer;Kane Williamson",
    "odi-wc-final-motm-2023": "Travis Head;Marnus Labuschagne;Pat Cummins;Virat Kohli",
    "t20-wc-final-motm-2007": "Irfan Pathan;Gautam Gambhir;RP Singh;Misbah-ul-Haq",
    "t20-wc-final-motm-2024": "Virat Kohli;Hardik Pandya;Jasprit Bumrah;Heinrich Klaasen",
    "t20-wc-final-motm-2026": "Jasprit Bumrah;Sanju Samson;Ishan Kishan;Abhishek Sharma",
    "odi-wc-top-runs-2003": "Sachin Tendulkar;Sourav Ganguly;Ricky Ponting;Adam Gilchrist",
    "odi-wc-top-runs-2019": "Rohit Sharma;David Warner;Shakib Al Hasan;Kane Williamson",
    "odi-wc-top-runs-2023": "Virat Kohli;Rohit Sharma;Quinton de Kock;Rachin Ravindra",
    "t20-wc-top-runs-2014": "Virat Kohli;Rohit Sharma;JP Duminy;Mahela Jayawardene",
    "t20-wc-top-runs-2022": "Virat Kohli;Suryakumar Yadav;Jos Buttler;Kusal Mendis",
}
LANDS = ["India", "Australia", "England", "Pakistan", "Sri Lanka", "West Indies", "New Zealand", "South Africa"]
def options_for(q):
    i, right = q["id"], q["answers"]; y = int(m[1]) if (m := re.search(r"(\d{4})$", i)) else 0
    family = {a for o in old if re.sub(r"-[^-]+$", "", o["id"]) == re.sub(r"-[^-]+$", "", i) for a in o["answers"]}
    if i.startswith("winner-"): pool = {t for m in T.matches if m["info"]["dates"][0][:4] == str(y) for t in m["info"]["teams"]}
    elif "-winner" in i or "final-lost" in i: pool = set(LANDS)
    elif i in CLOSE: pool = set(CLOSE[i].split(";"))
    elif i.startswith("season-sixes"): pool = {N[p] for p, _ in season_sixes[y].most_common(6) if p in N}
    elif i.startswith("orange-cap"): pool = {N[p] for p, _ in sorted(((p, n) for (p, yy), n in T.season_runs.items() if yy == y and p in N), key=lambda x: -x[1])[:5]}
    elif i.startswith("purple-cap"): pool = {N[p] for p, _ in sorted(((p, n) for (p, yy), n in T.season_wickets.items() if yy == y and p in N), key=lambda x: -x[1])[:5]}
    elif i.startswith("final-award"): pool = {N[p] for c in T.cards if c["year"] == y and c["stage"] == "Final" for p, *_ in c["rows"] if p in star}
    elif i.startswith("team-runs"): pool = {N[p] for (p, t), n in T.team_runs.items() if t.lower().replace(" ", "-") in i and n >= 1500 and p in N}
    elif i.startswith("nickname"): pool = {"MS Dhoni", "Rohit Sharma", "Chris Gayle", "Virat Kohli", "Suresh Raina", "Shikhar Dhawan", "Rahul Dravid", "AB de Villiers", "Glenn Maxwell", "Sachin Tendulkar"}
    elif re.search("wc-(runs|wickets)(-india)?$", i): return None
    else: pool = family
    pool = {re.sub("Royal Challengers Bengaluru$", "Royal Challengers Bangalore", x) if 0 < y < 2024 and "winner" in i else x for x in pool} - set(right)
    if len(pool) < 3: pool |= family - set(right)
    return mixed([right[0], *pick(pool, 3)]) if len(right) == 1 and len(pool) >= 3 else None
classic = {}
for q in old:
    level = level_for(q["id"]); options = options_for(q) if level == EASY else None
    classic[q["id"]] = {"level": level, **({"options": options} if options else {})}

out = []
for (kind, level), some in made.items():
    for q in some:
        key = [q["ask"], q["answers"], q.get("trail"), q.get("card"), q.get("options") if kind == "odd" else 0]
        if any(key == [o["ask"], o["answers"], o.get("trail"), o.get("card"), o.get("options") if kind == "odd" else 0] for o in out): continue
        # The name of a question stays the same when others come and go, so that the game still knows who has seen it.
        import hashlib; out.append({"id": f"{kind}-{hashlib.md5(json.dumps(key, sort_keys=True).encode()).hexdigest()[:8]}", **q})
assert len({q["id"] for q in out}) == len(out)
write = lambda path, rows: open(os.path.join(GAMES, "ten-balls", path), "w").write(rows + "\n")
os.makedirs(os.path.join(GAMES, "ten-balls"), exist_ok=True)
write("questions.json", "[\n" + ",\n".join(json.dumps(q, ensure_ascii=False) for q in out) + "\n]")
write("classic.json", "{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in classic.items()) + "\n}")
print(len(out), Counter((q["level"], q["kind"]) for q in out)); print("old", Counter(v["level"] for v in classic.values()))

# More lists for Name Them All. The story keeps to its own lists, so these stand apart.
def listing(id_, level, text, rows, note=None):
    assert all(p in N for p, _ in rows), (id_, [p for p, _ in rows if p not in N])
    return {"id": id_, "level": level, "text": text, **({"note": note} if note else {}), "players": [{"name": N[p], "stat": s} for p, s in rows]}
over = lambda count, least, one, more=None: [(p, many(n, one, more)) for p, n in sorted(count.items(), key=lambda x: (-x[1], x[0])) if n >= least]
def winners(start, text):
    years_ = defaultdict(list)
    for q in old:
        if re.fullmatch(start + r"-\d{4}", q["id"]):
            for a in q["answers"]: years_[a].append(q["id"][-4:])
    back = {v: k for k, v in N.items()}
    return [(back[a], ", ".join(y)) for a, y in years_.items()]
best_of = lambda top, least, text: [(p, text(x)) for p, x in sorted(top.items(), key=lambda q: (-q[1]["runs"], q[0])) if x["runs"] >= least]
homes = {p: len(set(s)) for p, s in shape.items()}
more = [
    listing("ipl-captains", EASY, "Captains who have won the IPL", winners("ipl-captain", "")),
    listing("ipl-orange-caps", EASY, "Players who have won the Orange Cap", winners("orange-cap", "")),
    listing("ipl-runs-4000", EASY, "Players with 4,000 or more IPL runs", over(T.runs, 4000, "run")),
    listing("ipl-score-125", EASY, "Players who have made 125 or more in one IPL innings", best_of(top_score, 125, runs_text)),
    listing("ipl-purple-caps", MEDIUM, "Bowlers who have won the Purple Cap", winners("purple-cap", "")),
    listing("ipl-wickets-120", MEDIUM, "Bowlers with 120 or more IPL wickets", over(T.wickets, 120, "wicket")),
    listing("ipl-sixes-150", MEDIUM, "Players with 150 or more IPL sixes", over(T.sixes, 150, "six", "sixes")),
    listing("ipl-catches-75", MEDIUM, "Players with 75 or more IPL catches", over(T.catches, 75, "catch", "catches")),
    listing("ipl-hundreds", INSANE, "Players who have hit an IPL hundred", over(hundreds, 1, "hundred")),
    listing("ipl-five-wickets", INSANE, "Bowlers who have taken five wickets in an IPL match", over(fives, 1, "time")),
    listing("ipl-ducks-10", INSANE, "Players with 10 or more IPL ducks", over(T.ducks, 10, "duck")),
    listing("ipl-teams-6", INSANE, "Players who have played for 6 or more IPL teams", over(homes, 6, "team"), "A team that changed its name counts once."),
]
open(os.path.join(GAMES, "name-them-all/more.json"), "w").write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in more) + "\n]\n")
for x in more: print(x["id"], len(x["players"]), "; ".join(f"{p['name']} {p['stat']}" for p in x["players"]))
