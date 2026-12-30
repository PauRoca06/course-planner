// Degree requirements, copied from the Stanford Bulletin in December 2026. To add a degree, add an entry here.
//
//   parts   what the degree needs. Each course fills one part of one degree.
//   also    things its courses must cover together. These can overlap with the parts.
//   oneOf   sets of courses where only one can count
//   cap     most units that can count from one course

// "MATH 51 52; CS 109" becomes a check for those courses.
const list = (text) => {
  const codes = new Set(
    text.split(/;\s*/).flatMap((group) => {
      const [subject, ...numbers] = group.trim().split(/\s+/);
      return numbers.map((n) => `${subject} ${n}`);
    }),
  );
  return (c) => codes.has(c.code);
};
const number = (c) => parseInt(c.code.split(" ")[1], 10) || 0;
const subject = (c) => c.code.split(" ")[0];
const either =
  (...checks) =>
  (c) =>
    checks.some((check) => check(c));

const mathElectives = list(`AA 216; APPPHYS 229 237; BIO 141 165 188; BIOE 101; CHEM 151 153 171 173 175;
  CLASSICS 136; CME 108; CS 103 109 123 129 148 154 157 161 166 168 205L 221 224N 224R 228 229 229M 230 233 234
  235 250 251 254 255 256 259Q 261 265 354 355; ECON 50 51 52 102A 102B 102C 111 136 137 140 141 160 167G 180
  202 203 204 284; EE 363 387; ENGR 14 15 60 62 76; ESS 246A; MS&E 111 111DS 111X 112 120 121 135 145 211 211X
  220 221 223 226 232 232H 244 245A 245B 310 338; MUSIC 320 423; PHIL 150 151 152 154 162 250 254; PHYSICS 14N
  41 43 45 61 71 81 100 104 108 110 111 112 113 120 121 130 131 134 160 161 170 171 172 210 212 216 220 230 231
  234 240 241 252 260 261 262 266 269 331; POLISCI 356A 356B; STATS 110 116 117 118 141 191 200 202 203 205 206
  207 217 218 229 270 271 305A 315B 318`);
const math100 = (c) =>
  subject(c) === "MATH" && number(c) >= 100 && !list("MATH 190 193 193X 197A 197B 197C 198 199")(c);
const technical = new Set(
  "AA APPPHYS BIOE BMDS CEE CHEMENG CME CS ECON EE ENERGY ENGR GEOPHYS MATH MATSCI ME MS&E PHYSICS STATS".split(
    " ",
  ),
);

