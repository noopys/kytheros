// Ladder: server-side daily puzzle bank. Do not import into the browser bundle.
// See puzzles-sources.md for scope, provenance, and authoring rules.
export default [
  {
    "title": "North American countries",
    "blurb": "Use land area, not total area. Independent countries only; Central America and the Caribbean count.",
    "scene": "geography",
    "rounds": [
      {
        "label": "Name a North American country",
        "metric": "Land area",
        "unit": "km²",
        "direction": "desc",
        "ruleLabel": "Larger → smaller",
        "startHint": "Start with the largest country you can name.",
        "nextHint": "Name a country with less land area than",
        "entries": [
          {
            "name": "United States",
            "value": 9147420,
            "aliases": [
              "US",
              "USA",
              "U.S.",
              "U.S.A.",
              "America",
              "United States of America"
            ]
          },
          {
            "name": "Canada",
            "value": 8788700,
            "aliases": []
          },
          {
            "name": "Mexico",
            "value": 1943950,
            "aliases": [
              "México"
            ]
          },
          {
            "name": "Nicaragua",
            "value": 120340,
            "aliases": []
          },
          {
            "name": "Honduras",
            "value": 111890,
            "aliases": []
          },
          {
            "name": "Guatemala",
            "value": 107160,
            "aliases": []
          },
          {
            "name": "Cuba",
            "value": 103800,
            "aliases": []
          },
          {
            "name": "Panama",
            "value": 74180,
            "aliases": [
              "Panamá"
            ]
          },
          {
            "name": "Costa Rica",
            "value": 50560,
            "aliases": []
          },
          {
            "name": "Dominican Republic",
            "value": 48198.02,
            "aliases": [
              "The Dominican Republic",
              "DR",
              "D.R.",
              "República Dominicana"
            ]
          },
          {
            "name": "Haiti",
            "value": 27560,
            "aliases": [
              "Haïti"
            ]
          },
          {
            "name": "Belize",
            "value": 22810,
            "aliases": []
          },
          {
            "name": "El Salvador",
            "value": 20720,
            "aliases": [
              "Salvador"
            ]
          },
          {
            "name": "Jamaica",
            "value": 10830,
            "aliases": []
          },
          {
            "name": "The Bahamas",
            "value": 10010,
            "aliases": [
              "Bahamas"
            ]
          },
          {
            "name": "Trinidad and Tobago",
            "value": 5130,
            "aliases": [
              "Trinidad",
              "Trinidad & Tobago"
            ]
          },
          {
            "name": "Dominica",
            "value": 750,
            "aliases": []
          },
          {
            "name": "Saint Lucia",
            "value": 610,
            "aliases": [
              "St Lucia"
            ]
          },
          {
            "name": "Antigua and Barbuda",
            "value": 440,
            "aliases": [
              "Antigua",
              "Antigua & Barbuda"
            ]
          },
          {
            "name": "Barbados",
            "value": 430,
            "aliases": []
          },
          {
            "name": "Saint Vincent and the Grenadines",
            "value": 389,
            "aliases": [
              "St Vincent and the Grenadines",
              "St Vincent & The Grenadines",
              "St Vincent & Grenadines",
              "Saint Vincent & the Grenadines",
              "Saint Vincent and Grenadines",
              "St Vincent",
              "Saint Vincent"
            ]
          },
          {
            "name": "Grenada",
            "value": 340,
            "aliases": []
          },
          {
            "name": "Saint Kitts and Nevis",
            "value": 260,
            "aliases": [
              "St Kitts and Nevis",
              "St Kitts & Nevis",
              "Saint Kitts & Nevis",
              "St Kitts",
              "Saint Kitts"
            ]
          }
        ],
        "source": [
          "https://api.worldbank.org/v2/country/all/indicator/AG.LND.TOTL.K2?date=2022&format=json&per_page=350",
          "https://unstats.un.org/unsd/methodology/m49/"
        ]
      }
    ]
  },
  {
    "title": "The world’s richest people",
    "blurb": "Forbes’ 2025 top ten, frozen on March 7, 2025. Use the published estimates, not today’s net worths.",
    "scene": "money",
    "rounds": [
      {
        "label": "Name someone from Forbes’ 2025 top ten",
        "metric": "Estimated net worth",
        "unit": "billion USD",
        "direction": "desc",
        "ruleLabel": "Richer → less wealthy",
        "startHint": "Start with the wealthiest person you can name.",
        "nextHint": "Name someone with a lower net worth than",
        "entries": [
          {
            "name": "Elon Musk",
            "value": 342,
            "aliases": [
              "Musk",
              "Elon"
            ]
          },
          {
            "name": "Mark Zuckerberg",
            "value": 216,
            "aliases": [
              "Zuckerberg",
              "Zuck",
              "Mark Zuck"
            ]
          },
          {
            "name": "Jeff Bezos",
            "value": 215,
            "aliases": [
              "Bezos",
              "Jeffrey Bezos"
            ]
          },
          {
            "name": "Larry Ellison",
            "value": 192,
            "aliases": [
              "Ellison",
              "Lawrence Ellison"
            ]
          },
          {
            "name": "Bernard Arnault",
            "value": 178,
            "aliases": [
              "Arnault",
              "Bernard Arnault and family",
              "Bernard Arnault & family"
            ]
          },
          {
            "name": "Warren Buffett",
            "value": 154,
            "aliases": [
              "Buffett",
              "Warren Buffet",
              "Buffet"
            ]
          },
          {
            "name": "Larry Page",
            "value": 144,
            "aliases": [
              "Lawrence Page"
            ]
          },
          {
            "name": "Sergey Brin",
            "value": 138,
            "aliases": [
              "Brin",
              "Sergei Brin"
            ]
          },
          {
            "name": "Amancio Ortega",
            "value": 124,
            "aliases": [
              "Ortega",
              "Amancio Ortega Gaona"
            ]
          },
          {
            "name": "Steve Ballmer",
            "value": 118,
            "aliases": [
              "Ballmer",
              "Steven Ballmer"
            ]
          }
        ],
        "source": [
          "https://www.forbes.com/sites/chasewithorn/2025/04/01/forbes-worlds-billionaires-list-2025-the-top-200/",
          "https://www.forbes.com.au/news/billionaires/forbes-worlds-billionaires-list-2025-the-top-200/"
        ]
      }
    ]
  },
  {
    "title": "Planets of the solar system",
    "blurb": "The eight official planets, ranked by diameter at the equator. No dwarf planets this round.",
    "scene": "space",
    "rounds": [
      {
        "label": "Name a planet",
        "metric": "Equatorial diameter",
        "unit": "km",
        "direction": "asc",
        "ruleLabel": "Smaller → larger",
        "startHint": "Start with the smallest planet you can name.",
        "nextHint": "Name a planet with a larger diameter than",
        "entries": [
          {
            "name": "Jupiter",
            "value": 142984,
            "aliases": []
          },
          {
            "name": "Saturn",
            "value": 120536,
            "aliases": []
          },
          {
            "name": "Uranus",
            "value": 51118,
            "aliases": []
          },
          {
            "name": "Neptune",
            "value": 49528,
            "aliases": []
          },
          {
            "name": "Earth",
            "value": 12756,
            "aliases": [
              "The Earth",
              "Planet Earth",
              "Terra"
            ]
          },
          {
            "name": "Venus",
            "value": 12104,
            "aliases": []
          },
          {
            "name": "Mars",
            "value": 6792,
            "aliases": []
          },
          {
            "name": "Mercury",
            "value": 4879,
            "aliases": []
          }
        ],
        "source": [
          "https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
          "https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/"
        ]
      }
    ]
  },
  {
    "title": "Nintendo systems",
    "blurb": "Use worldwide hardware sales through September 30, 2026. Original systems and their model variants count together.",
    "scene": "arcade",
    "rounds": [
      {
        "label": "Name a Nintendo system",
        "metric": "Lifetime hardware sales",
        "unit": "million units",
        "direction": "desc",
        "ruleLabel": "More → fewer sales",
        "startHint": "Start with the best-selling system you can name.",
        "nextHint": "Name a system that sold fewer units than",
        "entries": [
          {
            "name": "Nintendo Switch",
            "value": 157.2,
            "aliases": [
              "Switch",
              "Switch 1",
              "Nintendo Switch 1",
              "Switch OLED",
              "Nintendo Switch OLED",
              "Switch Lite",
              "Nintendo Switch Lite"
            ]
          },
          {
            "name": "Nintendo DS",
            "value": 154.02,
            "aliases": [
              "DS",
              "DS Lite",
              "Nintendo DS Lite",
              "DSi",
              "Nintendo DSi",
              "DSi XL",
              "Nintendo DSi XL"
            ]
          },
          {
            "name": "Game Boy",
            "value": 118.69,
            "aliases": [
              "Gameboy",
              "GB",
              "Game Boy Color",
              "Gameboy Color",
              "GBC",
              "Game Boy Pocket",
              "Gameboy Pocket"
            ]
          },
          {
            "name": "Wii",
            "value": 101.63,
            "aliases": [
              "Nintendo Wii",
              "Wii Mini"
            ]
          },
          {
            "name": "Game Boy Advance",
            "value": 81.51,
            "aliases": [
              "Gameboy Advance",
              "GBA",
              "Game Boy Advance SP",
              "GBA SP",
              "Game Boy Micro"
            ]
          },
          {
            "name": "Nintendo 3DS",
            "value": 75.94,
            "aliases": [
              "3DS",
              "Nintendo 3DS XL",
              "3DS XL",
              "New Nintendo 3DS",
              "New Nintendo 3DS XL",
              "New 3DS",
              "New 3DS XL",
              "Nintendo 2DS",
              "2DS",
              "New Nintendo 2DS XL",
              "New 2DS XL"
            ]
          },
          {
            "name": "Nintendo Entertainment System",
            "value": 61.91,
            "aliases": [
              "NES",
              "Nintendo NES",
              "Famicom",
              "Family Computer"
            ]
          },
          {
            "name": "Super Nintendo Entertainment System",
            "value": 49.1,
            "aliases": [
              "SNES",
              "Super Nintendo",
              "Super NES",
              "Super Famicom",
              "Super Family Computer"
            ]
          },
          {
            "name": "Nintendo 64",
            "value": 32.93,
            "aliases": [
              "N64",
              "64",
              "Nintendo64"
            ]
          },
          {
            "name": "Nintendo Switch 2",
            "value": 26.35,
            "aliases": [
              "Switch 2",
              "Switch2",
              "Nintendo Switch2"
            ]
          },
          {
            "name": "Nintendo GameCube",
            "value": 21.74,
            "aliases": [
              "GameCube",
              "Game Cube",
              "GCN",
              "NGC",
              "Nintendo Game Cube"
            ]
          },
          {
            "name": "Wii U",
            "value": 13.56,
            "aliases": [
              "WiiU",
              "Nintendo Wii U",
              "Nintendo WiiU"
            ]
          }
        ],
        "source": [
          "https://www.nintendo.co.jp/ir/en/finance/hard_soft/index.html?is_listing=false"
        ]
      }
    ]
  },
  {
    "title": "U.S. state populations",
    "blurb": "Use the official April 1, 2020 Census. Only the 50 states count, not D.C. or territories.",
    "scene": "states",
    "rounds": [
      {
        "label": "Name a U.S. state",
        "metric": "2020 resident population",
        "unit": "people",
        "direction": "asc",
        "ruleLabel": "Fewer → more people",
        "startHint": "Start with the least populous state you can name.",
        "nextHint": "Name a state with more people than",
        "entries": [
          {
            "name": "California",
            "value": 39538223,
            "aliases": [
              "CA"
            ]
          },
          {
            "name": "Texas",
            "value": 29145505,
            "aliases": [
              "TX"
            ]
          },
          {
            "name": "Florida",
            "value": 21538187,
            "aliases": [
              "FL"
            ]
          },
          {
            "name": "New York",
            "value": 20201249,
            "aliases": [
              "NY",
              "New York State",
              "State of New York"
            ]
          },
          {
            "name": "Pennsylvania",
            "value": 13002700,
            "aliases": [
              "PA",
              "Penn"
            ]
          },
          {
            "name": "Illinois",
            "value": 12812508,
            "aliases": [
              "IL"
            ]
          },
          {
            "name": "Ohio",
            "value": 11799448,
            "aliases": [
              "OH"
            ]
          },
          {
            "name": "Georgia",
            "value": 10711908,
            "aliases": [
              "GA"
            ]
          },
          {
            "name": "North Carolina",
            "value": 10439388,
            "aliases": [
              "NC"
            ]
          },
          {
            "name": "Michigan",
            "value": 10077331,
            "aliases": [
              "MI"
            ]
          },
          {
            "name": "New Jersey",
            "value": 9288994,
            "aliases": [
              "NJ"
            ]
          },
          {
            "name": "Virginia",
            "value": 8631393,
            "aliases": [
              "VA"
            ]
          },
          {
            "name": "Washington",
            "value": 7705281,
            "aliases": [
              "WA",
              "Washington State",
              "State of Washington"
            ]
          },
          {
            "name": "Arizona",
            "value": 7151502,
            "aliases": [
              "AZ"
            ]
          },
          {
            "name": "Massachusetts",
            "value": 7029917,
            "aliases": [
              "MA"
            ]
          },
          {
            "name": "Tennessee",
            "value": 6910840,
            "aliases": [
              "TN"
            ]
          },
          {
            "name": "Indiana",
            "value": 6785528,
            "aliases": [
              "IN"
            ]
          },
          {
            "name": "Maryland",
            "value": 6177224,
            "aliases": [
              "MD"
            ]
          },
          {
            "name": "Missouri",
            "value": 6154913,
            "aliases": [
              "MO"
            ]
          },
          {
            "name": "Wisconsin",
            "value": 5893718,
            "aliases": [
              "WI"
            ]
          },
          {
            "name": "Colorado",
            "value": 5773714,
            "aliases": [
              "CO"
            ]
          },
          {
            "name": "Minnesota",
            "value": 5706494,
            "aliases": [
              "MN"
            ]
          },
          {
            "name": "South Carolina",
            "value": 5118425,
            "aliases": [
              "SC"
            ]
          },
          {
            "name": "Alabama",
            "value": 5024279,
            "aliases": [
              "AL"
            ]
          },
          {
            "name": "Louisiana",
            "value": 4657757,
            "aliases": [
              "LA"
            ]
          },
          {
            "name": "Kentucky",
            "value": 4505836,
            "aliases": [
              "KY"
            ]
          },
          {
            "name": "Oregon",
            "value": 4237256,
            "aliases": [
              "OR"
            ]
          },
          {
            "name": "Oklahoma",
            "value": 3959353,
            "aliases": [
              "OK"
            ]
          },
          {
            "name": "Connecticut",
            "value": 3605944,
            "aliases": [
              "CT"
            ]
          },
          {
            "name": "Utah",
            "value": 3271616,
            "aliases": [
              "UT"
            ]
          },
          {
            "name": "Iowa",
            "value": 3190369,
            "aliases": [
              "IA"
            ]
          },
          {
            "name": "Nevada",
            "value": 3104614,
            "aliases": [
              "NV"
            ]
          },
          {
            "name": "Arkansas",
            "value": 3011524,
            "aliases": [
              "AR"
            ]
          },
          {
            "name": "Mississippi",
            "value": 2961279,
            "aliases": [
              "MS"
            ]
          },
          {
            "name": "Kansas",
            "value": 2937880,
            "aliases": [
              "KS"
            ]
          },
          {
            "name": "New Mexico",
            "value": 2117522,
            "aliases": [
              "NM"
            ]
          },
          {
            "name": "Nebraska",
            "value": 1961504,
            "aliases": [
              "NE"
            ]
          },
          {
            "name": "Idaho",
            "value": 1839106,
            "aliases": [
              "ID"
            ]
          },
          {
            "name": "West Virginia",
            "value": 1793716,
            "aliases": [
              "WV"
            ]
          },
          {
            "name": "Hawaii",
            "value": 1455271,
            "aliases": [
              "HI",
              "Hawaiʻi",
              "Hawai’i"
            ]
          },
          {
            "name": "New Hampshire",
            "value": 1377529,
            "aliases": [
              "NH"
            ]
          },
          {
            "name": "Maine",
            "value": 1362359,
            "aliases": [
              "ME"
            ]
          },
          {
            "name": "Rhode Island",
            "value": 1097379,
            "aliases": [
              "RI"
            ]
          },
          {
            "name": "Montana",
            "value": 1084225,
            "aliases": [
              "MT"
            ]
          },
          {
            "name": "Delaware",
            "value": 989948,
            "aliases": [
              "DE"
            ]
          },
          {
            "name": "South Dakota",
            "value": 886667,
            "aliases": [
              "SD"
            ]
          },
          {
            "name": "North Dakota",
            "value": 779094,
            "aliases": [
              "ND"
            ]
          },
          {
            "name": "Alaska",
            "value": 733391,
            "aliases": [
              "AK"
            ]
          },
          {
            "name": "Vermont",
            "value": 643077,
            "aliases": [
              "VT"
            ]
          },
          {
            "name": "Wyoming",
            "value": 576851,
            "aliases": [
              "WY"
            ]
          }
        ],
        "source": [
          "https://www2.census.gov/programs-surveys/decennial/2020/data/apportionment/population-density-data-table.pdf"
        ]
      }
    ]
  },
  {
    "title": "America’s busiest national parks",
    "blurb": "Use the ten most-visited national parks in 2025. Parkways, monuments, and recreation areas don’t count.",
    "scene": "parks",
    "rounds": [
      {
        "label": "Name a top-ten national park",
        "metric": "2025 recreation visits",
        "unit": "visits",
        "direction": "desc",
        "ruleLabel": "More → fewer visits",
        "startHint": "Start with the busiest park you can name.",
        "nextHint": "Name a park with fewer visits than",
        "entries": [
          {
            "name": "Great Smoky Mountains",
            "value": 11527939,
            "aliases": [
              "Great Smoky Mountains National Park",
              "Smoky Mountains",
              "The Smokies",
              "Smokies",
              "Great Smokies",
              "Great Smoky Mountains NP"
            ]
          },
          {
            "name": "Zion",
            "value": 4984525,
            "aliases": [
              "Zion National Park",
              "Zion NP"
            ]
          },
          {
            "name": "Yellowstone",
            "value": 4762988,
            "aliases": [
              "Yellowstone National Park",
              "Yellowstone NP"
            ]
          },
          {
            "name": "Grand Canyon",
            "value": 4430653,
            "aliases": [
              "The Grand Canyon",
              "Grand Canyon National Park",
              "Grand Canyon NP"
            ]
          },
          {
            "name": "Yosemite",
            "value": 4278413,
            "aliases": [
              "Yosemite National Park",
              "Yosemite NP"
            ]
          },
          {
            "name": "Rocky Mountain",
            "value": 4171431,
            "aliases": [
              "Rocky Mountain National Park",
              "Rocky Mountain NP",
              "Rocky Mountains",
              "RMNP"
            ]
          },
          {
            "name": "Acadia",
            "value": 4079318,
            "aliases": [
              "Acadia National Park",
              "Acadia NP"
            ]
          },
          {
            "name": "Grand Teton",
            "value": 3800648,
            "aliases": [
              "Grand Teton National Park",
              "Grand Teton NP",
              "Tetons",
              "Grand Tetons"
            ]
          },
          {
            "name": "Olympic",
            "value": 3584187,
            "aliases": [
              "Olympic National Park",
              "Olympic NP"
            ]
          },
          {
            "name": "Glacier",
            "value": 3136557,
            "aliases": [
              "Glacier National Park",
              "Glacier NP"
            ]
          }
        ],
        "source": [
          "https://www.nps.gov/orgs/1207/03-13-26-2025-visitation-statsitics.htm"
        ]
      }
    ]
  },
  {
    "title": "The Great Lakes",
    "blurb": "Use water surface area. Michigan and Huron count separately, as in NOAA’s figures.",
    "scene": "lakes",
    "rounds": [
      {
        "label": "Name a Great Lake",
        "metric": "Water surface area",
        "unit": "mi²",
        "direction": "desc",
        "ruleLabel": "Larger → smaller",
        "startHint": "Start with the largest lake you can name.",
        "nextHint": "Name a lake with less surface area than",
        "entries": [
          {
            "name": "Lake Superior",
            "value": 31700,
            "aliases": [
              "Superior"
            ]
          },
          {
            "name": "Lake Huron",
            "value": 23000,
            "aliases": [
              "Huron"
            ]
          },
          {
            "name": "Lake Michigan",
            "value": 22300,
            "aliases": [
              "Michigan"
            ]
          },
          {
            "name": "Lake Erie",
            "value": 9910,
            "aliases": [
              "Erie"
            ]
          },
          {
            "name": "Lake Ontario",
            "value": 7340,
            "aliases": [
              "Ontario"
            ]
          }
        ],
        "source": [
          "https://apps.glerl.noaa.gov/coastwatch/webdata/statistic/physical.html",
          "https://www.epa.gov/system/files/documents/2025-03/p1004icu.pdf#page=8"
        ]
      }
    ]
  },
  {
    "title": "NBA scoring leaders",
    "blurb": "Use the top ten by total points in the 2024–25 NBA regular season. Playoff points and points per game don’t count.",
    "scene": "basketball",
    "rounds": [
      {
        "label": "Name a top-ten NBA scorer",
        "metric": "Regular-season points",
        "unit": "points",
        "direction": "asc",
        "ruleLabel": "Fewer → more points",
        "startHint": "Start with a top-ten scorer near the bottom of the list.",
        "nextHint": "Name a player with more points than",
        "entries": [
          {
            "name": "Shai Gilgeous-Alexander",
            "value": 2484,
            "aliases": [
              "SGA",
              "S G A",
              "Shai",
              "Shai Gilgeous Alexander",
              "Gilgeous-Alexander"
            ]
          },
          {
            "name": "Anthony Edwards",
            "value": 2177,
            "aliases": [
              "Ant Edwards",
              "Ant",
              "Ant Man",
              "Ant-Man"
            ]
          },
          {
            "name": "Nikola Jokić",
            "value": 2071,
            "aliases": [
              "Nikola Jokic",
              "Jokic",
              "The Joker"
            ]
          },
          {
            "name": "Giannis Antetokounmpo",
            "value": 2036,
            "aliases": [
              "Giannis",
              "Antetokounmpo",
              "Greek Freak",
              "The Greek Freak"
            ]
          },
          {
            "name": "Jayson Tatum",
            "value": 1932,
            "aliases": [
              "Tatum",
              "Jason Tatum",
              "J Tatum"
            ]
          },
          {
            "name": "Devin Booker",
            "value": 1923,
            "aliases": [
              "Booker",
              "D Book",
              "DBook"
            ]
          },
          {
            "name": "Trae Young",
            "value": 1841,
            "aliases": [
              "Trae",
              "Ice Trae"
            ]
          },
          {
            "name": "Tyler Herro",
            "value": 1840,
            "aliases": [
              "Herro"
            ]
          },
          {
            "name": "Cade Cunningham",
            "value": 1830,
            "aliases": [
              "Cade",
              "Cunningham"
            ]
          },
          {
            "name": "James Harden",
            "value": 1802,
            "aliases": [
              "Harden",
              "The Beard"
            ]
          }
        ],
        "source": [
          "https://www.nba.com/news/nba-fantasy-2024-25-total-points-leaders",
          "https://www.nba.com/stats/leaders?Season=2024-25&SeasonType=Regular+Season&PerMode=Totals&StatCategory=PTS"
        ]
      }
    ]
  },
  {
    "title": "Box-office hits of 2024",
    "blurb": "Use Box Office Mojo’s top ten 2024 releases by worldwide box office, not just U.S. sales.",
    "scene": "cinema",
    "rounds": [
      {
        "label": "Name a top-ten movie",
        "metric": "Worldwide box office",
        "unit": "USD",
        "direction": "desc",
        "ruleLabel": "Higher → lower gross",
        "startHint": "Start with the biggest box-office hit you can name.",
        "nextHint": "Name a movie that grossed less than",
        "entries": [
          {
            "name": "Inside Out 2",
            "value": 1698863816,
            "aliases": [
              "Inside Out II",
              "Inside Out Two"
            ]
          },
          {
            "name": "Deadpool & Wolverine",
            "value": 1338073645,
            "aliases": [
              "Deadpool and Wolverine",
              "Deadpool 3",
              "Deadpool Wolverine"
            ]
          },
          {
            "name": "Moana 2",
            "value": 1059242164,
            "aliases": [
              "Moana II",
              "Moana Two",
              "Vaiana 2"
            ]
          },
          {
            "name": "Despicable Me 4",
            "value": 972021410,
            "aliases": [
              "Despicable Me IV",
              "Despicable Me Four"
            ]
          },
          {
            "name": "Wicked",
            "value": 764205567,
            "aliases": [
              "Wicked Part One",
              "Wicked Part 1",
              "Wicked 2024"
            ]
          },
          {
            "name": "Mufasa: The Lion King",
            "value": 722631756,
            "aliases": [
              "Mufasa",
              "Mufasa The Lion King"
            ]
          },
          {
            "name": "Dune: Part Two",
            "value": 714844358,
            "aliases": [
              "Dune 2",
              "Dune II",
              "Dune Part 2",
              "Dune Two"
            ]
          },
          {
            "name": "Godzilla x Kong: The New Empire",
            "value": 572050016,
            "aliases": [
              "Godzilla x Kong",
              "Godzilla and Kong The New Empire",
              "Godzilla Kong The New Empire",
              "Godzilla versus Kong The New Empire",
              "Godzilla X Kong New Empire"
            ]
          },
          {
            "name": "Kung Fu Panda 4",
            "value": 547946428,
            "aliases": [
              "Kung Fu Panda IV",
              "Kung Fu Panda Four"
            ]
          },
          {
            "name": "Sonic the Hedgehog 3",
            "value": 492162604,
            "aliases": [
              "Sonic 3",
              "Sonic Three",
              "Sonic the Hedgehog III",
              "Sonic the Hedgehog Three"
            ]
          }
        ],
        "source": [
          "https://www.boxofficemojo.com/year/world/2024/?grossesOption=totalGrosses"
        ]
      }
    ]
  },
  {
    "title": "The world’s busiest airports",
    "blurb": "Use the 2025 top ten by total passengers, domestic and international combined. Airport codes count.",
    "scene": "airports",
    "rounds": [
      {
        "label": "Name a top-ten airport",
        "metric": "2025 total passengers",
        "unit": "passengers",
        "direction": "desc",
        "ruleLabel": "More → fewer passengers",
        "startHint": "Start with the busiest airport you can name.",
        "nextHint": "Name an airport with fewer passengers than",
        "entries": [
          {
            "name": "Atlanta Hartsfield–Jackson",
            "value": 106302208,
            "aliases": [
              "ATL",
              "Atlanta",
              "Atlanta airport",
              "Atlanta Hartsfield Jackson International Airport",
              "Hartsfield Jackson",
              "Hartsfield-Jackson Atlanta International Airport",
              "Hartsfield Jackson Atlanta"
            ]
          },
          {
            "name": "Dubai International",
            "value": 95192160,
            "aliases": [
              "DXB",
              "Dubai International Airport",
              "Dubai Airport"
            ]
          },
          {
            "name": "Tokyo Haneda",
            "value": 91679814,
            "aliases": [
              "HND",
              "Haneda",
              "Haneda Airport",
              "Tokyo Haneda Airport",
              "Tokyo International Airport"
            ]
          },
          {
            "name": "Dallas/Fort Worth International",
            "value": 85660127,
            "aliases": [
              "DFW",
              "Dallas Fort Worth",
              "Dallas Fort Worth International Airport",
              "Dallas Fort Worth Airport",
              "DFW Airport"
            ]
          },
          {
            "name": "Shanghai Pudong",
            "value": 84994548,
            "aliases": [
              "PVG",
              "Pudong",
              "Pudong Airport",
              "Shanghai Pudong Airport",
              "Shanghai Pudong International Airport"
            ]
          },
          {
            "name": "Chicago O’Hare",
            "value": 84856018,
            "aliases": [
              "ORD",
              "O Hare",
              "Ohare",
              "O’Hare International Airport",
              "Chicago O Hare International",
              "Chicago O Hare Airport"
            ]
          },
          {
            "name": "London Heathrow",
            "value": 84482126,
            "aliases": [
              "LHR",
              "Heathrow",
              "Heathrow Airport",
              "London Heathrow Airport"
            ]
          },
          {
            "name": "Istanbul Airport",
            "value": 84437710,
            "aliases": [
              "IST",
              "Istanbul International Airport",
              "New Istanbul Airport",
              "İstanbul Havalimanı"
            ]
          },
          {
            "name": "Guangzhou Baiyun",
            "value": 83582952,
            "aliases": [
              "CAN",
              "Baiyun",
              "Baiyun Airport",
              "Guangzhou Baiyun International Airport"
            ]
          },
          {
            "name": "Denver International",
            "value": 82427962,
            "aliases": [
              "DEN",
              "DIA",
              "Denver",
              "Denver Airport",
              "Denver International Airport"
            ]
          }
        ],
        "source": [
          "https://aci.aero/resources/busiest-airports-in-the-world/",
          "https://aci.aero/2026/07/15/worlds-busiest-airports-atlanta-holds-asia-climbs-strong-demand-while-asia-pacific-growth-reshape-the-rankings/"
        ]
      }
    ]
  },
  {
    "title": "Disney’s ’90s animation era",
    "blurb": "Name original Walt Disney Animation features from 1989–1999, earliest to latest. Skip remakes, Pixar, and direct-to-video releases.",
    "scene": "animation",
    "rounds": [
      {
        "label": "Name an original Disney animated feature",
        "metric": "Original release year",
        "unit": "",
        "direction": "asc",
        "ruleLabel": "Earlier → later",
        "startHint": "Start with the earliest film you can name.",
        "nextHint": "Name a film released later than",
        "entries": [
          {
            "name": "Tarzan",
            "value": 1999,
            "aliases": [
              "Disney’s Tarzan",
              "Disney Tarzan",
              "Tarzan 1999"
            ]
          },
          {
            "name": "Mulan",
            "value": 1998,
            "aliases": [
              "Mulan 1998",
              "Disney Mulan"
            ]
          },
          {
            "name": "Hercules",
            "value": 1997,
            "aliases": [
              "Hercules 1997",
              "Disney Hercules"
            ]
          },
          {
            "name": "The Hunchback of Notre Dame",
            "value": 1996,
            "aliases": [
              "Hunchback of Notre Dame",
              "The Hunchback",
              "Hunchback"
            ]
          },
          {
            "name": "Pocahontas",
            "value": 1995,
            "aliases": [
              "Pocahontas 1995",
              "Disney Pocahontas"
            ]
          },
          {
            "name": "The Lion King",
            "value": 1994,
            "aliases": [
              "Lion King",
              "Lion King 1994",
              "The Lion King 1994"
            ]
          },
          {
            "name": "Aladdin",
            "value": 1992,
            "aliases": [
              "Aladdin 1992",
              "Disney Aladdin"
            ]
          },
          {
            "name": "Beauty and the Beast",
            "value": 1991,
            "aliases": [
              "Beauty & the Beast",
              "Beauty and the Beast 1991",
              "Beauty and Beast"
            ]
          },
          {
            "name": "The Rescuers Down Under",
            "value": 1990,
            "aliases": [
              "Rescuers Down Under",
              "Rescuers 2",
              "The Rescuers 2"
            ]
          },
          {
            "name": "The Little Mermaid",
            "value": 1989,
            "aliases": [
              "Little Mermaid",
              "Little Mermaid 1989",
              "The Little Mermaid 1989"
            ]
          }
        ],
        "source": [
          "https://d23.com/a-to-z/animated-features-classic/"
        ]
      }
    ]
  }
];
