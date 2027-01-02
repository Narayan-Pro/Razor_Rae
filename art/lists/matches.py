"""Reads every IPL match from Cricsheet (https://cricsheet.org/downloads/ipl_json.zip, unpacked) and adds up what the lists need."""
import collections, glob, json, os

SAME = {"Kings XI Punjab": "Punjab Kings", "Delhi Daredevils": "Delhi Capitals", "Royal Challengers Bangalore": "Royal Challengers Bengaluru", "Rising Pune Supergiants": "Rising Pune Supergiant"}
NOT_OUT = ("retired hurt", "retired not out")
NOT_BOWLER = ("run out", "retired hurt", "retired out", "retired not out", "obstructing the field")
Counter, lists = collections.Counter, collections.defaultdict
side = lambda team: SAME.get(team, team)


class Batting:
    def __init__(self): self.runs = self.balls = self.fours = self.sixes = 0; self.out = False


def read(folder):
    found = [json.load(open(f)) for f in glob.glob(os.path.join(folder, "*.json"))]
    return sorted(found, key=lambda m: m["info"]["dates"][0])


class Totals:
    def __init__(self, folder):
        self.matches = read(folder)
        for name in "runs sixes fours played wickets given awards ducks catches duels".split(): setattr(self, name, Counter())
        self.season_runs, self.season_wickets, self.team_runs, self.team_wickets = Counter(), Counter(), Counter(), Counter()
        self.stints, self.season_teams = lists(list), lists(set)
        self.innings, self.spells, self.cards, self.chases = [], [], [], []
        for m in self.matches: self.add(m)

    def add(self, m):
        info = m["info"]; year = int(info["dates"][0][:4]); stage = info["event"].get("stage")
        for team, players in info["players"].items():
            for p in players:
                self.played[p] += 1; self.season_teams[p, year].add(team)
                if not self.stints[p] or side(self.stints[p][-1][0]) != side(team): self.stints[p].append([team, year, year])
                self.stints[p][-1][0], self.stints[p][-1][2] = team, year
        for p in info.get("player_of_match", []): self.awards[p] += 1
        main = [x for x in m["innings"] if not x.get("super_over")]
        for number, x in enumerate(main):
            team = x["team"]; other = next(t for t in info["teams"] if t != team)
            bat, order, bowl, total, down, balls = {}, [], {}, 0, 0, []
            for o in x["overs"]:
                for d in o["deliveries"]:
                    extra, hit, who, by = d.get("extras", {}), d["runs"]["batter"], d["batter"], d["bowler"]
                    for p in (who, d["non_striker"]):
                        if p not in bat: bat[p] = Batting(); order.append(p)
                    b = bat[who]; b.runs += hit; b.balls += "wides" not in extra
                    if not d["runs"].get("non_boundary"): b.fours += hit == 4; b.sixes += hit == 6
                    s = bowl.setdefault(by, [0, 0, 0]); s[1] += hit + extra.get("wides", 0) + extra.get("noballs", 0); s[2] += "wides" not in extra and "noballs" not in extra
                    before = total; total += d["runs"]["total"]
                    for w in d.get("wickets", []):
                        kind = w["kind"]
                        if kind not in NOT_OUT: bat.setdefault(w["player_out"], Batting()).out = True; down += 1
                        if kind not in NOT_BOWLER: s[0] += 1; self.duels[w["player_out"], by] += 1
                        if kind == "caught":
                            for f in w.get("fielders", []):
                                if not f.get("substitute"): self.catches[f["name"]] += 1
                        if kind == "caught and bowled": self.catches[by] += 1
                    balls.append((o["over"], d, before))
            for p, b in bat.items():
                self.runs[p] += b.runs; self.sixes[p] += b.sixes; self.fours[p] += b.fours
                self.season_runs[p, year] += b.runs; self.team_runs[p, side(team)] += b.runs
                self.ducks[p] += b.out and b.runs == 0 and b.balls > 0
                if b.balls: self.innings.append(dict(p=p, runs=b.runs, balls=b.balls, fours=b.fours, sixes=b.sixes, out=b.out, team=team, other=other, year=year, stage=stage, date=info["dates"][0]))
            for p, (w, r, n) in bowl.items():
                self.wickets[p] += w; self.given[p] += r; self.season_wickets[p, year] += w; self.team_wickets[p, side(team and other)] += w
                self.spells.append(dict(p=p, wickets=w, runs=r, balls=n, team=other, other=team, year=year, stage=stage, date=info["dates"][0]))
            self.cards.append(dict(team=team, other=other, year=year, stage=stage, total=total, down=down, rows=[(p, bat[p].runs, bat[p].balls, bat[p].out) for p in order], outcome=info["outcome"], date=info["dates"][0], first=number == 0))
            if number == 1 and len(main) == 2 and "method" not in info["outcome"]:
                target = x.get("target", {}).get("runs")
                self.chases.append(dict(team=team, other=other, year=year, stage=stage, target=target, last=balls[-1], outcome=info["outcome"], overs=x.get("target", {}).get("overs"), date=info["dates"][0]))