export const DEGREES = {
  "MATH-BS": {
    name: "Mathematics BS",
    subject: "MATH",
    source: "https://bulletin.stanford.edu/programs/undergraduate/mathematics/bachelor-of-science",
    oneOf: [
      ["STATS 116", "STATS 118", "STATS 200"],
      ["PHYSICS 41", "PHYSICS 61"],
    ],
    parts: [
      {
        name: "Math courses numbered 100 and up",
        need: 8,
        by: "course",
        fits: either(math100, list("MATH 56; STATS 116 118 200; PHIL 151 152")),
      },
      {
        name: "Multivariable math",
        need: 15,
        by: "unit",
        fits: (c) => subject(c) === "MATH" && number(c) >= 50 && number(c) < 100 && c.code !== "MATH 56",
      },
      {
        name: "Single-variable calculus",
        need: 10,
        by: "unit",
        fits: either(
          (c) => subject(c) === "MATH" && (number(c) < 50 || number(c) >= 64) && number(c) < 100,
          mathElectives,
        ),
        note: "Approved electives can make up missing units. Check with Math student services.",
      },
      {
        name: "Electives",
        need: 4,
        by: "course",
        fits: either(math100, mathElectives, list("MATH 190 193X 199")),
      },
    ],
    also: [
      {name: "Writing in the Major", need: 1, by: "course", fits: list("MATH 190 195")},
      {
        name: "Capstone",
        need: 1,
        by: "course",
        fits: list(
          "MATH 117 122 147 154 155 158 173 195 205A 205B 210A 210B 210C 215A 215B 215C 216A 230A; PHIL 152",
        ),
        note: "An honors thesis also counts.",
      },
    ],
  },
  "PHILO-MIN": {
    name: "Philosophy minor",
    subject: "PHIL",
    source: "https://bulletin.stanford.edu/programs/undergraduate/philosophy/minor",
    parts: [
      {
        name: "Philosophy courses",
        need: 30,
        by: "unit",
        // The Bulletin starts at PHIL 10 but also names PHIL 2.
        fits: either(
          (c) =>
            subject(c) === "PHIL" &&
            number(c) >= 10 &&
            !(number(c) >= 196 && number(c) <= 199) &&
            c.units >= 3,
          list("PHIL 2"),
        ),
      },
    ],
    also: [
      {
        name: "History of Philosophy, 100 and up",
        need: 1,
        by: "course",
        fits: (c) => subject(c) === "PHIL" && number(c) >= 100 && number(c) < 140 && c.units >= 3,
      },
      {
        name: "Contemporary Philosophy, two of three areas",
        need: 2,
        by: "area",
        areas: [
          list("PHIL 150 151 154 160 161C 162 164 165 167D 167E 168R"),
          list("PHIL 2 170 170B 171 171P 172 172B 173 173A 173B 173C 174 174L 175 175W"),
          list(
            "PHIL 180 181 181A 181B 181C 181E 182D 182H 182J 184 184D 184P 185J 186 187 187B 187C 188A 188B 189",
          ),
        ],
      },
      {
        name: "Units numbered 100 and up",
        need: 10,
        by: "unit",
        fits: (c) => subject(c) === "PHIL" && number(c) >= 100,
      },
    ],
  },
  "CME-MS": {
    name: "ICME MS",
    detail: "General CME track",
    subject: "CME",
    masters: true,
    units: 45,
    source:
      "https://bulletin.stanford.edu/programs/graduate/computational-and-mathematical-engineering/master-of-science",
    cap: {"CME 291": 6},
    parts: [
      {
        name: "Foundational, four of six core courses",
        need: 12,
        by: "unit",
        fits: list("CME 298 302 303 306 307 308 310 364A; MATH 236"),
        oneOf: [
          ["CME 307", "CME 364A"],
          ["MATH 236", "CME 298", "CME 308"],
        ],
      },
      {
        name: "Basic programming",
        need: 3,
        by: "unit",
        fits: list("CME 212 310; CS 106B 161 166 168 190"),
      },
      {
        name: "Advanced programming",
        need: 3,
        by: "unit",
        fits: list("CME 213; CS 149 194 246 295 315B"),
      },
      {
        name: "Breadth electives",
        need: 15,
        by: "unit",
        fits: list(`BMDS 222; CEE 260G 281; CME 218 241 262 263 279 290 291 295 309 364A; CS 204 221 224N 224W 228
          229 230 231N 233 234 236 238 239 244B 246 255 261; ECON 293; EE 223; ENGR 209A; MATH 136 171 235 236
          238 275A; ME 335A 408 469; MS&E 220 221 223 226 228 232H 235B 236 310 321 322 323 328; STATS 202 207 208
          217 218 219 250 300A 300B 300C 305A 310A 315A 315B 362`),
        note: "Up to 6 units of CME 291 can count with prior approval. Your adviser can approve other courses.",
      },
      {
        name: "Specialized electives",
        need: 9,
        by: "unit",
        fits: (c) => technical.has(subject(c)) && number(c) >= 200 && c.units >= 3 && c.code !== "CME 291",
        note: "Your adviser has to approve these.",
      },
      {name: "Departmental seminar", need: 1, by: "unit", fits: list("CME 500")},
      {
        name: "Other seminars",
        need: 2,
        by: "unit",
        fits: list("CME 299 300 500 510"),
        note: "Other seminars count if ICME approves them.",
      },
    ],
  },
};
