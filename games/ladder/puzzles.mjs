import billionaires from './data/forbes-2025.mjs';
// Ladder: server-side daily puzzle bank. Do not import into the browser bundle.
// See puzzles-sources.md for scope, provenance, and authoring rules.
export default [
  {
    "title": "North American countries",
    "blurb": "All 23 independent countries, including Central America and the Caribbean.",
    "scene": "geography",
    "rounds": [
      {
        "label": "Name a North American country",
        "metric": "Land area (km²)",
        "unit": "km²",
        "direction": "desc",
        "ruleLabel": "largest → smallest",
        "startHint": "Start with the largest country you can name.",
        "nextHint": "Name a country with less land area than",
        "scope": "North American countries",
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
    "title": "Forbes’ 2025 top 10",
    "blurb": "The ten richest people on March 7, 2025.",
    "scene": "money",
    "rounds": [
      {
        "label": "Name someone from Forbes’ 2025 top ten",
        "metric": "Estimated net worth (USD)",
        "unit": "billion USD",
        "direction": "desc",
        "ruleLabel": "highest → lowest",
        "startHint": "Start with the richest person you know on the list.",
        "nextHint": "Name someone with a lower net worth than",
        "scope": "Forbes’ 2025 top 10",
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
    "blurb": "All 8 planets. Dwarf planets are excluded.",
    "scene": "space",
    "rounds": [
      {
        "label": "Name a planet",
        "metric": "Equatorial diameter (km)",
        "unit": "km",
        "direction": "asc",
        "ruleLabel": "smallest → largest",
        "startHint": "Start with the smallest planet you can name.",
        "nextHint": "Name a larger planet than",
        "scope": "8 planets",
        "entries": [
          {
            "name": "Jupiter",
            "value": 142984,
            "aliases": [
              "Planet Jupiter"
            ]
          },
          {
            "name": "Saturn",
            "value": 120536,
            "aliases": [
              "Planet Saturn"
            ]
          },
          {
            "name": "Uranus",
            "value": 51118,
            "aliases": [
              "Planet Uranus"
            ]
          },
          {
            "name": "Neptune",
            "value": 49528,
            "aliases": [
              "Planet Neptune"
            ]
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
            "aliases": [
              "Planet Venus"
            ]
          },
          {
            "name": "Mars",
            "value": 6792,
            "aliases": [
              "Planet Mars",
              "Red Planet",
              "The Red Planet"
            ]
          },
          {
            "name": "Mercury",
            "value": 4879,
            "aliases": [
              "Planet Mercury"
            ]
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
    "blurb": "12 system families through September 2026. Models in a family count once.",
    "scene": "arcade",
    "rounds": [
      {
        "label": "Name a Nintendo system family",
        "metric": "Consoles sold worldwide",
        "unit": "million units",
        "direction": "desc",
        "ruleLabel": "most → fewest",
        "startHint": "Start with the best-selling system you can name.",
        "nextHint": "Name a system that sold fewer units than",
        "scope": "12 Nintendo families",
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
              "Nintendo Switch Lite",
              "Switch OLED Model",
              "Nintendo Switch OLED Model",
              "OLED Switch",
              "Original Switch",
              "Nintendo OLED Switch",
              "Nintendo Original Switch",
              "Switch1",
              "Nintendo Switch1"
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
              "Nintendo DSi XL",
              "DSi LL",
              "NDS",
              "Nintendo DSi LL",
              "Nintendo NDS"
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
              "Gameboy Pocket",
              "Game Boy Light",
              "Gameboy Light",
              "Game Boy Colour",
              "Gameboy Colour",
              "Nintendo Game Boy",
              "Nintendo Gameboy",
              "Nintendo GB",
              "Nintendo Game Boy Color",
              "Nintendo Gameboy Color",
              "Nintendo GBC",
              "Nintendo Game Boy Pocket",
              "Nintendo Gameboy Pocket",
              "Nintendo Game Boy Light",
              "Nintendo Gameboy Light",
              "Nintendo Game Boy Colour",
              "Nintendo Gameboy Colour",
              "GB Color",
              "Nintendo GB Color",
              "GB Colour",
              "Nintendo GB Colour",
              "GB Pocket",
              "Nintendo GB Pocket"
            ]
          },
          {
            "name": "Wii",
            "value": 101.63,
            "aliases": [
              "Nintendo Wii",
              "Wii Mini",
              "Wii Family Edition",
              "Nintendo Wii Mini",
              "Nintendo Wii Family Edition"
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
              "Game Boy Micro",
              "Gameboy Advance SP",
              "GBASP",
              "Gameboy Micro",
              "GB Micro",
              "GBM",
              "Nintendo Game Boy Advance",
              "Nintendo Gameboy Advance",
              "Nintendo GBA",
              "Nintendo Game Boy Advance SP",
              "Nintendo GBA SP",
              "Nintendo Game Boy Micro",
              "Nintendo Gameboy Advance SP",
              "Nintendo GBASP",
              "Nintendo Gameboy Micro",
              "Nintendo GB Micro",
              "Nintendo GBM",
              "Game Boy SP",
              "Nintendo Game Boy SP",
              "Gameboy SP",
              "Nintendo Gameboy SP",
              "GB Advance",
              "Nintendo GB Advance",
              "GBA Micro",
              "Nintendo GBA Micro"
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
              "New 2DS XL",
              "3DS LL",
              "New 3DS LL",
              "New 2DS LL",
              "New Nintendo 3DS LL",
              "New Nintendo 2DS LL",
              "2DS XL",
              "N3DS",
              "Nintendo New 3DS",
              "Nintendo New 3DS XL",
              "Nintendo New 2DS XL",
              "Nintendo 3DS LL",
              "Nintendo New 3DS LL",
              "Nintendo New 2DS LL",
              "Nintendo 2DS XL",
              "Nintendo N3DS",
              "New 2DS",
              "Nintendo New 2DS",
              "New3DS",
              "Nintendo New3DS",
              "New2DS",
              "Nintendo New2DS",
              "New Nintendo 2DS"
            ]
          },
          {
            "name": "Nintendo Entertainment System",
            "value": 61.91,
            "aliases": [
              "NES",
              "Nintendo NES",
              "Famicom",
              "Family Computer",
              "NES 101",
              "Famicom AV",
              "Nintendo Famicom",
              "Nintendo Family Computer",
              "Nintendo NES 101",
              "Nintendo Famicom AV"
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
              "Super Family Computer",
              "SuperNES",
              "SuperNintendo",
              "SFC",
              "Nintendo SNES",
              "Nintendo Super NES",
              "Nintendo Super Famicom",
              "Nintendo Super Family Computer",
              "Nintendo SuperNES",
              "Nintendo SFC"
            ]
          },
          {
            "name": "Nintendo 64",
            "value": 32.93,
            "aliases": [
              "N64",
              "64",
              "Nintendo64",
              "N 64",
              "Nintendo N64",
              "Nintendo N 64"
            ]
          },
          {
            "name": "Nintendo Switch 2",
            "value": 26.35,
            "aliases": [
              "Switch 2",
              "Switch2",
              "Nintendo Switch2",
              "Switch Two",
              "Switch II",
              "Nintendo Switch Two",
              "Nintendo Switch II"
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
              "Nintendo Game Cube",
              "GC",
              "Nintendo GCN",
              "Nintendo NGC",
              "Nintendo GC"
            ]
          },
          {
            "name": "Wii U",
            "value": 13.56,
            "aliases": [
              "WiiU",
              "Nintendo Wii U",
              "Nintendo WiiU",
              "Wii U Deluxe",
              "Nintendo Wii U Deluxe"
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
    "blurb": "All 50 states. D.C. and territories are excluded.",
    "scene": "states",
    "rounds": [
      {
        "label": "Name a U.S. state",
        "metric": "Residents in the 2020 Census",
        "unit": "people",
        "direction": "asc",
        "ruleLabel": "fewest → most",
        "startHint": "Start with the least populous state you can name.",
        "nextHint": "Name a state with more people than",
        "scope": "50 states · 2020 Census",
        "entries": [
          {
            "name": "California",
            "value": 39538223,
            "aliases": [
              "CA",
              "C.A."
            ]
          },
          {
            "name": "Texas",
            "value": 29145505,
            "aliases": [
              "TX",
              "T.X."
            ]
          },
          {
            "name": "Florida",
            "value": 21538187,
            "aliases": [
              "FL",
              "F.L."
            ]
          },
          {
            "name": "New York",
            "value": 20201249,
            "aliases": [
              "NY",
              "New York State",
              "State of New York",
              "N.Y."
            ]
          },
          {
            "name": "Pennsylvania",
            "value": 13002700,
            "aliases": [
              "PA",
              "Penn",
              "P.A."
            ]
          },
          {
            "name": "Illinois",
            "value": 12812508,
            "aliases": [
              "IL",
              "I.L."
            ]
          },
          {
            "name": "Ohio",
            "value": 11799448,
            "aliases": [
              "OH",
              "O.H."
            ]
          },
          {
            "name": "Georgia",
            "value": 10711908,
            "aliases": [
              "GA",
              "G.A."
            ]
          },
          {
            "name": "North Carolina",
            "value": 10439388,
            "aliases": [
              "NC",
              "N.C."
            ]
          },
          {
            "name": "Michigan",
            "value": 10077331,
            "aliases": [
              "MI",
              "M.I."
            ]
          },
          {
            "name": "New Jersey",
            "value": 9288994,
            "aliases": [
              "NJ",
              "N.J."
            ]
          },
          {
            "name": "Virginia",
            "value": 8631393,
            "aliases": [
              "VA",
              "V.A."
            ]
          },
          {
            "name": "Washington",
            "value": 7705281,
            "aliases": [
              "WA",
              "Washington State",
              "State of Washington",
              "W.A."
            ]
          },
          {
            "name": "Arizona",
            "value": 7151502,
            "aliases": [
              "AZ",
              "A.Z."
            ]
          },
          {
            "name": "Massachusetts",
            "value": 7029917,
            "aliases": [
              "MA",
              "M.A."
            ]
          },
          {
            "name": "Tennessee",
            "value": 6910840,
            "aliases": [
              "TN",
              "T.N."
            ]
          },
          {
            "name": "Indiana",
            "value": 6785528,
            "aliases": [
              "IN",
              "I.N."
            ]
          },
          {
            "name": "Maryland",
            "value": 6177224,
            "aliases": [
              "MD",
              "M.D."
            ]
          },
          {
            "name": "Missouri",
            "value": 6154913,
            "aliases": [
              "MO",
              "M.O."
            ]
          },
          {
            "name": "Wisconsin",
            "value": 5893718,
            "aliases": [
              "WI",
              "W.I."
            ]
          },
          {
            "name": "Colorado",
            "value": 5773714,
            "aliases": [
              "CO",
              "C.O."
            ]
          },
          {
            "name": "Minnesota",
            "value": 5706494,
            "aliases": [
              "MN",
              "M.N."
            ]
          },
          {
            "name": "South Carolina",
            "value": 5118425,
            "aliases": [
              "SC",
              "S.C."
            ]
          },
          {
            "name": "Alabama",
            "value": 5024279,
            "aliases": [
              "AL",
              "A.L."
            ]
          },
          {
            "name": "Louisiana",
            "value": 4657757,
            "aliases": [
              "LA",
              "L.A."
            ]
          },
          {
            "name": "Kentucky",
            "value": 4505836,
            "aliases": [
              "KY",
              "K.Y."
            ]
          },
          {
            "name": "Oregon",
            "value": 4237256,
            "aliases": [
              "OR",
              "O.R."
            ]
          },
          {
            "name": "Oklahoma",
            "value": 3959353,
            "aliases": [
              "OK",
              "O.K."
            ]
          },
          {
            "name": "Connecticut",
            "value": 3605944,
            "aliases": [
              "CT",
              "C.T."
            ]
          },
          {
            "name": "Utah",
            "value": 3271616,
            "aliases": [
              "UT",
              "U.T."
            ]
          },
          {
            "name": "Iowa",
            "value": 3190369,
            "aliases": [
              "IA",
              "I.A."
            ]
          },
          {
            "name": "Nevada",
            "value": 3104614,
            "aliases": [
              "NV",
              "N.V."
            ]
          },
          {
            "name": "Arkansas",
            "value": 3011524,
            "aliases": [
              "AR",
              "A.R."
            ]
          },
          {
            "name": "Mississippi",
            "value": 2961279,
            "aliases": [
              "MS",
              "M.S."
            ]
          },
          {
            "name": "Kansas",
            "value": 2937880,
            "aliases": [
              "KS",
              "K.S."
            ]
          },
          {
            "name": "New Mexico",
            "value": 2117522,
            "aliases": [
              "NM",
              "N.M."
            ]
          },
          {
            "name": "Nebraska",
            "value": 1961504,
            "aliases": [
              "NE",
              "N.E."
            ]
          },
          {
            "name": "Idaho",
            "value": 1839106,
            "aliases": [
              "ID",
              "I.D."
            ]
          },
          {
            "name": "West Virginia",
            "value": 1793716,
            "aliases": [
              "WV",
              "W.V."
            ]
          },
          {
            "name": "Hawaii",
            "value": 1455271,
            "aliases": [
              "HI",
              "Hawaiʻi",
              "Hawai’i",
              "H.I."
            ]
          },
          {
            "name": "New Hampshire",
            "value": 1377529,
            "aliases": [
              "NH",
              "N.H."
            ]
          },
          {
            "name": "Maine",
            "value": 1362359,
            "aliases": [
              "ME",
              "M.E."
            ]
          },
          {
            "name": "Rhode Island",
            "value": 1097379,
            "aliases": [
              "RI",
              "R.I."
            ]
          },
          {
            "name": "Montana",
            "value": 1084225,
            "aliases": [
              "MT",
              "M.T."
            ]
          },
          {
            "name": "Delaware",
            "value": 989948,
            "aliases": [
              "DE",
              "D.E."
            ]
          },
          {
            "name": "South Dakota",
            "value": 886667,
            "aliases": [
              "SD",
              "S.D."
            ]
          },
          {
            "name": "North Dakota",
            "value": 779094,
            "aliases": [
              "ND",
              "N.D."
            ]
          },
          {
            "name": "Alaska",
            "value": 733391,
            "aliases": [
              "AK",
              "A.K."
            ]
          },
          {
            "name": "Vermont",
            "value": 643077,
            "aliases": [
              "VT",
              "V.T."
            ]
          },
          {
            "name": "Wyoming",
            "value": 576851,
            "aliases": [
              "WY",
              "W.Y."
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
    "title": "U.S. national parks",
    "blurb": "All 63 national parks, including those in U.S. territories.",
    "scene": "parks",
    "rounds": [
      {
        "label": "Name a U.S. national park",
        "metric": "Recreation visits in 2025",
        "unit": "visits",
        "direction": "desc",
        "ruleLabel": "most → fewest",
        "startHint": "Start with the busiest park you can name.",
        "nextHint": "Name a park with fewer visits than",
        "scope": "63 U.S. parks in 2025",
        "entries": [
          {"name": "Great Smoky Mountains", "value": 11527939, "aliases": ["Great Smoky Mountains National Park", "Smoky Mountains", "The Smokies", "Smokies", "Great Smokies", "Great Smoky Mountains NP", "GSMNP", "Great Smokey Mountains", "Great Smokey Mountains National Park", "Smokey Mountains", "Great Smokey Mountains NP", "Smoky Mountains National Park"]},
          {"name": "Zion", "value": 4984525, "aliases": ["Zion National Park", "Zion NP", "Zions"]},
          {"name": "Yellowstone", "value": 4762988, "aliases": ["Yellowstone National Park", "Yellowstone NP"]},
          {"name": "Grand Canyon", "value": 4430653, "aliases": ["The Grand Canyon", "Grand Canyon National Park", "Grand Canyon NP"]},
          {"name": "Yosemite", "value": 4278413, "aliases": ["Yosemite National Park", "Yosemite NP"]},
          {"name": "Rocky Mountain", "value": 4171431, "aliases": ["Rocky Mountain National Park", "Rocky Mountain NP", "Rocky Mountains", "RMNP", "Rocky Mountains National Park", "The Rockies", "Rockies"]},
          {"name": "Acadia", "value": 4079318, "aliases": ["Acadia National Park", "Acadia NP"]},
          {"name": "Grand Teton", "value": 3800648, "aliases": ["Grand Teton National Park", "Grand Teton NP", "Tetons", "Grand Tetons", "Grand Tetons National Park", "GTNP", "The Tetons", "Grand Tetons NP"]},
          {"name": "Olympic", "value": 3584187, "aliases": ["Olympic National Park", "Olympic NP"]},
          {"name": "Glacier", "value": 3136557, "aliases": ["Glacier National Park", "Glacier NP"]},
          {"name": "Cuyahoga Valley", "value": 3025325, "aliases": ["Cuyahoga Valley National Park", "Cuyahoga Valley NP", "Cuyahoga", "CVNP"]},
          {"name": "Joshua Tree", "value": 2932644, "aliases": ["Joshua Tree National Park", "Joshua Tree NP", "J Tree", "JTNP"]},
          {"name": "Indiana Dunes", "value": 2629497, "aliases": ["Indiana Dunes National Park", "Indiana Dunes NP"]},
          {"name": "Hot Springs", "value": 2494611, "aliases": ["Hot Springs National Park", "Hot Springs NP"]},
          {"name": "Gateway Arch", "value": 2209028, "aliases": ["Gateway Arch National Park", "Gateway Arch NP", "The Arch", "St Louis Arch", "Saint Louis Arch", "St Louis Gateway Arch"]},
          {"name": "Bryce Canyon", "value": 1967367, "aliases": ["Bryce Canyon National Park", "Bryce Canyon NP", "Bryce"]},
          {"name": "New River Gorge", "value": 1958440, "aliases": ["New River Gorge National Park and Preserve", "New River Gorge National Park", "New River Gorge NP", "New River Gorge National Park & Preserve", "New River Gorge NP and Preserve", "New River Gorge NP & Preserve", "New River Gorge NP & PRES"]},
          {"name": "Hawaiʻi Volcanoes", "value": 1877854, "aliases": ["Hawaiʻi Volcanoes National Park", "Hawaiʻi Volcanoes NP", "Hawaii Volcanoes", "Hawaiian Volcanoes", "Hawaii Volcano", "Volcanoes", "Hawaii Volcanoes NP", "Hawaii Volcanoes National Park", "Hawaiian Volcanoes National Park", "Hawaii Volcanos", "Hawai’i Volcano National Park", "Hawaii Volcanos National Park"]},
          {"name": "Shenandoah", "value": 1682152, "aliases": ["Shenandoah National Park", "Shenandoah NP"]},
          {"name": "Mount Rainier", "value": 1635342, "aliases": ["Mount Rainier National Park", "Mount Rainier NP", "Mt Rainier", "Rainier", "Mt Rainier National Park", "Mt Rainier NP"]},
          {"name": "Arches", "value": 1511740, "aliases": ["Arches National Park", "Arches NP"]},
          {"name": "Capitol Reef", "value": 1388476, "aliases": ["Capitol Reef National Park", "Capitol Reef NP"]},
          {"name": "Sequoia", "value": 1378337, "aliases": ["Sequoia National Park", "Sequoia NP"]},
          {"name": "Death Valley", "value": 1320134, "aliases": ["Death Valley National Park", "Death Valley NP"]},
          {"name": "Redwood", "value": 1202480, "aliases": ["Redwood National Park", "Redwood NP", "Redwoods", "Redwood National and State Parks", "Redwoods National Park"]},
          {"name": "Badlands", "value": 1139361, "aliases": ["Badlands National Park", "Badlands NP", "The Badlands"]},
          {"name": "Haleakalā", "value": 853711, "aliases": ["Haleakalā National Park", "Haleakalā NP"]},
          {"name": "Saguaro", "value": 847749, "aliases": ["Saguaro National Park", "Saguaro NP"]},
          {"name": "Canyonlands", "value": 796057, "aliases": ["Canyonlands National Park", "Canyonlands NP"]},
          {"name": "Kings Canyon", "value": 779791, "aliases": ["Kings Canyon National Park", "Kings Canyon NP"]},
          {"name": "Everglades", "value": 778198, "aliases": ["Everglades National Park", "Everglades NP", "The Everglades"]},
          {"name": "Glacier Bay", "value": 740044, "aliases": ["Glacier Bay National Park and Preserve", "Glacier Bay National Park", "Glacier Bay NP", "Glacier Bay National Park & Preserve", "Glacier Bay NP and Preserve", "Glacier Bay NP & Preserve", "Glacier Bay NP & PRES"]},
          {"name": "Theodore Roosevelt", "value": 729893, "aliases": ["Theodore Roosevelt National Park", "Theodore Roosevelt NP", "Teddy Roosevelt"]},
          {"name": "Mammoth Cave", "value": 660734, "aliases": ["Mammoth Cave National Park", "Mammoth Cave NP", "Mammoth Caves"]},
          {"name": "White Sands", "value": 659742, "aliases": ["White Sands National Park", "White Sands NP"]},
          {"name": "Crater Lake", "value": 632242, "aliases": ["Crater Lake National Park", "Crater Lake NP"]},
          {"name": "Wind Cave", "value": 606258, "aliases": ["Wind Cave National Park", "Wind Cave NP"]},
          {"name": "Big Bend", "value": 568104, "aliases": ["Big Bend National Park", "Big Bend NP"]},
          {"name": "Denali", "value": 543300, "aliases": ["Denali National Park and Preserve", "Denali National Park", "Denali NP", "Denali National Park & Preserve", "Denali NP and Preserve", "Denali NP & Preserve", "Denali NP & PRES"]},
          {"name": "Lassen Volcanic", "value": 504777, "aliases": ["Lassen Volcanic National Park", "Lassen Volcanic NP", "Lassen", "Mount Lassen", "Lassen National Park"]},
          {"name": "Biscayne", "value": 486567, "aliases": ["Biscayne National Park", "Biscayne NP", "Biscayne Bay"]},
          {"name": "Virgin Islands", "value": 471074, "aliases": ["Virgin Islands National Park", "Virgin Islands NP", "US Virgin Islands", "U.S. Virgin Islands", "US Virgin Islands National Park", "American Virgin Islands", "U.S. Virgin Islands National Park", "U.S. Virgin Islands NP", "USVI National Park"]},
          {"name": "Mesa Verde", "value": 463130, "aliases": ["Mesa Verde National Park", "Mesa Verde NP"]},
          {"name": "Great Sand Dunes", "value": 432498, "aliases": ["Great Sand Dunes National Park and Preserve", "Great Sand Dunes National Park", "Great Sand Dunes NP", "Sand Dunes", "Great Sand Dunes National Park & Preserve", "Great Sand Dunes NP and Preserve", "Great Sand Dunes NP & Preserve", "Great Sand Dunes NP & PRES"]},
          {"name": "Kenai Fjords", "value": 425369, "aliases": ["Kenai Fjords National Park", "Kenai Fjords NP"]},
          {"name": "Carlsbad Caverns", "value": 410778, "aliases": ["Carlsbad Caverns National Park", "Carlsbad Caverns NP", "Carlsbad", "Carlsbad Cavern"]},
          {"name": "Pinnacles", "value": 343208, "aliases": ["Pinnacles National Park", "Pinnacles NP"]},
          {"name": "Petrified Forest", "value": 315951, "aliases": ["Petrified Forest National Park", "Petrified Forest NP"]},
          {"name": "Congaree", "value": 287833, "aliases": ["Congaree National Park", "Congaree NP"]},
          {"name": "Black Canyon of the Gunnison", "value": 250086, "aliases": ["Black Canyon of the Gunnison National Park", "Black Canyon of the Gunnison NP", "Black Canyon", "Black Canyon of Gunnison", "Gunnison", "Black Canyon National Park"]},
          {"name": "Channel Islands", "value": 227186, "aliases": ["Channel Islands National Park", "Channel Islands NP"]},
          {"name": "Guadalupe Mountains", "value": 206423, "aliases": ["Guadalupe Mountains National Park", "Guadalupe Mountains NP", "Guadalupe", "Guadalupe Mountain"]},
          {"name": "Voyageurs", "value": 206326, "aliases": ["Voyageurs National Park", "Voyageurs NP", "Voyagers"]},
          {"name": "Great Basin", "value": 161210, "aliases": ["Great Basin National Park", "Great Basin NP"]},
          {"name": "Wrangell-St. Elias", "value": 108840, "aliases": ["Wrangell-St. Elias National Park and Preserve", "Wrangell-St. Elias National Park", "Wrangell-St. Elias NP", "Wrangell Saint Elias", "Wrangell Saint Elias National Park", "Wrangell", "Wrangell-St. Elias National Park & Preserve", "Wrangell-St. Elias NP and Preserve", "Wrangell-St. Elias NP & Preserve", "Wrangell-St. Elias NP & PRES", "Wrangell Saint Elias National Park and Preserve"]},
          {"name": "Dry Tortugas", "value": 89355, "aliases": ["Dry Tortugas National Park", "Dry Tortugas NP"]},
          {"name": "North Cascades", "value": 46925, "aliases": ["North Cascades National Park", "North Cascades NP"]},
          {"name": "American Samoa", "value": 43258, "aliases": ["National Park of American Samoa", "American Samoa National Park", "American Samoa NP", "National Park American Samoa", "NP of American Samoa"]},
          {"name": "Katmai", "value": 34479, "aliases": ["Katmai National Park and Preserve", "Katmai National Park", "Katmai NP", "Katmai National Park & Preserve", "Katmai NP and Preserve", "Katmai NP & Preserve", "Katmai NP & PRES"]},
          {"name": "Isle Royale", "value": 29091, "aliases": ["Isle Royale National Park", "Isle Royale NP"]},
          {"name": "Lake Clark", "value": 19778, "aliases": ["Lake Clark National Park and Preserve", "Lake Clark National Park", "Lake Clark NP", "Lake Clark National Park & Preserve", "Lake Clark NP and Preserve", "Lake Clark NP & Preserve", "Lake Clark NP & PRES"]},
          {"name": "Gates of the Arctic", "value": 14923, "aliases": ["Gates of the Arctic National Park and Preserve", "Gates of the Arctic National Park", "Gates of the Arctic NP", "Gates of Arctic", "Gates of the Artic", "Gates of Arctic National Park", "Gates of the Arctic National Park & Preserve", "Gates of the Arctic NP and Preserve", "Gates of the Arctic NP & Preserve", "Gates of the Arctic NP & PRES"]},
          {"name": "Kobuk Valley", "value": 7786, "aliases": ["Kobuk Valley National Park", "Kobuk Valley NP"]}
        ],
        "source": [
          "https://irma.nps.gov/Stats/Reports/National",
          "https://statranker.org/nature/most-visited-u-s-national-parks-in-2025-rankings-and-visitor-trends/",
          "https://www.nps.gov/orgs/1207/03-13-26-2025-visitation-statsitics.htm"
        ]
      }
    ]
  },
  {
    "title": "The Great Lakes",
    "blurb": "All 5 lakes. Count Michigan and Huron separately.",
    "scene": "lakes",
    "rounds": [
      {
        "label": "Name a Great Lake",
        "metric": "Surface area (mi²)",
        "unit": "mi²",
        "direction": "desc",
        "ruleLabel": "largest → smallest",
        "startHint": "Start with the largest lake you can name.",
        "nextHint": "Name a lake with less surface area than",
        "scope": "5 Great Lakes",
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
    "title": "NBA scorers",
    "blurb": "All 560 players with at least one point. Add up all teams.",
    "scene": "basketball",
    "rounds": [
      {
        "label": "Name an NBA player who scored",
        "metric": "Total points in the 2024–25 regular season",
        "unit": "points",
        "direction": "asc",
        "ruleLabel": "fewest → most",
        "startHint": "Start with the lowest scorer you can name.",
        "nextHint": "Name a player with more points than",
        "scope": "2024–25 NBA scorers",
        "entries": [
          {"name": "Shai Gilgeous-Alexander", "value": 2484, "aliases": ["SGA", "S G A", "Shai", "Gilgeous-Alexander", "Shai GilgeousAlexander", "GilgeousAlexander"]},
          {"name": "Anthony Edwards", "value": 2177, "aliases": ["Ant Edwards", "Ant", "Ant Man"]},
          {"name": "Nikola Jokić", "value": 2071, "aliases": ["Jokic", "The Joker", "Joker", "Nikola Jokich"]},
          {"name": "Giannis Antetokounmpo", "value": 2036, "aliases": ["Giannis", "Antetokounmpo", "Greek Freak", "The Greek Freak", "Giannis Antetokounpo"]},
          {"name": "Jayson Tatum", "value": 1932, "aliases": ["Tatum", "Jason Tatum", "J Tatum"]},
          {"name": "Devin Booker", "value": 1923, "aliases": ["Booker", "D Book", "DBook", "Book"]},
          {"name": "Trae Young", "value": 1841, "aliases": ["Trae", "Ice Trae"]},
          {"name": "Tyler Herro", "value": 1840, "aliases": ["Herro"]},
          {"name": "Cade Cunningham", "value": 1830, "aliases": ["Cade", "Cunningham"]},
          {"name": "James Harden", "value": 1802, "aliases": ["Harden", "The Beard"]},
          {"name": "Karl-Anthony Towns", "value": 1759, "aliases": ["Towns", "KarlAnthony Towns", "KAT", "K A T", "Karl Towns"]},
          {"name": "Zach LaVine", "value": 1724, "aliases": ["LaVine"]},
          {"name": "Jalen Green", "value": 1723},
          {"name": "Stephen Curry", "value": 1718, "aliases": ["Steph Curry", "Steph", "Steph Curry II", "Stephen Curry II", "Wardell Stephen Curry", "Chef Curry"]},
          {"name": "DeMar DeRozan", "value": 1710, "aliases": ["DeRozan", "DeMar De Rozan", "De Rozan"]},
          {"name": "LeBron James", "value": 1710, "aliases": ["LeBron", "Le Bron James", "King James", "LBJ", "Bron", "LeBron James Sr", "LeBron Raymone James"]},
          {"name": "Donovan Mitchell", "value": 1701, "aliases": ["Spida", "Donovan Mitchell Jr"]},
          {"name": "Jalen Brunson", "value": 1690, "aliases": ["Brunson"]},
          {"name": "Kevin Durant", "value": 1647, "aliases": ["Durant", "KD", "K D", "Kevin Wayne Durant"]},
          {"name": "Jaren Jackson Jr.", "value": 1641, "aliases": ["Jaren Jackson", "JJJ", "J J J"]},
          {"name": "Pascal Siakam", "value": 1578, "aliases": ["Siakam"]},
          {"name": "Darius Garland", "value": 1544, "aliases": ["Garland"]},
          {"name": "Coby White", "value": 1509},
          {"name": "Jalen Williams", "value": 1490, "aliases": ["JDub", "J Dub"]},
          {"name": "Austin Reaves", "value": 1475, "aliases": ["Reaves"]},
          {"name": "De'Aaron Fox", "value": 1459, "aliases": ["Fox", "De Aaron Fox"]},
          {"name": "Alperen Sengun", "value": 1451, "aliases": ["Sengun"]},
          {"name": "Franz Wagner", "value": 1449},
          {"name": "Damian Lillard", "value": 1447, "aliases": ["Lillard", "Dame", "Dame Lillard", "Dame Time"]},
          {"name": "Mikal Bridges", "value": 1444},
          {"name": "Jamal Murray", "value": 1436},
          {"name": "Bam Adebayo", "value": 1410, "aliases": ["Adebayo", "Bam"]},
          {"name": "Luka Dončić", "value": 1408, "aliases": ["Dončić", "Luka Donchich"]},
          {"name": "Jaylen Brown", "value": 1398},
          {"name": "Michael Porter Jr.", "value": 1398, "aliases": ["Michael Porter", "MPJ", "M P J"]},
          {"name": "Jordan Poole", "value": 1391, "aliases": ["Poole"]},
          {"name": "Tyrese Maxey", "value": 1369, "aliases": ["Maxey"]},
          {"name": "Tyrese Haliburton", "value": 1359, "aliases": ["Haliburton", "Tyrese Halliburton", "Halliburton"]},
          {"name": "Nikola Vučević", "value": 1349, "aliases": ["Vučević"]},
          {"name": "Anfernee Simons", "value": 1348, "aliases": ["Simons"]},
          {"name": "Ivica Zubac", "value": 1340, "aliases": ["Zubac"]},
          {"name": "Domantas Sabonis", "value": 1337, "aliases": ["Sabonis"]},
          {"name": "Malik Beasley", "value": 1336, "aliases": ["Beasley"]},
          {"name": "Shaedon Sharpe", "value": 1335},
          {"name": "OG Anunoby", "value": 1332, "aliases": ["Anunoby", "O G Anunoby"]},
          {"name": "Desmond Bane", "value": 1327, "aliases": ["Bane"]},
          {"name": "Evan Mobley", "value": 1316},
          {"name": "Norman Powell", "value": 1306},
          {"name": "Miles Bridges", "value": 1300},
          {"name": "Julius Randle", "value": 1288, "aliases": ["Randle"]},
          {"name": "Anthony Davis", "value": 1261, "aliases": ["AD", "A D", "Anthony Davis Jr"]},
          {"name": "Scottie Barnes", "value": 1252},
          {"name": "Derrick White", "value": 1248},
          {"name": "Kyrie Irving", "value": 1234, "aliases": ["Irving", "Kyrie", "Uncle Drew"]},
          {"name": "RJ Barrett", "value": 1223, "aliases": ["Barrett", "R J Barrett"]},
          {"name": "Deni Avdija", "value": 1219, "aliases": ["Avdija"]},
          {"name": "Christian Braun", "value": 1218, "aliases": ["Braun"]},
          {"name": "Paolo Banchero", "value": 1191, "aliases": ["Banchero"]},
          {"name": "Stephon Castle", "value": 1190, "aliases": ["Castle"]},
          {"name": "LaMelo Ball", "value": 1184, "aliases": ["LaMelo", "La Melo Ball"]},
          {"name": "CJ McCollum", "value": 1183, "aliases": ["McCollum", "C J McCollum"]},
          {"name": "Collin Sexton", "value": 1159, "aliases": ["Sexton"]},
          {"name": "Ja Morant", "value": 1159, "aliases": ["Morant", "Ja"]},
          {"name": "Bennedict Mathurin", "value": 1156, "aliases": ["Mathurin"]},
          {"name": "Payton Pritchard", "value": 1144, "aliases": ["Pritchard"]},
          {"name": "Naz Reid", "value": 1138, "aliases": ["Reid"]},
          {"name": "Keyonte George", "value": 1125},
          {"name": "Trey Murphy III", "value": 1124, "aliases": ["Trey Murphy", "Murphy"]},
          {"name": "Myles Turner", "value": 1120, "aliases": ["Turner"]},
          {"name": "Malik Monk", "value": 1117, "aliases": ["Monk"]},
          {"name": "Victor Wembanyama", "value": 1116, "aliases": ["Wembanyama", "Wemby", "Victor Wemby"]},
          {"name": "Jarrett Allen", "value": 1103},
          {"name": "Quentin Grimes", "value": 1092, "aliases": ["Grimes"]},
          {"name": "De'Andre Hunter", "value": 1088, "aliases": ["De Andre Hunter"]},
          {"name": "Andrew Wiggins", "value": 1078},
          {"name": "Dyson Daniels", "value": 1073, "aliases": ["Daniels"]},
          {"name": "Cameron Johnson", "value": 1070, "aliases": ["Cam Johnson"]},
          {"name": "Dillon Brooks", "value": 1053},
          {"name": "Josh Hart", "value": 1051, "aliases": ["Hart"]},
          {"name": "Brook Lopez", "value": 1041, "aliases": ["Lopez"]},
          {"name": "Devin Vassell", "value": 1041, "aliases": ["Vassell"]},
          {"name": "Josh Giddey", "value": 1022, "aliases": ["Giddey"]},
          {"name": "Harrison Barnes", "value": 1011},
          {"name": "Klay Thompson", "value": 1005, "aliases": ["Klay"]},
          {"name": "Tobias Harris", "value": 1002},
          {"name": "Jaden McDaniels", "value": 1000},
          {"name": "Russell Westbrook", "value": 994, "aliases": ["Westbrook", "Russ Westbrook"]},
          {"name": "Onyeka Okongwu", "value": 988, "aliases": ["Okongwu"]},
          {"name": "Dennis Schröder", "value": 980, "aliases": ["Schröder", "Dennis Schroeder", "Schroeder"]},
          {"name": "Keldon Johnson", "value": 979},
          {"name": "Amen Thompson", "value": 970},
          {"name": "Jimmy Butler III", "value": 964, "aliases": ["Jimmy Butler"]},
          {"name": "Kyle Kuzma", "value": 964, "aliases": ["Kuzma"]},
          {"name": "Keegan Murray", "value": 942},
          {"name": "Zaccharie Risacher", "value": 942, "aliases": ["Risacher"]},
          {"name": "Jalen Duren", "value": 918, "aliases": ["Duren"]},
          {"name": "Aaron Wiggins", "value": 914},
          {"name": "Naji Marshall", "value": 914, "aliases": ["Marshall"]},
          {"name": "Buddy Hield", "value": 912, "aliases": ["Hield"]},
          {"name": "Kelly Oubre Jr.", "value": 906, "aliases": ["Kelly Oubre", "Oubre"]},
          {"name": "Bradley Beal", "value": 902, "aliases": ["Beal"]},
          {"name": "Lauri Markkanen", "value": 892, "aliases": ["Markkanen"]},
          {"name": "Toumani Camara", "value": 882, "aliases": ["Camara"]},
          {"name": "Ty Jerome", "value": 878, "aliases": ["Jerome"]},
          {"name": "Spencer Dinwiddie", "value": 872, "aliases": ["Dinwiddie"]},
          {"name": "Alex Sarr", "value": 869, "aliases": ["Sarr"]},
          {"name": "Rudy Gobert", "value": 866, "aliases": ["Gobert"]},
          {"name": "Fred VanVleet", "value": 844, "aliases": ["VanVleet", "Fred Van Vleet", "Van Vleet"]},
          {"name": "Tim Hardaway Jr.", "value": 844, "aliases": ["Tim Hardaway", "Hardaway"]},
          {"name": "Jonas Valanciunas", "value": 843, "aliases": ["Valanciunas"]},
          {"name": "Keon Johnson", "value": 839},
          {"name": "Scoot Henderson", "value": 837, "aliases": ["Henderson"]},
          {"name": "P.J. Washington", "value": 836, "aliases": ["PJ Washington"]},
          {"name": "Obi Toppin", "value": 833},
          {"name": "Tyus Jones", "value": 829},
          {"name": "Gary Trent Jr.", "value": 824, "aliases": ["Gary Trent", "Trent"]},
          {"name": "Jakob Poeltl", "value": 824, "aliases": ["Poeltl"]},
          {"name": "Jaylen Wells", "value": 823, "aliases": ["Wells"]},
          {"name": "Kristaps Porziņģis", "value": 818, "aliases": ["Porziņģis", "Kristaps"]},
          {"name": "Duncan Robinson", "value": 817},
          {"name": "Julian Champagnie", "value": 815},
          {"name": "Santi Aldama", "value": 811, "aliases": ["Aldama"]},
          {"name": "Bub Carrington", "value": 807, "aliases": ["Carrington"]},
          {"name": "Kawhi Leonard", "value": 796, "aliases": ["Kawhi"]},
          {"name": "Georges Niang", "value": 784, "aliases": ["Niang"]},
          {"name": "Derrick Jones Jr.", "value": 781, "aliases": ["Derrick Jones"]},
          {"name": "Scotty Pippen Jr.", "value": 779, "aliases": ["Scotty Pippen", "Pippen"]},
          {"name": "Gradey Dick", "value": 777, "aliases": ["Dick"]},
          {"name": "Caris LeVert", "value": 776, "aliases": ["LeVert"]},
          {"name": "Rui Hachimura", "value": 775, "aliases": ["Hachimura"]},
          {"name": "Nickeil Alexander-Walker", "value": 773, "aliases": ["Alexander-Walker", "Nickeil AlexanderWalker", "AlexanderWalker"]},
          {"name": "Brice Sensabaugh", "value": 772, "aliases": ["Sensabaugh"]},
          {"name": "Kevin Porter Jr.", "value": 771, "aliases": ["Kevin Porter", "KPJ"]},
          {"name": "Guerschon Yabusele", "value": 768, "aliases": ["Yabusele"]},
          {"name": "John Collins", "value": 758},
          {"name": "Isaiah Joe", "value": 756},
          {"name": "Jalen Wilson", "value": 749, "aliases": ["Wilson"]},
          {"name": "Max Christie", "value": 749},
          {"name": "Aaron Gordon", "value": 748},
          {"name": "Brandin Podziemski", "value": 747, "aliases": ["Podziemski"]},
          {"name": "Zion Williamson", "value": 737, "aliases": ["Williamson", "Zion"]},
          {"name": "Anthony Black", "value": 736, "aliases": ["Black"]},
          {"name": "D'Angelo Russell", "value": 732, "aliases": ["D Angelo Russell", "DLo", "D Lo"]},
          {"name": "Bilal Coulibaly", "value": 727, "aliases": ["Coulibaly"]},
          {"name": "Moses Moody", "value": 724, "aliases": ["Moody"]},
          {"name": "Nic Claxton", "value": 724, "aliases": ["Claxton"]},
          {"name": "Chris Paul", "value": 723, "aliases": ["CP3", "CP 3", "Christopher Paul"]},
          {"name": "Donte DiVincenzo", "value": 723, "aliases": ["DiVincenzo"]},
          {"name": "T.J. McConnell", "value": 720, "aliases": ["McConnell", "TJ McConnell"]},
          {"name": "Jonathan Kuminga", "value": 719, "aliases": ["Kuminga"]},
          {"name": "Luguentz Dort", "value": 719, "aliases": ["Dort", "Lu Dort"]},
          {"name": "Dalton Knecht", "value": 706, "aliases": ["Knecht"]},
          {"name": "Corey Kispert", "value": 705, "aliases": ["Kispert"]},
          {"name": "Daniel Gafford", "value": 701, "aliases": ["Gafford"]},
          {"name": "Jabari Smith Jr.", "value": 698, "aliases": ["Jabari Smith"]},
          {"name": "Amir Coffey", "value": 696, "aliases": ["Coffey"]},
          {"name": "Kyle Filipowski", "value": 690, "aliases": ["Filipowski"]},
          {"name": "Matas Buzelis", "value": 688, "aliases": ["Buzelis"]},
          {"name": "Jrue Holiday", "value": 686, "aliases": ["Jrue"]},
          {"name": "Tari Eason", "value": 686, "aliases": ["Eason"]},
          {"name": "Kevin Huerter", "value": 681, "aliases": ["Huerter"]},
          {"name": "Bobby Portis Jr.", "value": 680, "aliases": ["Bobby Portis", "Portis"]},
          {"name": "Grayson Allen", "value": 680},
          {"name": "Jalen Johnson", "value": 680},
          {"name": "Royce O'Neale", "value": 680, "aliases": ["O'Neale", "Royce O Neale"]},
          {"name": "Terry Rozier", "value": 679, "aliases": ["Rozier"]},
          {"name": "Jerami Grant", "value": 677},
          {"name": "Kentavious Caldwell-Pope", "value": 673, "aliases": ["Caldwell-Pope", "Kentavious CaldwellPope", "CaldwellPope", "KCP"]},
          {"name": "Mark Williams", "value": 671},
          {"name": "Ochai Agbaji", "value": 667, "aliases": ["Agbaji"]},
          {"name": "Keon Ellis", "value": 666, "aliases": ["Ellis"]},
          {"name": "Paul George", "value": 665, "aliases": ["PG13", "PG 13"]},
          {"name": "Yves Missi", "value": 665, "aliases": ["Missi"]},
          {"name": "Taurean Prince", "value": 656, "aliases": ["Prince"]},
          {"name": "Andrew Nembhard", "value": 653, "aliases": ["Nembhard"]},
          {"name": "Walker Kessler", "value": 641},
          {"name": "Isaiah Hartenstein", "value": 637, "aliases": ["Hartenstein"]},
          {"name": "Ziaire Williams", "value": 632},
          {"name": "Cole Anthony", "value": 630},
          {"name": "Wendell Carter Jr.", "value": 618, "aliases": ["Wendell Carter"]},
          {"name": "Jeremy Sochan", "value": 617, "aliases": ["Sochan"]},
          {"name": "Isaiah Collier", "value": 615, "aliases": ["Collier"]},
          {"name": "Draymond Green", "value": 613, "aliases": ["Draymond"]},
          {"name": "Miles McBride", "value": 611, "aliases": ["McBride"]},
          {"name": "Zach Edey", "value": 610, "aliases": ["Edey"]},
          {"name": "Sam Hauser", "value": 605, "aliases": ["Hauser"]},
          {"name": "Jordan Hawkins", "value": 604, "aliases": ["Hawkins"]},
          {"name": "Jordan Clarkson", "value": 600, "aliases": ["Clarkson"]},
          {"name": "Cam Thomas", "value": 599, "aliases": ["Cameron Thomas"]},
          {"name": "Kel'el Ware", "value": 595, "aliases": ["Ware", "Kel el Ware"]},
          {"name": "Ausar Thompson", "value": 594},
          {"name": "Nick Smith Jr.", "value": 591, "aliases": ["Nick Smith"]},
          {"name": "Kyshawn George", "value": 590},
          {"name": "Davion Mitchell", "value": 588},
          {"name": "Julian Strawther", "value": 588, "aliases": ["Strawther"]},
          {"name": "Bogdan Bogdanović", "value": 583, "aliases": ["Bogdanović"]},
          {"name": "Mike Conley", "value": 582, "aliases": ["Conley"]},
          {"name": "Jose Alvarado", "value": 579, "aliases": ["Alvarado"]},
          {"name": "Deandre Ayton", "value": 576, "aliases": ["Ayton"]},
          {"name": "Luke Kennard", "value": 576, "aliases": ["Kennard"]},
          {"name": "Johnny Juzang", "value": 571, "aliases": ["Juzang"]},
          {"name": "Jaime Jaquez Jr.", "value": 570, "aliases": ["Jaime Jaquez", "Jaquez"]},
          {"name": "Brandon Miller", "value": 568},
          {"name": "Cason Wallace", "value": 568},
          {"name": "Jalen Suggs", "value": 567, "aliases": ["Suggs"]},
          {"name": "Ayo Dosunmu", "value": 566, "aliases": ["Dosunmu"]},
          {"name": "Patrick Williams", "value": 566},
          {"name": "Immanuel Quickley", "value": 564, "aliases": ["Quickley"]},
          {"name": "Dalano Banton", "value": 559, "aliases": ["Banton"]},
          {"name": "Peyton Watson", "value": 551},
          {"name": "Dorian Finney-Smith", "value": 549, "aliases": ["Finney-Smith", "Dorian FinneySmith", "FinneySmith", "DFS"]},
          {"name": "Justin Champagnie", "value": 544},
          {"name": "Dejounte Murray", "value": 542},
          {"name": "AJ Green", "value": 541, "aliases": ["A J Green"]},
          {"name": "Aaron Nesmith", "value": 541, "aliases": ["Nesmith"]},
          {"name": "Jared Butler", "value": 541},
          {"name": "Al Horford", "value": 538, "aliases": ["Horford"]},
          {"name": "Brandon Clarke", "value": 534, "aliases": ["Clarke"]},
          {"name": "Jamal Shead", "value": 533, "aliases": ["Shead"]},
          {"name": "Tristan da Silva", "value": 533, "aliases": ["da Silva"]},
          {"name": "Ricky Council IV", "value": 532, "aliases": ["Ricky Council", "Council"]},
          {"name": "Nick Richards", "value": 529, "aliases": ["Richards"]},
          {"name": "Jaden Ivey", "value": 528, "aliases": ["Ivey"]},
          {"name": "Jalen Smith", "value": 524},
          {"name": "Tyrese Martin", "value": 523},
          {"name": "Ronald Holland II", "value": 522, "aliases": ["Ronald Holland", "Holland", "Ron Holland", "Ron Holland II"]},
          {"name": "Terance Mann", "value": 517},
          {"name": "Ryan Dunn", "value": 511},
          {"name": "Sam Merrill", "value": 509, "aliases": ["Merrill"]},
          {"name": "Josh Green", "value": 506},
          {"name": "Chris Boucher", "value": 502, "aliases": ["Boucher"]},
          {"name": "Goga Bitadze", "value": 502, "aliases": ["Bitadze"]},
          {"name": "Cameron Payne", "value": 500, "aliases": ["Payne", "Cam Payne"]},
          {"name": "Jaden Hardy", "value": 496, "aliases": ["Hardy"]},
          {"name": "Nikola Jović", "value": 494, "aliases": ["Jović"]},
          {"name": "Clint Capela", "value": 488, "aliases": ["Capela"]},
          {"name": "Chet Holmgren", "value": 479, "aliases": ["Holmgren"]},
          {"name": "Haywood Highsmith", "value": 478, "aliases": ["Highsmith"]},
          {"name": "Cam Whitmore", "value": 477, "aliases": ["Whitmore", "Cameron Whitmore"]},
          {"name": "Kris Dunn", "value": 474},
          {"name": "Max Strus", "value": 471, "aliases": ["Strus"]},
          {"name": "Jarace Walker", "value": 461},
          {"name": "Gabe Vincent", "value": 460, "aliases": ["Vincent", "Gabriel Vincent"]},
          {"name": "Jake LaRavia", "value": 458, "aliases": ["LaRavia"]},
          {"name": "Jusuf Nurkić", "value": 453, "aliases": ["Nurkić"]},
          {"name": "Joel Embiid", "value": 452, "aliases": ["Embiid", "The Process"]},
          {"name": "Trey Lyles", "value": 451, "aliases": ["Lyles"]},
          {"name": "Trendon Watford", "value": 450, "aliases": ["Watford"]},
          {"name": "Ja'Kobe Walter", "value": 449, "aliases": ["Walter", "Ja Kobe Walter"]},
          {"name": "Brandon Boston", "value": 448, "aliases": ["Boston", "Brandon Boston Jr"]},
          {"name": "Simone Fontecchio", "value": 446, "aliases": ["Fontecchio"]},
          {"name": "Justin Edwards", "value": 445},
          {"name": "Seth Curry", "value": 444},
          {"name": "Luke Kornet", "value": 441, "aliases": ["Kornet"]},
          {"name": "Khris Middleton", "value": 440, "aliases": ["Middleton"]},
          {"name": "Jay Huff", "value": 439, "aliases": ["Huff"]},
          {"name": "Donovan Clingan", "value": 436, "aliases": ["Clingan"]},
          {"name": "Kenrich Williams", "value": 436},
          {"name": "Isaiah Stewart", "value": 435, "aliases": ["Stewart"]},
          {"name": "Thomas Bryant", "value": 429, "aliases": ["Bryant"]},
          {"name": "Noah Clowney", "value": 420, "aliases": ["Clowney"]},
          {"name": "Jamison Battle", "value": 419, "aliases": ["Battle"]},
          {"name": "Jeremiah Robinson-Earl", "value": 418, "aliases": ["Robinson-Earl", "Jeremiah RobinsonEarl", "RobinsonEarl"]},
          {"name": "Vít Krejčí", "value": 412, "aliases": ["Krejčí"]},
          {"name": "Trayce Jackson-Davis", "value": 407, "aliases": ["Jackson-Davis", "Trayce JacksonDavis", "JacksonDavis"]},
          {"name": "Zach Collins", "value": 407},
          {"name": "Moussa Diabaté", "value": 403, "aliases": ["Diabaté"]},
          {"name": "Brandon Ingram", "value": 400},
          {"name": "Gary Payton II", "value": 400, "aliases": ["Gary Payton"]},
          {"name": "Day'Ron Sharpe", "value": 397, "aliases": ["Day Ron Sharpe"]},
          {"name": "Jonathan Mogbo", "value": 389, "aliases": ["Mogbo"]},
          {"name": "Moritz Wagner", "value": 386},
          {"name": "Sandro Mamukelashvili", "value": 385, "aliases": ["Mamukelashvili"]},
          {"name": "Kelly Olynyk", "value": 384, "aliases": ["Olynyk"]},
          {"name": "Jaxson Hayes", "value": 383},
          {"name": "Alex Caruso", "value": 382, "aliases": ["Caruso"]},
          {"name": "Jonathan Isaac", "value": 380},
          {"name": "Precious Achiuwa", "value": 379, "aliases": ["Achiuwa"]},
          {"name": "Talen Horton-Tucker", "value": 379, "aliases": ["Horton-Tucker", "Talen HortonTucker", "HortonTucker"]},
          {"name": "Marcus Sasser", "value": 375, "aliases": ["Sasser"]},
          {"name": "Julian Phillips", "value": 366, "aliases": ["Phillips"]},
          {"name": "Cody Martin", "value": 358},
          {"name": "Kyle Anderson", "value": 357, "aliases": ["Anderson"]},
          {"name": "Alec Burks", "value": 356, "aliases": ["Burks"]},
          {"name": "Caleb Martin", "value": 356},
          {"name": "Garrison Mathews", "value": 353, "aliases": ["Mathews"]},
          {"name": "Tidjane Salaün", "value": 353, "aliases": ["Salaün"]},
          {"name": "Jared McCain", "value": 352, "aliases": ["McCain"]},
          {"name": "Ryan Rollins", "value": 349, "aliases": ["Rollins"]},
          {"name": "Javonte Green", "value": 347},
          {"name": "Kevon Looney", "value": 344, "aliases": ["Looney"]},
          {"name": "Aaron Holiday", "value": 340},
          {"name": "Bruce Brown", "value": 340},
          {"name": "Quinten Post", "value": 340, "aliases": ["Post"]},
          {"name": "Adem Bona", "value": 337, "aliases": ["Bona"]},
          {"name": "Isaac Okoro", "value": 337, "aliases": ["Okoro"]},
          {"name": "Svi Mykhailiuk", "value": 334, "aliases": ["Mykhailiuk", "Sviatoslav Mykhailiuk"]},
          {"name": "Mason Plumlee", "value": 333, "aliases": ["Plumlee"]},
          {"name": "Ben Sheppard", "value": 332},
          {"name": "Tre Jones", "value": 330},
          {"name": "Tristan Vukčević", "value": 330, "aliases": ["Vukčević"]},
          {"name": "Dalen Terry", "value": 326},
          {"name": "Karlo Matković", "value": 325, "aliases": ["Matković"]},
          {"name": "Dean Wade", "value": 320, "aliases": ["Wade"]},
          {"name": "DaQuan Jeffries", "value": 315, "aliases": ["Jeffries"]},
          {"name": "Shake Milton", "value": 315, "aliases": ["Milton"]},
          {"name": "Dereck Lively II", "value": 314, "aliases": ["Dereck Lively", "Lively"]},
          {"name": "Jabari Walker", "value": 313},
          {"name": "Nicolas Batum", "value": 313, "aliases": ["Batum", "Nico Batum"]},
          {"name": "Neemias Queta", "value": 310, "aliases": ["Queta"]},
          {"name": "Antonio Reeves", "value": 305, "aliases": ["Reeves"]},
          {"name": "Malcolm Brogdon", "value": 305, "aliases": ["Brogdon"]},
          {"name": "Marcus Smart", "value": 305, "aliases": ["Smart"]},
          {"name": "Orlando Robinson", "value": 303},
          {"name": "Andre Drummond", "value": 293, "aliases": ["Drummond"]},
          {"name": "Kris Murray", "value": 287},
          {"name": "Landry Shamet", "value": 286, "aliases": ["Shamet"]},
          {"name": "Jeff Dowtin Jr.", "value": 285, "aliases": ["Jeff Dowtin", "Dowtin"]},
          {"name": "Josh Okogie", "value": 283, "aliases": ["Okogie"]},
          {"name": "KJ Simpson", "value": 282, "aliases": ["Simpson", "K J Simpson"]},
          {"name": "Drew Eubanks", "value": 280, "aliases": ["Eubanks"]},
          {"name": "Jaylin Williams", "value": 278, "aliases": ["JWill", "J Will"]},
          {"name": "Brandon Williams", "value": 275},
          {"name": "KJ Martin", "value": 274, "aliases": ["K J Martin"]},
          {"name": "Vasilije Micic", "value": 269, "aliases": ["Micic"]},
          {"name": "Jett Howard", "value": 267, "aliases": ["Howard"]},
          {"name": "Lonzo Ball", "value": 267, "aliases": ["Lonzo"]},
          {"name": "Tosan Evbuomwan", "value": 267, "aliases": ["Evbuomwan"]},
          {"name": "Eric Gordon", "value": 266},
          {"name": "Ben Simmons", "value": 256, "aliases": ["Simmons"]},
          {"name": "Lindy Waters III", "value": 256, "aliases": ["Lindy Waters", "Waters"]},
          {"name": "Oso Ighodaro", "value": 255, "aliases": ["Ighodaro"]},
          {"name": "Pelle Larsson", "value": 251, "aliases": ["Larsson"]},
          {"name": "Lonnie Walker IV", "value": 247, "aliases": ["Lonnie Walker"]},
          {"name": "Bol Bol", "value": 244, "aliases": ["Bol"]},
          {"name": "Caleb Houstan", "value": 239, "aliases": ["Houstan"]},
          {"name": "A.J. Lawson", "value": 236, "aliases": ["Lawson", "AJ Lawson"]},
          {"name": "Malaki Branham", "value": 235, "aliases": ["Branham"]},
          {"name": "Ajay Mitchell", "value": 234},
          {"name": "Monte Morris", "value": 233},
          {"name": "Andre Jackson Jr.", "value": 230, "aliases": ["Andre Jackson"]},
          {"name": "Cody Williams", "value": 230},
          {"name": "Richaun Holmes", "value": 230, "aliases": ["Holmes"]},
          {"name": "Reed Sheppard", "value": 229},
          {"name": "Gui Santos", "value": 227, "aliases": ["Santos"]},
          {"name": "Steven Adams", "value": 225, "aliases": ["Adams"]},
          {"name": "AJ Johnson", "value": 220, "aliases": ["A J Johnson"]},
          {"name": "Rob Dillingham", "value": 219, "aliases": ["Dillingham"]},
          {"name": "Blake Wesley", "value": 217, "aliases": ["Wesley"]},
          {"name": "Pat Connaughton", "value": 216, "aliases": ["Connaughton"]},
          {"name": "DeAndre Jordan", "value": 209},
          {"name": "GG Jackson", "value": 209, "aliases": ["G G Jackson", "GG Jackson II", "G G Jackson II"]},
          {"name": "Herbert Jones", "value": 205, "aliases": ["Herb Jones"]},
          {"name": "Larry Nance Jr.", "value": 203, "aliases": ["Larry Nance"]},
          {"name": "Olivier-Maxence Prosper", "value": 201, "aliases": ["Prosper", "OlivierMaxence Prosper"]},
          {"name": "Jalen Pickett", "value": 200, "aliases": ["Pickett"]},
          {"name": "Jock Landale", "value": 200, "aliases": ["Landale"]},
          {"name": "Kai Jones", "value": 198},
          {"name": "Mouhamed Gueye", "value": 197, "aliases": ["Gueye"]},
          {"name": "Jamal Cain", "value": 196, "aliases": ["Cain"]},
          {"name": "Collin Gillespie", "value": 194, "aliases": ["Gillespie"]},
          {"name": "Duop Reath", "value": 194, "aliases": ["Reath"]},
          {"name": "Craig Porter Jr.", "value": 188, "aliases": ["Craig Porter"]},
          {"name": "Jae'Sean Tate", "value": 188, "aliases": ["Tate", "Jae Sean Tate"]},
          {"name": "Paul Reed", "value": 184},
          {"name": "Zeke Nnaji", "value": 184, "aliases": ["Nnaji"]},
          {"name": "Tre Mann", "value": 183},
          {"name": "Vince Williams Jr.", "value": 179, "aliases": ["Vince Williams"]},
          {"name": "Cory Joseph", "value": 177, "aliases": ["Joseph"]},
          {"name": "Dante Exum", "value": 174, "aliases": ["Exum"]},
          {"name": "Jeff Green", "value": 172},
          {"name": "Keaton Wallace", "value": 168},
          {"name": "Kessler Edwards", "value": 168},
          {"name": "Jaylon Tyson", "value": 167},
          {"name": "Grant Williams", "value": 166},
          {"name": "Jaylen Clark", "value": 163, "aliases": ["Clark"]},
          {"name": "Daniel Theis", "value": 162, "aliases": ["Theis"]},
          {"name": "Micah Potter", "value": 162, "aliases": ["Potter"]},
          {"name": "Quenton Jackson", "value": 162},
          {"name": "Jordan Goodwin", "value": 161, "aliases": ["Goodwin"]},
          {"name": "Charles Bassey", "value": 157, "aliases": ["Bassey"]},
          {"name": "Colby Jones", "value": 157},
          {"name": "Rayan Rupert", "value": 155, "aliases": ["Rupert"]},
          {"name": "David Roddy", "value": 153, "aliases": ["Roddy"]},
          {"name": "Jevon Carter", "value": 153},
          {"name": "Jordan Miller", "value": 152},
          {"name": "Trevelin Queen", "value": 152, "aliases": ["Queen"]},
          {"name": "Wendell Moore Jr.", "value": 150, "aliases": ["Wendell Moore"]},
          {"name": "Bones Hyland", "value": 149, "aliases": ["Hyland"]},
          {"name": "Dominick Barlow", "value": 148, "aliases": ["Barlow"]},
          {"name": "Doug McDermott", "value": 147, "aliases": ["McDermott"]},
          {"name": "Jarred Vanderbilt", "value": 147, "aliases": ["Vanderbilt"]},
          {"name": "Gary Harris", "value": 145},
          {"name": "Bismack Biyombo", "value": 144, "aliases": ["Biyombo"]},
          {"name": "Keion Brooks Jr.", "value": 142, "aliases": ["Keion Brooks"]},
          {"name": "Ousmane Dieng", "value": 142, "aliases": ["Dieng"]},
          {"name": "Devin Carter", "value": 138},
          {"name": "Kyle Lowry", "value": 138, "aliases": ["Lowry"]},
          {"name": "Luka Garza", "value": 138, "aliases": ["Garza"]},
          {"name": "Mo Bamba", "value": 138, "aliases": ["Bamba"]},
          {"name": "Terrence Shannon Jr", "value": 138, "aliases": ["Terrence Shannon", "Shannon"]},
          {"name": "Marvin Bagley III", "value": 136, "aliases": ["Marvin Bagley"]},
          {"name": "Reggie Jackson", "value": 136},
          {"name": "Dillon Jones", "value": 135},
          {"name": "Hunter Tyson", "value": 134},
          {"name": "Isaac Jones", "value": 134},
          {"name": "Anthony Gill", "value": 129, "aliases": ["Gill"]},
          {"name": "Delon Wright", "value": 125, "aliases": ["Wright"]},
          {"name": "Colin Castleton", "value": 123, "aliases": ["Castleton"]},
          {"name": "Branden Carlson", "value": 122, "aliases": ["Carlson"]},
          {"name": "Kevin Love", "value": 122, "aliases": ["Love"]},
          {"name": "Isaiah Wong", "value": 120, "aliases": ["Wong"]},
          {"name": "Josh Minott", "value": 119, "aliases": ["Minott"]},
          {"name": "Jared Rhoden", "value": 118, "aliases": ["Rhoden"]},
          {"name": "Maxwell Lewis", "value": 116, "aliases": ["Lewis"]},
          {"name": "Robert Williams III", "value": 116, "aliases": ["Robert Williams"]},
          {"name": "Dariq Whitehead", "value": 114, "aliases": ["Whitehead"]},
          {"name": "Dwight Powell", "value": 114},
          {"name": "Baylor Scheierman", "value": 113, "aliases": ["Scheierman"]},
          {"name": "John Konchar", "value": 112, "aliases": ["Konchar"]},
          {"name": "Matisse Thybulle", "value": 112, "aliases": ["Thybulle"]},
          {"name": "Patty Mills", "value": 111, "aliases": ["Mills"]},
          {"name": "Damion Baugh", "value": 109, "aliases": ["Baugh"]},
          {"name": "Drew Timme", "value": 109, "aliases": ["Timme"]},
          {"name": "Jaden Springer", "value": 109, "aliases": ["Springer"]},
          {"name": "Torrey Craig", "value": 108},
          {"name": "Oscar Tshiebwe", "value": 107, "aliases": ["Tshiebwe"]},
          {"name": "Taj Gibson", "value": 107, "aliases": ["Gibson"]},
          {"name": "Cam Spencer", "value": 106},
          {"name": "Jalen Hood-Schifino", "value": 106, "aliases": ["Hood-Schifino", "Jalen HoodSchifino", "HoodSchifino"]},
          {"name": "Cam Reddish", "value": 105, "aliases": ["Reddish"]},
          {"name": "Johnny Furphy", "value": 103, "aliases": ["Furphy"]},
          {"name": "Maxi Kleber", "value": 103, "aliases": ["Kleber"]},
          {"name": "Jericho Sims", "value": 98},
          {"name": "Jordan McLaughlin", "value": 98, "aliases": ["McLaughlin"]},
          {"name": "Pat Spencer", "value": 98},
          {"name": "Trey Jemison III", "value": 95, "aliases": ["Trey Jemison", "Jemison"]},
          {"name": "Reece Beekman", "value": 93, "aliases": ["Beekman"]},
          {"name": "Christian Koloko", "value": 90, "aliases": ["Koloko"]},
          {"name": "Dru Smith", "value": 87},
          {"name": "Mitchell Robinson", "value": 87},
          {"name": "Lester Quinones", "value": 86, "aliases": ["Quinones"]},
          {"name": "Elfrid Payton", "value": 85},
          {"name": "Damion Lee", "value": 83, "aliases": ["Lee"]},
          {"name": "Jordan Walsh", "value": 82, "aliases": ["Walsh"]},
          {"name": "Tyler Kolek", "value": 81, "aliases": ["Kolek"]},
          {"name": "Johnny Davis", "value": 80},
          {"name": "MarJon Beauchamp", "value": 79, "aliases": ["Beauchamp"]},
          {"name": "Jaylen Martin", "value": 78},
          {"name": "Kobe Brown", "value": 77},
          {"name": "Alex Reese", "value": 76, "aliases": ["Reese"]},
          {"name": "Moses Brown", "value": 76},
          {"name": "Alex Len", "value": 74, "aliases": ["Len"]},
          {"name": "Lamar Stevens", "value": 74},
          {"name": "JT Thor", "value": 71, "aliases": ["Thor", "J T Thor"]},
          {"name": "Tristan Thompson", "value": 69},
          {"name": "Jaylen Nowell", "value": 67, "aliases": ["Nowell"]},
          {"name": "Marcus Bagley", "value": 67},
          {"name": "Tyler Smith", "value": 67},
          {"name": "Adam Flagler", "value": 65, "aliases": ["Flagler"]},
          {"name": "Nate Williams", "value": 65},
          {"name": "Bronny James", "value": 62, "aliases": ["Bronny", "LeBron James Jr", "LeBron Raymone James Jr", "LeBron Jr"]},
          {"name": "De'Anthony Melton", "value": 62, "aliases": ["Melton", "De Anthony Melton"]},
          {"name": "Markelle Fultz", "value": 61, "aliases": ["Fultz"]},
          {"name": "Tony Bradley", "value": 61},
          {"name": "Cole Swider", "value": 59, "aliases": ["Swider"]},
          {"name": "Bruno Fernando", "value": 58, "aliases": ["Fernando"]},
          {"name": "Dario Saric", "value": 56, "aliases": ["Saric"]},
          {"name": "Markieff Morris", "value": 56},
          {"name": "Tyson Etienne", "value": 55, "aliases": ["Etienne"]},
          {"name": "Drew Peterson", "value": 54, "aliases": ["Peterson"]},
          {"name": "Killian Hayes", "value": 54},
          {"name": "Chuma Okeke", "value": 53, "aliases": ["Okeke"]},
          {"name": "Garrett Temple", "value": 53, "aliases": ["Temple"]},
          {"name": "Kobe Bufkin", "value": 53, "aliases": ["Bufkin"]},
          {"name": "Patrick Baldwin Jr.", "value": 53, "aliases": ["Patrick Baldwin", "Baldwin"]},
          {"name": "Oshae Brissett", "value": 52, "aliases": ["Brissett"]},
          {"name": "Ariel Hukporti", "value": 48, "aliases": ["Hukporti"]},
          {"name": "Enrique Freeman", "value": 46, "aliases": ["Freeman"]},
          {"name": "Kevin Knox II", "value": 46, "aliases": ["Kevin Knox", "Knox"]},
          {"name": "Daeqwon Plowden", "value": 43, "aliases": ["Plowden"]},
          {"name": "Keshad Johnson", "value": 43},
          {"name": "Jaylen Sims", "value": 42},
          {"name": "Pete Nance", "value": 38},
          {"name": "Emoni Bates", "value": 37, "aliases": ["Bates"]},
          {"name": "Alex Ducas", "value": 36, "aliases": ["Ducas"]},
          {"name": "Chris Duarte", "value": 36, "aliases": ["Duarte"]},
          {"name": "Nae'Qwan Tomlin", "value": 36, "aliases": ["Tomlin", "Nae Qwan Tomlin"]},
          {"name": "Yuki Kawamura", "value": 36, "aliases": ["Kawamura"]},
          {"name": "Isaiah Jackson", "value": 35},
          {"name": "TyTy Washington Jr.", "value": 35, "aliases": ["TyTy Washington"]},
          {"name": "Kylor Kelley", "value": 34, "aliases": ["Kelley"]},
          {"name": "Xavier Tillman", "value": 34, "aliases": ["Tillman", "Xavier Tillman Sr"]},
          {"name": "JD Davison", "value": 33, "aliases": ["Davison", "J D Davison"]},
          {"name": "PJ Hall", "value": 33, "aliases": ["Hall", "P J Hall"]},
          {"name": "Elijah Harkless", "value": 32, "aliases": ["Harkless"]},
          {"name": "Josh Richardson", "value": 32, "aliases": ["Richardson"]},
          {"name": "Sidy Cissoko", "value": 32, "aliases": ["Cissoko"]},
          {"name": "Trey Alexander", "value": 32, "aliases": ["Alexander"]},
          {"name": "Chris Livingston", "value": 30, "aliases": ["Livingston"]},
          {"name": "Pacôme Dadiet", "value": 30, "aliases": ["Dadiet"]},
          {"name": "RayJ Dennis", "value": 30},
          {"name": "Josh Christopher", "value": 28, "aliases": ["Christopher"]},
          {"name": "Marcus Garrett", "value": 28},
          {"name": "Matt Ryan", "value": 28},
          {"name": "Spencer Jones", "value": 26},
          {"name": "Jazian Gortman", "value": 24, "aliases": ["Gortman"]},
          {"name": "N'Faly Dante", "value": 24, "aliases": ["N Faly Dante"]},
          {"name": "Vlatko Cancar", "value": 24, "aliases": ["Cancar"]},
          {"name": "Jacob Toppin", "value": 23},
          {"name": "Jae Crowder", "value": 23, "aliases": ["Crowder"]},
          {"name": "Mason Jones", "value": 23},
          {"name": "Jackson Rowe", "value": 22, "aliases": ["Rowe"]},
          {"name": "E.J. Liddell", "value": 21, "aliases": ["Liddell", "EJ Liddell"]},
          {"name": "Leonard Miller", "value": 20},
          {"name": "Cam Christie", "value": 18},
          {"name": "Justin Minaya", "value": 18, "aliases": ["Minaya"]},
          {"name": "Jamaree Bouyea", "value": 17, "aliases": ["Bouyea"]},
          {"name": "David Duke Jr.", "value": 16, "aliases": ["David Duke", "Duke"]},
          {"name": "Malachi Flynn", "value": 16, "aliases": ["Flynn"]},
          {"name": "Bobi Klintman", "value": 15, "aliases": ["Klintman"]},
          {"name": "Joe Ingles", "value": 15, "aliases": ["Ingles"]},
          {"name": "Stanley Umude", "value": 15, "aliases": ["Umude"]},
          {"name": "Armel Traore", "value": 14, "aliases": ["Traore"]},
          {"name": "Jack McVeigh", "value": 14, "aliases": ["McVeigh"]},
          {"name": "Taylor Hendricks", "value": 14, "aliases": ["Hendricks"]},
          {"name": "Tolu Smith", "value": 14},
          {"name": "Bryce McGowens", "value": 13, "aliases": ["McGowens"]},
          {"name": "Isaiah Crawford", "value": 13, "aliases": ["Crawford"]},
          {"name": "Luke Travers", "value": 12, "aliases": ["Travers"]},
          {"name": "Jahmir Young", "value": 11},
          {"name": "Trentyn Flowers", "value": 11, "aliases": ["Flowers"]},
          {"name": "Emanuel Miller", "value": 10},
          {"name": "Jalen Bridges", "value": 9},
          {"name": "Liam Robbins", "value": 9, "aliases": ["Robbins"]},
          {"name": "P.J. Tucker", "value": 9, "aliases": ["Tucker", "PJ Tucker"]},
          {"name": "Adama Sanogo", "value": 8, "aliases": ["Sanogo"]},
          {"name": "Anton Watson", "value": 8},
          {"name": "James Johnson", "value": 8},
          {"name": "Phillip Wheeler", "value": 8, "aliases": ["Wheeler"]},
          {"name": "Daniss Jenkins", "value": 7, "aliases": ["Jenkins"]},
          {"name": "Miles Norris", "value": 7, "aliases": ["Norris"]},
          {"name": "PJ Dozier", "value": 7, "aliases": ["Dozier", "P J Dozier"]},
          {"name": "Isaiah Mobley", "value": 6},
          {"name": "James Wiseman", "value": 6, "aliases": ["Wiseman"]},
          {"name": "Kevin McCullar Jr.", "value": 6, "aliases": ["Kevin McCullar", "McCullar"]},
          {"name": "Taze Moore", "value": 6},
          {"name": "Alondes Williams", "value": 5},
          {"name": "Skal Labissiere", "value": 5, "aliases": ["Labissiere"]},
          {"name": "Ulrich Chomche", "value": 5, "aliases": ["Chomche"]},
          {"name": "Harrison Ingram", "value": 4},
          {"name": "Ron Harper Jr.", "value": 4, "aliases": ["Ron Harper", "Harper"]},
          {"name": "Braxton Key", "value": 3, "aliases": ["Key"]},
          {"name": "Cui Yongxi", "value": 3, "aliases": ["Cui", "Yongxi Cui", "Jacky Cui", "崔永熙", "Cui Cui"]},
          {"name": "D.J. Carton", "value": 3, "aliases": ["Carton", "DJ Carton"]},
          {"name": "Quincy Olivari", "value": 3, "aliases": ["Olivari"]},
          {"name": "Tristen Newton", "value": 3, "aliases": ["Newton"]},
          {"name": "Malevy Leons", "value": 2, "aliases": ["Leons"]},
          {"name": "Yuri Collins", "value": 2},
          {"name": "Daishen Nix", "value": 1, "aliases": ["Nix"]}
        ],
        "source": [
          "https://www.nba.com/stats/leaders?Season=2024-25&SeasonType=Regular+Season&PerMode=Totals&StatCategory=PTS",
          "https://stats.nba.com/stats/leagueleaders?LeagueID=00&PerMode=Totals&Scope=S&Season=2024-25&SeasonType=Regular%20Season&StatCategory=PTS",
          "https://www.basketball-reference.com/leagues/NBA_2025_totals.html"
        ]
      }
    ]
  },
  {
    "title": "2024 worldwide box office",
    "blurb": "All 200 titles on Box Office Mojo’s chart. Include the year for re-releases.",
    "scene": "cinema",
    "rounds": [
      {
        "label": "Name a release on the worldwide chart",
        "metric": "Worldwide box office (USD)",
        "unit": "USD",
        "direction": "desc",
        "ruleLabel": "highest → lowest",
        "startHint": "Start with the biggest hit you can name.",
        "nextHint": "Name a movie that grossed less than",
        "scope": "Mojo’s 2024 chart",
        "entries": [
          {"name": "Inside Out 2", "value": 1698863816, "aliases": ["Inside Out II", "Inside Out Two", "Inside Out Part 2"]},
          {"name": "Deadpool & Wolverine", "value": 1338073645, "aliases": ["Deadpool and Wolverine", "Deadpool 3", "Deadpool vs Wolverine", "Deadpool x Wolverine", "Deadpool and Wolverine 2024", "Deadpool III", "Deadpool 3 Wolverine"]},
          {"name": "Moana 2", "value": 1059242164, "aliases": ["Moana II", "Moana Two", "Vaiana 2", "Vaiana II", "Vaiana Two"]},
          {"name": "Despicable Me 4", "value": 972021410, "aliases": ["Despicable Me IV", "Despicable Me Four"]},
          {"name": "Wicked", "value": 764205567, "aliases": ["Wicked Part One", "Wicked Part 1", "Wicked 2024", "Wicked Part I", "Wicked Part 1 2024"]},
          {"name": "Mufasa: The Lion King", "value": 722631756, "aliases": ["Mufasa"]},
          {"name": "Dune: Part Two", "value": 714844358, "aliases": ["Dune 2", "Dune II", "Dune Part 2", "Dune Two", "Dune Part II", "Dune Part Two 2024"]},
          {"name": "Godzilla X Kong: The New Empire", "value": 572050016, "aliases": ["Godzilla x Kong", "Godzilla and Kong The New Empire", "Godzilla Kong The New Empire", "Godzilla versus Kong The New Empire", "Godzilla X Kong New Empire", "Godzilla vs Kong The New Empire", "Godzilla Kong", "Godzilla and Kong", "Godzilla x Kong 2"]},
          {"name": "Kung Fu Panda 4", "value": 547946428, "aliases": ["Kung Fu Panda IV", "Kung Fu Panda Four"]},
          {"name": "Sonic the Hedgehog 3", "value": 492162604, "aliases": ["Sonic 3", "Sonic Three", "Sonic the Hedgehog III", "Sonic the Hedgehog Three", "Sonic III", "Sonic 3 2024"]},
          {"name": "Venom: The Last Dance", "value": 478937618, "aliases": ["Venom 3", "Venom III", "Venom Last Dance", "Venom 3 The Last Dance"]},
          {"name": "Gladiator II", "value": 462180717, "aliases": ["Gladiator 2", "Gladiator Two"]},
          {"name": "Beetlejuice Beetlejuice", "value": 452000435, "aliases": ["Beetlejuice 2", "Beetlejuice II", "Beetlejuice Beetlejuice 2024"]},
          {"name": "Yolo", "value": 433606094, "aliases": ["Re La Gun Tang", "热辣滚烫"]},
          {"name": "Pegasus 2", "value": 422878491, "aliases": ["Pegasus II", "飞驰人生2"]},
          {"name": "Successor", "value": 422307398, "aliases": ["Zhua Wa Wa", "抓娃娃"]},
          {"name": "Bad Boys: Ride or Die", "value": 404550184, "aliases": ["Bad Boys 4", "Bad Boys IV"]},
          {"name": "Kingdom of the Planet of the Apes", "value": 397378150, "aliases": ["Kingdom of Planet of the Apes", "Planet of the Apes 2024", "Kingdom of the Apes"]},
          {"name": "Twisters", "value": 372262265},
          {"name": "It Ends with Us", "value": 351441044},
          {"name": "Alien: Romulus", "value": 350865342, "aliases": ["Romulus", "Alien 2024"]},
          {"name": "The Wild Robot", "value": 334509500, "aliases": ["Wild Robot"]},
          {"name": "Article 20", "value": 306899794},
          {"name": "A Quiet Place: Day One", "value": 261907653, "aliases": ["Quiet Place: Day One", "A Quiet Place Day 1", "Quiet Place Day 1", "A Quiet Place 3"]},
          {"name": "Boonie Bears: Time Twist", "value": 250921235},
          {"name": "The Garfield Movie", "value": 234748692, "aliases": ["Garfield Movie", "Garfield", "Garfield 2024"]},
          {"name": "Paddington in Peru", "value": 211000000, "aliases": ["Paddington 3", "Paddington III"]},
          {"name": "Joker: Folie à Deux", "value": 207500287, "aliases": ["Joker 2", "Joker II", "Joker Folie a Deux 2024", "Folie a Deux"]},
          {"name": "Ghostbusters: Frozen Empire", "value": 201967521, "aliases": ["Ghostbusters 2024", "Ghostbusters 5", "Frozen Empire"]},
          {"name": "IF", "value": 190535708, "aliases": ["I F", "Imaginary Friends"]},
          {"name": "Red One", "value": 186000759},
          {"name": "Nosferatu", "value": 181979112, "aliases": ["Nosferatu 2024"]},
          {"name": "The Fall Guy", "value": 181073291, "aliases": ["Fall Guy"]},
          {"name": "Bob Marley: One Love", "value": 180971146, "aliases": ["Bob Marley", "One Love"]},
          {"name": "Pushpa: The Rule - Part 2", "value": 175399684, "aliases": ["Pushpa 2", "Pushpa II", "Pushpa 2 The Rule", "Pushpa The Rule"]},
          {"name": "Furiosa: A Mad Max Saga", "value": 174375791, "aliases": ["Furiosa", "Furiosa Mad Max", "Mad Max Furiosa"]},
          {"name": "A Place Called Silence", "value": 174308156, "aliases": ["Place Called Silence"]},
          {"name": "The Beekeeper", "value": 162619535, "aliases": ["Beekeeper"]},
          {"name": "The Volunteers: The Battle of Life and Death", "value": 153429899, "aliases": ["Volunteers: The Battle of Life and Death", "The Volunteers: The Battle of Life & Death"]},
          {"name": "A Complete Unknown", "value": 140508652, "aliases": ["Complete Unknown"]},
          {"name": "Smile 2", "value": 138128854, "aliases": ["Smile II", "Smile Two"]},
          {"name": "Transformers One", "value": 129408392, "aliases": ["Transformers 1"]},
          {"name": "Longlegs", "value": 127961936, "aliases": ["Long Legs"]},
          {"name": "Conclave", "value": 127901366},
          {"name": "Civil War", "value": 127268065},
          {"name": "Kalki 2898 AD", "value": 125857438, "aliases": ["Kalki 2898", "Kalki 2898 A.D."]},
          {"name": "Detective Conan: The Million-Dollar Pentagram", "value": 108136957, "aliases": ["Case Closed The Million Dollar Pentagram", "The Million Dollar Pentagram"]},
          {"name": "Mean Girls", "value": 104970953, "aliases": ["Mean Girls 2024", "Mean Girls The Musical"]},
          {"name": "Madame Web", "value": 100498764},
          {"name": "Haikyu!! The Dumpster Battle", "value": 100029921, "aliases": ["Haikyuu The Dumpster Battle", "Haikyuu Dumpster Battle", "Haikyu Dumpster Battle"]},
          {"name": "Argylle", "value": 96221061},
          {"name": "Challengers", "value": 96119408},
          {"name": "Exhuma", "value": 93874846},
          {"name": "Terrifier 3", "value": 89169769, "aliases": ["Terrifier III"]},
          {"name": "The Count of Monte Cristo", "value": 85935920, "aliases": ["Count of Monte Cristo", "Le Comte de Monte Cristo"]},
          {"name": "A Little Something Extra", "value": 84387951, "aliases": ["Little Something Extra", "Un p’tit truc en plus"]},
          {"name": "Trap", "value": 83677281},
          {"name": "The Roundup: Punishment", "value": 80426848, "aliases": ["Roundup: Punishment", "The Roundup 4"]},
          {"name": "The Substance", "value": 77316812, "aliases": ["Substance"]},
          {"name": "Speak No Evil", "value": 76756109},
          {"name": "Babygirl", "value": 64716399, "aliases": ["Baby Girl"]},
          {"name": "Kraven the Hunter", "value": 62076533, "aliases": ["Kraven"]},
          {"name": "Heretic", "value": 60040465},
          {"name": "We Live in Time", "value": 58661116},
          {"name": "Anora", "value": 57395612},
          {"name": "Night Swim", "value": 54768317},
          {"name": "Kingdom 4: Return of the Great General", "value": 54114815, "aliases": ["Kingdom 4"]},
          {"name": "The First Omen", "value": 53845880, "aliases": ["First Omen"]},
          {"name": "I, the Executioner", "value": 53480861, "aliases": ["Veteran 2"]},
          {"name": "Coraline 15th Anniversary", "value": 52371887, "aliases": ["Coraline", "Coraline 2024", "Coraline 15th Anniversary Re-release"]},
          {"name": "Back to Black", "value": 51026731},
          {"name": "The Brutalist", "value": 50451099, "aliases": ["Brutalist"]},
          {"name": "Tarot", "value": 49371152},
          {"name": "The Strangers: Chapter 1", "value": 48166448, "aliases": ["Strangers: Chapter 1", "The Strangers Chapter One", "Strangers Chapter One"]},
          {"name": "Blink Twice", "value": 48093906},
          {"name": "Demon Slayer: Kimetsu No Yaiba - To the Hashira Training", "value": 44354825, "aliases": ["Demon Slayer To the Hashira Training", "Demon Slayer Hashira Training", "To the Hashira Training"]},
          {"name": "Imaginary", "value": 43778760},
          {"name": "Abigail", "value": 42791449},
          {"name": "Fly Me to the Moon", "value": 42260534},
          {"name": "Arthur the King", "value": 40861764},
          {"name": "The Forge", "value": 40395051, "aliases": ["Forge"]},
          {"name": "The Best Christmas Pageant Ever", "value": 40262167, "aliases": ["Best Christmas Pageant Ever"]},
          {"name": "Cells at Work!", "value": 39618125},
          {"name": "Horizon: An American Saga - Chapter 1", "value": 38835702, "aliases": ["Horizon", "Horizon Chapter One", "Horizon Chapter 1", "Horizon An American Saga", "Horizon An American Saga Chapter One"]},
          {"name": "I'm Still Here", "value": 36467875, "aliases": ["Ainda Estou Aqui"]},
          {"name": "Beating Hearts", "value": 36261644, "aliases": ["L’Amour Ouf"]},
          {"name": "The Bikeriders", "value": 36159144, "aliases": ["Bikeriders", "The Bike Riders", "Bike Riders"]},
          {"name": "Mobile Suit Gundam SEED Freedom", "value": 36041159, "aliases": ["Gundam Seed Freedom"]},
          {"name": "Monkey Man", "value": 35383733},
          {"name": "Immaculate", "value": 34853031},
          {"name": "Harbin", "value": 33469148},
          {"name": "Doraemon the Movie: Nobita's Earth Symphony", "value": 33399912, "aliases": ["Nobitas Earth Symphony", "Doraemon Nobitas Earth Symphony"]},
          {"name": "The Watchers", "value": 33371404, "aliases": ["Watchers"]},
          {"name": "Borderlands", "value": 33017367},
          {"name": "Harold and the Purple Crayon", "value": 32227855, "aliases": ["Harold & the Purple Crayon"]},
          {"name": "My Hero Academia: You're Next", "value": 32224616, "aliases": ["My Hero Academia You Are Next"]},
          {"name": "A Strange House", "value": 31023268, "aliases": ["Strange House"]},
          {"name": "Pilot", "value": 30917972},
          {"name": "Flow", "value": 30885147, "aliases": ["Straume"]},
          {"name": "Interstellar 2025 Re-release", "value": 30800054, "aliases": ["Interstellar 2025", "Interstellar 2025 Rerelease", "Interstellar Rerelease 2025", "Interstellar Re-release 2025"]},
          {"name": "Finist: The First Warrior", "value": 30458079},
          {"name": "Reagan", "value": 30107173},
          {"name": "The Ministry of Ungentlemanly Warfare", "value": 29768915, "aliases": ["Ministry of Ungentlemanly Warfare"]},
          {"name": "Chantal in Fairyland", "value": 29663607},
          {"name": "Interstellar 2024 Re-release", "value": 29656703, "aliases": ["Interstellar 2024", "Interstellar 2024 Rerelease", "Interstellar Rerelease 2024", "Interstellar Re-release 2024", "Interstellar 10th Anniversary"]},
          {"name": "The Master and Margarita", "value": 29331264, "aliases": ["Master and Margarita", "The Master & Margarita"]},
          {"name": "The Marching Band", "value": 28121573, "aliases": ["Marching Band"]},
          {"name": "Juror #2", "value": 27300000, "aliases": ["Juror Two", "Juror Number 2", "Juror Number Two"]},
          {"name": "Wicked Little Letters", "value": 27188498},
          {"name": "Attack on Titan: The Last Attack", "value": 25956985, "aliases": ["Attack on Titan Last Attack"]},
          {"name": "School of Magical Animals 3", "value": 25776742},
          {"name": "Grand Maison Paris", "value": 25492893},
          {"name": "Maria", "value": 25421541},
          {"name": "Lee", "value": 25149285},
          {"name": "The Firefighters", "value": 25107426, "aliases": ["Firefighters"]},
          {"name": "A Real Pain", "value": 24856027, "aliases": ["Real Pain"]},
          {"name": "Crayon Shin-chan: Our Dinosaur Diary", "value": 24444687},
          {"name": "The Crow", "value": 24234323, "aliases": ["Crow"]},
          {"name": "Hello, Love, Again", "value": 22881613},
          {"name": "Better Man", "value": 22549151},
          {"name": "MaXXXine", "value": 22057160},
          {"name": "Autumn and the Black Jaguar", "value": 22034937, "aliases": ["Autumn & the Black Jaguar"]},
          {"name": "Mai", "value": 21714524},
          {"name": "The Room Next Door", "value": 21519488, "aliases": ["Room Next Door"]},
          {"name": "Unsung Hero", "value": 21198544},
          {"name": "Gekijô-ban Nintama Rantarô Dokutake Ninja-tai Saikyô no Gunshi", "value": 21081694},
          {"name": "The Last Dance", "value": 20983374, "aliases": ["Last Dance"]},
          {"name": "Homestead", "value": 20815384},
          {"name": "The Lord of the Rings: The War of the Rohirrim", "value": 20758572, "aliases": ["Lord of the Rings: The War of the Rohirrim", "The War of the Rohirrim", "War of the Rohirrim", "LOTR The War of the Rohirrim", "LOTR War of the Rohirrim"]},
          {"name": "Ice 3", "value": 20615744},
          {"name": "Cabrini", "value": 20590202},
          {"name": "Ordinary Angels", "value": 20571534},
          {"name": "Guest from the Future", "value": 20115888},
          {"name": "Diamonds", "value": 19688028},
          {"name": "La planète des singes, une odyssée de l'espèce", "value": 19515102},
          {"name": "Star Wars: Episode I - The Phantom Menace 2024 Re-release", "value": 19429994, "aliases": ["Star Wars Episode 1", "Star Wars Episode I", "Star Wars The Phantom Menace", "Star Wars Episode I The Phantom Menace", "Star Wars Episode 1 The Phantom Menace", "Star Wars Episode 1 The Phantom Menace 2024 Re Release", "The Phantom Menace", "Phantom Menace", "The Phantom Menace 2024"]},
          {"name": "Face Off 7: One Wish", "value": 19353760, "aliases": ["Face Off 7"]},
          {"name": "Golden Kamuy", "value": 19077748},
          {"name": "Escape", "value": 18456373},
          {"name": "Doctor X: The Movie", "value": 18353324},
          {"name": "Cocorico", "value": 18339519},
          {"name": "The Apprentice", "value": 17299154, "aliases": ["Apprentice"]},
          {"name": "10 Lives", "value": 17226884},
          {"name": "Twilight of the Warriors: Walled In", "value": 17095773},
          {"name": "Never Let Go", "value": 16879184},
          {"name": "Kinds of Kindness", "value": 16398509},
          {"name": "Emilia Pérez", "value": 16317120},
          {"name": "Monsieur Aznavour", "value": 16263209},
          {"name": "Here", "value": 16010355},
          {"name": "The Day the Earth Blew Up: A Looney Tunes Movie", "value": 15518202, "aliases": ["Day the Earth Blew Up: A Looney Tunes Movie", "The Day the Earth Blew Up", "Day the Earth Blew Up"]},
          {"name": "Late Night with the Devil", "value": 15469415},
          {"name": "Kleks Academy", "value": 15348026},
          {"name": "Small Things Like These", "value": 15242171},
          {"name": "The Chosen: S4 Episodes 1-3", "value": 14873918, "aliases": ["Chosen: S4 Episodes 1-3", "The Chosen Season 4 Episodes 1-3", "The Chosen 1-3"]},
          {"name": "Father There is Only One 4", "value": 14668098},
          {"name": "200% Wolf", "value": 14656347, "aliases": ["200 Percent Wolf"]},
          {"name": "Hijack 1971", "value": 14603384},
          {"name": "Megalopolis", "value": 14448190},
          {"name": "Handsome Guys", "value": 14439610},
          {"name": "Blue Lock: Episode Nagi", "value": 14291561},
          {"name": "Yolki 11", "value": 14066980},
          {"name": "Article 370", "value": 13222021},
          {"name": "Niko: Beyond the Northern Lights", "value": 13217184},
          {"name": "Thelma", "value": 13072709},
          {"name": "Afraid", "value": 12977758},
          {"name": "Letuchiy korabl", "value": 12886684},
          {"name": "Little Brownie Kuzya", "value": 12851838},
          {"name": "Love Lies Bleeding", "value": 12792360},
          {"name": "Bonhoeffer", "value": 12725417, "aliases": ["Bonhoeffer Pastor Spy Assassin"]},
          {"name": "The Exorcism", "value": 12610418, "aliases": ["Exorcism"]},
          {"name": "Am I Racist?", "value": 12311598},
          {"name": "Muroi Shinji: Not Defeated", "value": 12121760},
          {"name": "Citizen of a Kind", "value": 11976305},
          {"name": "The Enchanted Tinderbox", "value": 11737506, "aliases": ["Enchanted Tinderbox"]},
          {"name": "Sound of Hope: The Story of Possum Trot", "value": 11723502, "aliases": ["Sound of Hope", "The Story of Possum Trot"]},
          {"name": "Parthenope", "value": 11675050},
          {"name": "Undercover", "value": 11306097},
          {"name": "Maison de retraite 2", "value": 11227393},
          {"name": "A Million Minutes", "value": 11077140, "aliases": ["Million Minutes"]},
          {"name": "Ruki vverkh!", "value": 11024035},
          {"name": "Alienoid: The Return to the Future", "value": 10824208},
          {"name": "Jung Kook: I Am Still", "value": 10763217},
          {"name": "Cat and Dog", "value": 10740923, "aliases": ["Cat & Dog"]},
          {"name": "Piece by Piece", "value": 10722792},
          {"name": "One Direction: This Is Us 2024 Re-release", "value": 10452473, "aliases": ["One Direction This Is Us", "This Is Us", "One Direction This Is Us 2024"]},
          {"name": "Mrs. Green Apple: The White Lounge", "value": 10337403},
          {"name": "The Boy with Pink Trousers", "value": 10257468, "aliases": ["Boy with Pink Trousers"]},
          {"name": "All About Suomi", "value": 10176530},
          {"name": "Muroi Shinji: Ikitsuzukeru Mono", "value": 10174418},
          {"name": "Saturday Night", "value": 10055029},
          {"name": "Uma Musume: Pretty Derby - Beginning of a New Era", "value": 9960913},
          {"name": "Weddings and Wokes: A Family Dilemma", "value": 9959269, "aliases": ["Weddings & Wokes: A Family Dilemma"]},
          {"name": "Lisa Frankenstein", "value": 9927714},
          {"name": "Io e te dobbiamo parlare", "value": 9893243},
          {"name": "Letters to Santa 6", "value": 9782064},
          {"name": "Buffalo Kids", "value": 9753781},
          {"name": "The Chosen: S4 Episodes 4-6", "value": 9482744, "aliases": ["Chosen: S4 Episodes 4-6", "The Chosen Season 4 Episodes 4-6", "The Chosen 4-6"]},
          {"name": "A Smile Doesn't Lie", "value": 9211570, "aliases": ["Smile Doesn't Lie"]},
          {"name": "Onegin", "value": 9204551},
          {"name": "Abudeka Is Back", "value": 9163586}
        ],
        "source": [
          "https://www.boxofficemojo.com/year/world/2024/?grossesOption=totalGrosses"
        ]
      }
    ]
  },
  {
    "title": "The world’s busiest airports",
    "blurb": "The 100 airports in the WAIS ranking. Three-letter codes work too.",
    "scene": "airports",
    "rounds": [
      {
        "label": "Name an airport in the WAIS top 100",
        "metric": "Total passengers in 2025",
        "unit": "passengers",
        "direction": "desc",
        "ruleLabel": "most → fewest",
        "startHint": "Start with the busiest airport you can name.",
        "nextHint": "Name an airport with fewer passengers than",
        "scope": "WAIS 2025 top 100",
        "entries": [
          {"name": "Atlanta Hartsfield–Jackson", "value": 106302208, "aliases": ["ATL", "Atlanta Hartsfield-Jackson International Airport", "Atlanta Hartsfield-Jackson International", "Atlanta Hartsfield-Jackson Airport", "ATL Airport", "Atlanta Hartsfield", "Hartsfield", "Hartsfield Jackson Atlanta International", "Hartsfield Jackson International", "Hartsfield Jackson International Airport", "Atlanta", "Atlanta airport", "Hartsfield Jackson", "Hartsfield-Jackson Atlanta International Airport", "Hartsfield Jackson Atlanta", "A.T.L."]},
          {"name": "Dubai International", "value": 95192160, "aliases": ["DXB", "Dubai International Airport", "Dubai Airport", "DXB Airport", "Dubai", "Dubai Intl", "D.X.B."]},
          {"name": "Tokyo Haneda", "value": 91679814, "aliases": ["HND", "Tokyo Haneda International Airport", "Tokyo Haneda International", "Tokyo Haneda Airport", "HND Airport", "Tokyo International", "Haneda", "Haneda Airport", "Tokyo International Airport", "Haneda International", "Haneda International Airport"]},
          {"name": "Dallas/Fort Worth International", "value": 85660127, "aliases": ["DFW", "Dallas Fort Worth International Airport", "Dallas Fort Worth Airport", "DFW Airport", "Dallas-Ft Worth", "Dallas Ft Worth International Airport", "Dallas Fort Worth", "D.F.W."]},
          {"name": "Shanghai Pudong", "value": 84994548, "aliases": ["PVG", "Shanghai Pudong International Airport", "Shanghai Pudong International", "Shanghai Pudong Airport", "PVG Airport", "Pudong International", "Pudong International Airport", "Pudong", "Pudong Airport"]},
          {"name": "Chicago O’Hare", "value": 84851825, "aliases": ["ORD", "Chicago O’Hare International Airport", "Chicago O’Hare International", "Chicago O’Hare Airport", "ORD Airport", "Chicago O Hare", "Chicago O Hare International Airport", "O Hare Airport", "O Hare International Airport", "O’Hare Airport", "O Hare", "Ohare", "O’Hare International Airport", "Chicago O Hare International", "Chicago O Hare Airport", "O.R.D.", "OHare International", "O Hare International"]},
          {"name": "London Heathrow", "value": 84482126, "aliases": ["LHR", "London Heathrow Airport", "LHR Airport", "Heathrow International Airport", "Heathrow", "Heathrow Airport", "L.H.R.", "London Heathrow International Airport"]},
          {"name": "Istanbul Airport", "value": 84437710, "aliases": ["IST", "IST Airport", "Istanbul International", "İstanbul Havalimanı", "Istanbul Havalimani", "Istanbul International Airport", "New Istanbul Airport"]},
          {"name": "Guangzhou Baiyun", "value": 83582952, "aliases": ["CAN", "Guangzhou Baiyun International Airport", "Guangzhou Baiyun International", "Guangzhou Baiyun Airport", "CAN Airport", "Guangzhou", "Guangzhou Airport", "Baiyun International Airport", "Baiyun", "Baiyun Airport"]},
          {"name": "Denver International", "value": 82427962, "aliases": ["DEN", "Denver International Airport", "Denver Airport", "DEN Airport", "Denver Intl", "DIA", "Denver", "D.E.N."]},
          {"name": "Delhi Indira Gandhi", "value": 78148081, "aliases": ["DEL", "Delhi Indira Gandhi International Airport", "Delhi Indira Gandhi International", "Delhi Indira Gandhi Airport", "DEL Airport", "New Delhi", "New Delhi Airport", "Delhi", "Delhi Airport", "Indira Gandhi", "Indira Gandhi International Airport", "New Delhi Indira Gandhi International Airport", "IGI"]},
          {"name": "Seoul Incheon", "value": 74071475, "aliases": ["ICN", "Seoul Incheon International Airport", "Seoul Incheon International", "Seoul Incheon Airport", "ICN Airport", "Incheon", "Incheon Airport", "Incheon International Airport", "Incheon International"]},
          {"name": "Los Angeles International", "value": 73709594, "aliases": ["LAX", "Los Angeles International Airport", "Los Angeles Airport", "LAX Airport", "Los Angeles", "LA International Airport", "L.A.X."]},
          {"name": "Paris Charles de Gaulle", "value": 72029407, "aliases": ["CDG", "Paris Charles de Gaulle Airport", "CDG Airport", "Charles de Gaulle", "Charles de Gaulle Airport", "Roissy", "Roissy Charles de Gaulle", "Paris CDG", "Paris Charles de Gaulle International Airport", "C.D.G."]},
          {"name": "Beijing Capital", "value": 70742712, "aliases": ["PEK", "Beijing Capital International Airport", "Beijing Capital International", "Beijing Capital Airport", "PEK Airport", "Capital International Airport"]},
          {"name": "Singapore Changi", "value": 69980000, "aliases": ["SIN", "Singapore Changi Airport", "SIN Airport", "Singapore", "Changi", "Changi Airport", "Singapore Airport", "Changi International Airport"]},
          {"name": "Amsterdam Schiphol", "value": 68770805, "aliases": ["AMS", "Amsterdam Schiphol Airport", "AMS Airport", "Schiphol", "Amsterdam", "Amsterdam Airport Schiphol", "Amsterdam Airport"]},
          {"name": "Madrid Barajas", "value": 68179054, "aliases": ["MAD", "Madrid Barajas Airport", "MAD Airport", "Madrid", "Barajas", "Madrid Airport", "Adolfo Suarez Madrid Barajas", "Adolfo Suarez Madrid Barajas Airport"]},
          {"name": "Shenzhen Bao’an", "value": 66485213, "aliases": ["SZX", "Shenzhen Bao’an International Airport", "Shenzhen Bao’an International", "Shenzhen Bao’an Airport", "SZX Airport", "Shenzhen", "Baoan", "Shenzhen Bao An", "Shenzhen Bao An International Airport"]},
          {"name": "Kuala Lumpur International", "value": 63326064, "aliases": ["KUL", "Kuala Lumpur International Airport", "Kuala Lumpur Airport", "KUL Airport", "Kuala Lumpur", "KLIA", "KLIA 1", "KLIA2", "KLIA 2"]},
          {"name": "Frankfurt", "value": 63186114, "aliases": ["FRA", "Frankfurt Airport", "FRA Airport", "Frankfurt International Airport"]},
          {"name": "Bangkok Suvarnabhumi", "value": 62902056, "aliases": ["BKK", "Bangkok Suvarnabhumi Airport", "BKK Airport", "Suvarnabhumi", "Suvarnabhumi Airport", "Bangkok Suvarnabhumi International Airport"]},
          {"name": "New York JFK", "value": 62629455, "aliases": ["JFK", "New York John F. Kennedy International Airport", "New York John F. Kennedy International", "New York John F. Kennedy Airport", "JFK Airport", "John F Kennedy", "J F K", "John F Kennedy International Airport", "Kennedy", "Kennedy Airport", "John F Kennedy Airport", "John Kennedy", "Kennedy International Airport", "New York Kennedy", "John F Kennedy International", "JFK International Airport", "JFK International"]},
          {"name": "Hong Kong International", "value": 60992000, "aliases": ["HKG", "Hong Kong International Airport", "Hong Kong Airport", "HKG Airport", "Hong Kong", "HKIA", "Chek Lap Kok"]},
          {"name": "Orlando International", "value": 57675573, "aliases": ["MCO", "Orlando International Airport", "Orlando Airport", "MCO Airport", "Orlando"]},
          {"name": "Barcelona El Prat", "value": 57483036, "aliases": ["BCN", "Barcelona El Prat Airport", "BCN Airport", "El Prat", "Barcelona", "Barcelona Airport", "Josep Tarradellas Barcelona El Prat Airport"]},
          {"name": "Chengdu Tianfu", "value": 56686738, "aliases": ["TFU", "Chengdu Tianfu International Airport", "Chengdu Tianfu International", "Chengdu Tianfu Airport", "TFU Airport", "Tianfu", "Tianfu Airport"]},
          {"name": "Mumbai Chhatrapati Shivaji", "value": 55492394, "aliases": ["BOM", "Mumbai Chhatrapati Shivaji International Airport", "Mumbai Chhatrapati Shivaji International", "Mumbai Chhatrapati Shivaji Airport", "BOM Airport", "Mumbai", "Mumbai Airport", "Bombay", "Chhatrapati Shivaji", "Chhatrapati Shivaji Maharaj International Airport", "Mumbai Chhatrapati Shivaji Maharaj International Airport"]},
          {"name": "Miami International", "value": 55314661, "aliases": ["MIA", "Miami International Airport", "Miami Airport", "MIA Airport", "Miami", "M.I.A."]},
          {"name": "Las Vegas Harry Reid", "value": 54989185, "aliases": ["LAS", "Las Vegas Harry Reid International Airport", "Las Vegas Harry Reid International", "Las Vegas Harry Reid Airport", "LAS Airport", "Las Vegas", "Las Vegas Airport", "Vegas", "Harry Reid", "Harry Reid International Airport", "McCarran", "McCarran International Airport", "Las Vegas McCarran", "L.A.S."]},
          {"name": "Jakarta Soekarno Hatta", "value": 54940134, "aliases": ["CGK", "Jakarta Soekarno Hatta International Airport", "Jakarta Soekarno Hatta International", "Jakarta Soekarno Hatta Airport", "CGK Airport", "Soekarno Hatta", "Soekarno Hatta International Airport"]},
          {"name": "San Francisco International", "value": 54532613, "aliases": ["SFO", "San Francisco International Airport", "San Francisco Airport", "SFO Airport", "San Francisco", "S.F.O."]},
          {"name": "Doha Hamad", "value": 54351133, "aliases": ["DOH", "Doha Hamad International Airport", "Doha Hamad International", "Doha Hamad Airport", "DOH Airport", "Doha", "Hamad", "Hamad International Airport"]},
          {"name": "Beijing Daxing", "value": 53618949, "aliases": ["PKX", "Beijing Daxing International Airport", "Beijing Daxing International", "Beijing Daxing Airport", "PKX Airport", "Daxing", "Daxing International Airport"]},
          {"name": "Charlotte Douglas", "value": 53574392, "aliases": ["CLT", "Charlotte Douglas International Airport", "Charlotte Douglas International", "Charlotte Douglas Airport", "CLT Airport", "Charlotte", "Charlotte Airport"]},
          {"name": "Jeddah King Abdulaziz", "value": 53538280, "aliases": ["JED", "Jeddah King Abdulaziz International Airport", "Jeddah King Abdulaziz International", "Jeddah King Abdulaziz Airport", "JED Airport", "Jeddah", "King Abdulaziz", "King Abdulaziz International Airport"]},
          {"name": "Seattle Tacoma", "value": 52715181, "aliases": ["SEA", "Seattle Tacoma International Airport", "Seattle Tacoma International", "Seattle Tacoma Airport", "SEA Airport", "Seattle", "Seattle Airport", "SeaTac", "Sea Tac", "S.E.A."]},
          {"name": "Manila Ninoy Aquino", "value": 52020551, "aliases": ["MNL", "Manila Ninoy Aquino International Airport", "Manila Ninoy Aquino International", "Manila Ninoy Aquino Airport", "MNL Airport", "Manila", "Ninoy Aquino", "Ninoy Aquino International Airport", "NAIA"]},
          {"name": "Phoenix Sky Harbor", "value": 51620420, "aliases": ["PHX", "Phoenix Sky Harbor International Airport", "Phoenix Sky Harbor International", "Phoenix Sky Harbor Airport", "PHX Airport", "Phoenix", "Sky Harbor", "Phoenix Airport", "Sky Harbor International Airport", "P.H.X."]},
          {"name": "Rome Fiumicino", "value": 50987924, "aliases": ["FCO", "Rome Leonardo da Vinci Fiumicino Airport", "Rome Leonardo da Vinci Fiumicino", "FCO Airport", "Fiumicino", "Leonardo da Vinci", "Leonardo da Vinci Fiumicino Airport", "Rome Fiumicino Airport", "Leonardo da Vinci International Airport", "Fiumicino Airport"]},
          {"name": "Hangzhou Xiaoshan", "value": 50459018, "aliases": ["HGH", "Hangzhou Xiaoshan International Airport", "Hangzhou Xiaoshan International", "Hangzhou Xiaoshan Airport", "HGH Airport", "Hangzhou", "Xiaoshan"]},
          {"name": "Shanghai Hongqiao", "value": 50151025, "aliases": ["SHA", "Shanghai Hongqiao International Airport", "Shanghai Hongqiao International", "Shanghai Hongqiao Airport", "SHA Airport", "Hongqiao", "Hongqiao Airport"]},
          {"name": "Chongqing Jiangbei", "value": 50094770, "aliases": ["CKG", "Chongqing Jiangbei International Airport", "Chongqing Jiangbei International", "Chongqing Jiangbei Airport", "CKG Airport", "Chongqing", "Jiangbei"]},
          {"name": "Kunming Changshui", "value": 49705725, "aliases": ["KMG", "Kunming Changshui International Airport", "Kunming Changshui International", "Kunming Changshui Airport", "KMG Airport", "Kunming", "Changshui"]},
          {"name": "Xi’an Xianyang", "value": 48535594, "aliases": ["XIY", "Xi’an Xianyang International Airport", "Xi’an Xianyang International", "Xi’an Xianyang Airport", "XIY Airport", "Xian", "Xianyang", "Xi An Xianyang", "Xi An"]},
          {"name": "Istanbul Sabiha Gökçen", "value": 48407318, "aliases": ["SAW", "Istanbul Sabiha Gokcen International Airport", "Istanbul Sabiha Gokcen International", "Istanbul Sabiha Gokcen Airport", "SAW Airport", "Sabiha Gokcen", "Sabiha Gokcen International Airport", "Sabiha Gökçen Airport", "Sabiha Gokcen International"]},
          {"name": "Houston George Bush", "value": 48131213, "aliases": ["IAH", "Houston George Bush Intercontinental Airport", "Houston George Bush Intercontinental", "IAH Airport", "Bush", "George Bush", "Houston Intercontinental", "George Bush Intercontinental", "George Bush Intercontinental Airport", "Houston Bush", "Bush Intercontinental"]},
          {"name": "Taipei Taoyuan", "value": 47795969, "aliases": ["TPE", "Taipei Taoyuan International Airport", "Taipei Taoyuan International", "Taipei Taoyuan Airport", "TPE Airport", "Taoyuan", "Taiwan Taoyuan", "Taiwan Taoyuan International Airport"]},
          {"name": "Toronto Pearson", "value": 47300000, "aliases": ["YYZ", "Toronto Pearson International Airport", "Toronto Pearson International", "Toronto Pearson Airport", "YYZ Airport", "Pearson", "Pearson International Airport", "Lester B Pearson"]},
          {"name": "São Paulo Guarulhos", "value": 47188085, "aliases": ["GRU", "Sao Paulo Guarulhos International Airport", "Sao Paulo Guarulhos International", "Sao Paulo Guarulhos Airport", "GRU Airport", "Guarulhos"]},
          {"name": "Newark Liberty", "value": 47000085, "aliases": ["EWR", "New York Newark Liberty International Airport", "New York Newark Liberty International", "New York Newark Liberty Airport", "EWR Airport", "Newark", "Newark Airport", "Newark Liberty International Airport", "Newark International Airport", "Newark Liberty Airport"]},
          {"name": "Bogotá El Dorado", "value": 45470707, "aliases": ["BOG", "Bogota El Dorado International Airport", "Bogota El Dorado International", "Bogota El Dorado Airport", "BOG Airport", "Bogota", "El Dorado", "El Dorado International Airport"]},
          {"name": "Mexico City International", "value": 44605800, "aliases": ["MEX", "Mexico City International Airport", "Mexico City Airport", "MEX Airport", "Mexico City", "Benito Juarez", "Benito Juarez International Airport"]},
          {"name": "Bengaluru Kempegowda", "value": 43817465, "aliases": ["BLR", "Bengaluru Kempegowda International Airport", "Bengaluru Kempegowda International", "Bengaluru Kempegowda Airport", "BLR Airport", "Bengaluru", "Bangalore", "Bangalore Airport", "Kempegowda", "Kempegowda International Airport", "Bangalore International Airport"]},
          {"name": "Moscow Sheremetyevo", "value": 43427591, "aliases": ["SVO", "Moscow Sheremetyevo International Airport", "Moscow Sheremetyevo International", "Moscow Sheremetyevo Airport", "SVO Airport", "Sheremetyevo", "Sheremetyevo International Airport"]},
          {"name": "Munich", "value": 43394442, "aliases": ["MUC", "Munich Airport", "MUC Airport", "Munich International Airport", "Franz Josef Strauss"]},
          {"name": "Boston Logan", "value": 43236013, "aliases": ["BOS", "Boston Logan International Airport", "Boston Logan International", "Boston Logan Airport", "BOS Airport", "Boston", "Boston Airport", "Logan", "Logan International Airport", "Logan Airport", "B.O.S."]},
          {"name": "London Gatwick", "value": 42771000, "aliases": ["LGW", "London Gatwick Airport", "LGW Airport", "Gatwick", "Gatwick Airport"]},
          {"name": "Sydney Kingsford Smith", "value": 42566527, "aliases": ["SYD", "Sydney Kingsford Smith Airport", "SYD Airport", "Sydney", "Sydney Airport", "Kingsford Smith", "Sydney International Airport"]},
          {"name": "Ho Chi Minh City (Tan Son Nhat)", "value": 42413299, "aliases": ["SGN", "Ho Chi Minh City International Airport", "Ho Chi Minh City International", "Ho Chi Minh City Airport", "SGN Airport", "Ho Chi Minh City", "Saigon", "Tan Son Nhat", "Tan Son Nhat International Airport", "Tan Son Nhat Airport", "Ho Chi Minh City Tan Son Nhat International Airport", "Saigon Airport"]},
          {"name": "Tokyo Narita", "value": 42255291, "aliases": ["NRT", "Tokyo Narita International Airport", "Tokyo Narita International", "Tokyo Narita Airport", "NRT Airport", "Narita", "Narita Airport", "Narita International Airport", "Narita International"]},
          {"name": "Riyadh King Khalid", "value": 40078594, "aliases": ["RUH", "Riyadh King Khalid International Airport", "Riyadh King Khalid International", "Riyadh King Khalid Airport", "RUH Airport", "Riyadh", "King Khalid", "King Khalid International Airport"]},
          {"name": "Antalya", "value": 39000177, "aliases": ["AYT", "Antalya Airport", "AYT Airport"]},
          {"name": "Melbourne", "value": 36694074, "aliases": ["MEL", "Melbourne Airport", "MEL Airport", "Melbourne International Airport", "Tullamarine"]},
          {"name": "Dublin", "value": 36402926, "aliases": ["DUB", "Dublin Airport", "DUB Airport", "D.U.B."]},
          {"name": "Lisbon Humberto Delgado", "value": 36126000, "aliases": ["LIS", "Lisbon Humberto Delgado Airport", "LIS Airport", "Lisbon", "Lisbon Airport", "Humberto Delgado", "Humberto Delgado Airport", "Lisbon Portela"]},
          {"name": "Minneapolis Saint Paul", "value": 36071627, "aliases": ["MSP", "Minneapolis Saint Paul International Airport", "Minneapolis Saint Paul International", "Minneapolis Saint Paul Airport", "MSP Airport", "Minneapolis", "Minneapolis St Paul", "Minneapolis St Paul International Airport", "Minneapolis Airport", "Twin Cities"]},
          {"name": "Paris Orly", "value": 34928909, "aliases": ["ORY", "Paris Orly Airport", "ORY Airport", "Orly", "Orly Airport"]},
          {"name": "Osaka Kansai", "value": 34096882, "aliases": ["KIX", "Osaka Kansai International Airport", "Osaka Kansai International", "Osaka Kansai Airport", "KIX Airport", "Kansai", "Kansai International Airport"]},
          {"name": "Athens Eleftherios Venizelos", "value": 33993746, "aliases": ["ATH", "ATH Airport", "Athens", "Athens International Airport", "Athens Airport", "Eleftherios Venizelos", "Athens International Airport Eleftherios Venizelos", "Athens Eleftherios Venizelos Airport"]},
          {"name": "Hanoi Noi Bai", "value": 33901329, "aliases": ["HAN", "Hanoi Noi Bai International Airport", "Hanoi Noi Bai International", "Hanoi Noi Bai Airport", "HAN Airport", "Hanoi", "Noi Bai", "Noi Bai International Airport"]},
          {"name": "Palma de Mallorca", "value": 33806427, "aliases": ["PMI", "Palma de Mallorca Airport", "PMI Airport", "Palma", "Mallorca", "Majorca"]},
          {"name": "Chengdu Shuangliu", "value": 33518945, "aliases": ["CTU", "Chengdu Shuangliu International Airport", "Chengdu Shuangliu International", "Chengdu Shuangliu Airport", "CTU Airport", "Shuangliu", "Shuangliu Airport"]},
          {"name": "Detroit Metropolitan Wayne County", "value": 33370000, "aliases": ["DTW", "Detroit Metropolitan Wayne County Airport", "DTW Airport", "Detroit", "Detroit Metro", "Detroit Metropolitan", "Detroit Metro Airport", "Detroit Metropolitan Airport"]},
          {"name": "New York LaGuardia", "value": 32791050, "aliases": ["LGA", "New York LaGuardia Airport", "LGA Airport", "LaGuardia", "La Guardia", "LaGuardia Airport", "La Guardia Airport", "New York La Guardia", "New York La Guardia Airport", "L.G.A."]},
          {"name": "Zürich", "value": 32593966, "aliases": ["ZRH", "Zurich Airport", "ZRH Airport"]},
          {"name": "Vienna International", "value": 32559115, "aliases": ["VIE", "Vienna International Airport", "Vienna Airport", "VIE Airport", "Vienna", "Schwechat"]},
          {"name": "Abu Dhabi Zayed", "value": 32488724, "aliases": ["AUH", "Abu Dhabi Zayed International Airport", "Abu Dhabi Zayed International", "Abu Dhabi Zayed Airport", "AUH Airport", "Abu Dhabi", "Abu Dhabi International Airport", "Zayed", "Zayed International Airport"]},
          {"name": "Copenhagen", "value": 32433694, "aliases": ["CPH", "Copenhagen Airport", "CPH Airport", "Kastrup"]},
          {"name": "Fort Lauderdale Hollywood", "value": 32208419, "aliases": ["FLL", "Fort Lauderdale Hollywood International Airport", "Fort Lauderdale Hollywood International", "Fort Lauderdale Hollywood Airport", "FLL Airport", "Fort Lauderdale", "Ft Lauderdale", "Fort Lauderdale Airport", "Ft Lauderdale Hollywood International Airport"]},
          {"name": "Manchester", "value": 32117556, "aliases": ["MAN", "Manchester Airport", "MAN Airport"]},
          {"name": "Jeju International", "value": 31648915, "aliases": ["CJU", "Jeju International Airport", "Jeju Airport", "CJU Airport", "Jeju"]},
          {"name": "Bangkok Don Mueang", "value": 31644453, "aliases": ["DMK", "Bangkok Don Mueang International Airport", "Bangkok Don Mueang International", "Bangkok Don Mueang Airport", "DMK Airport", "Don Mueang", "Don Muang", "Don Mueang International Airport", "Bangkok Don Muang"]},
          {"name": "Nanjing Lukou", "value": 31378166, "aliases": ["NKG", "Nanjing Lukou International Airport", "Nanjing Lukou International", "Nanjing Lukou Airport", "NKG Airport", "Nanjing", "Lukou"]},
          {"name": "Milan Malpensa", "value": 31372691, "aliases": ["MXP", "Milan Malpensa Airport", "MXP Airport", "Malpensa", "Malpensa Airport", "Malpensa International Airport"]},
          {"name": "Wuhan Tianhe", "value": 31339277, "aliases": ["WUH", "Wuhan Tianhe International Airport", "Wuhan Tianhe International", "Wuhan Tianhe Airport", "WUH Airport", "Wuhan", "Tianhe"]},
          {"name": "Cairo International", "value": 31137557, "aliases": ["CAI", "Cairo International Airport", "Cairo Airport", "CAI Airport", "Cairo"]},
          {"name": "Hyderabad Rajiv Gandhi", "value": 30993603, "aliases": ["HYD", "Hyderabad Rajiv Gandhi International Airport", "Hyderabad Rajiv Gandhi International", "Hyderabad Rajiv Gandhi Airport", "HYD Airport", "Hyderabad", "Rajiv Gandhi", "Rajiv Gandhi International Airport"]},
          {"name": "Changsha Huanghua", "value": 30253675, "aliases": ["CSX", "Changsha Huanghua International Airport", "Changsha Huanghua International", "Changsha Huanghua Airport", "CSX Airport", "Changsha", "Huanghua"]},
          {"name": "Philadelphia International", "value": 30136790, "aliases": ["PHL", "Philadelphia International Airport", "Philadelphia Airport", "PHL Airport", "Philadelphia", "Philly"]},
          {"name": "London Stansted", "value": 30047146, "aliases": ["STN", "London Stansted Airport", "STN Airport", "Stansted", "Stansted Airport"]},
          {"name": "Cancún International", "value": 29478653, "aliases": ["CUN", "Cancun International Airport", "Cancun Airport", "CUN Airport", "Cancun"]},
          {"name": "Xiamen Gaoqi", "value": 29193712, "aliases": ["XMN", "Xiamen Gaoqi International Airport", "Xiamen Gaoqi International", "Xiamen Gaoqi Airport", "XMN Airport", "Xiamen", "Gaoqi"]},
          {"name": "Zhengzhou Xinzheng", "value": 29191990, "aliases": ["CGO", "Zhengzhou Xinzheng International Airport", "Zhengzhou Xinzheng International", "Zhengzhou Xinzheng Airport", "CGO Airport", "Zhengzhou", "Xinzheng"]},
          {"name": "Ürümqi Tianshan", "value": 29179737, "aliases": ["URC", "Urumqi Tianshan International Airport", "Urumqi Tianshan International", "Urumqi Tianshan Airport", "URC Airport", "Urumqi", "Tianshan", "Urumqi Diwopu International Airport"]},
          {"name": "Washington Dulles", "value": 29008830, "aliases": ["IAD", "Washington Dulles International Airport", "Washington Dulles International", "Washington Dulles Airport", "IAD Airport", "Dulles", "Dulles International Airport", "Dulles Airport", "Dulles International"]},
          {"name": "Okinawa Naha", "value": 28962160, "aliases": ["OKA", "Okinawa Naha Airport", "OKA Airport", "Naha", "Naha Airport"]},
          {"name": "Fukuoka", "value": 28384582, "aliases": ["FUK", "Fukuoka Airport", "FUK Airport"]},
          {"name": "Salt Lake City International", "value": 28158007, "aliases": ["SLC", "Salt Lake City International Airport", "Salt Lake City Airport", "SLC Airport", "Salt Lake City", "Salt Lake"]},
          {"name": "Lima Jorge Chávez", "value": 27420159, "aliases": ["LIM", "Lima Jorge Chavez International Airport", "Lima Jorge Chavez International", "Lima Jorge Chavez Airport", "LIM Airport", "Lima", "Jorge Chavez", "Jorge Chavez International Airport"]}
        ],
        "source": [
          "https://wais.world/267-2/"
        ]
      }
    ]
  },
  {
    "title": "Disney Animation, 1989–1999",
    "blurb": "10 theatrical features from Walt Disney Animation Studios. Pixar films are excluded.",
    "scene": "animation",
    "rounds": [
      {
        "label": "Name a Disney Animation film from 1989 to 1999",
        "metric": "Theatrical release year",
        "unit": "",
        "direction": "asc",
        "ruleLabel": "earliest → latest",
        "startHint": "Start with the earliest film you can name.",
        "nextHint": "Name a film that opened later than",
        "scope": "Disney Animation 1989–99",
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
              "Disney Mulan",
              "Disney’s Mulan"
            ]
          },
          {
            "name": "Hercules",
            "value": 1997,
            "aliases": [
              "Hercules 1997",
              "Disney Hercules",
              "Disney’s Hercules"
            ]
          },
          {
            "name": "The Hunchback of Notre Dame",
            "value": 1996,
            "aliases": [
              "Hunchback of Notre Dame",
              "The Hunchback",
              "Hunchback",
              "Disney The Hunchback of Notre Dame",
              "Disney’s The Hunchback of Notre Dame",
              "The Hunchback of Notre Dame 1996",
              "Disney Hunchback of Notre Dame",
              "Disney’s Hunchback of Notre Dame",
              "Hunchback of Notre Dame 1996",
              "Hunchback of Notredame",
              "Hunchback Notre Dame",
              "The Hunchback of Notredame",
              "HOND",
              "THOND"
            ]
          },
          {
            "name": "Pocahontas",
            "value": 1995,
            "aliases": [
              "Pocahontas 1995",
              "Disney Pocahontas",
              "Disney’s Pocahontas"
            ]
          },
          {
            "name": "The Lion King",
            "value": 1994,
            "aliases": [
              "Lion King",
              "Lion King 1994",
              "The Lion King 1994",
              "Disney The Lion King",
              "Disney’s The Lion King",
              "Disney Lion King",
              "Disney’s Lion King",
              "TLK"
            ]
          },
          {
            "name": "Aladdin",
            "value": 1992,
            "aliases": [
              "Aladdin 1992",
              "Disney Aladdin",
              "Disney’s Aladdin"
            ]
          },
          {
            "name": "Beauty and the Beast",
            "value": 1991,
            "aliases": [
              "Beauty & the Beast",
              "Beauty and the Beast 1991",
              "Beauty and Beast",
              "Disney Beauty and the Beast",
              "Disney’s Beauty and the Beast",
              "Disney Beauty & the Beast",
              "Disney’s Beauty & the Beast",
              "Beauty & the Beast 1991",
              "BATB",
              "Beauty Beast"
            ]
          },
          {
            "name": "The Rescuers Down Under",
            "value": 1990,
            "aliases": [
              "Rescuers Down Under",
              "Rescuers 2",
              "The Rescuers 2",
              "Disney The Rescuers Down Under",
              "Disney’s The Rescuers Down Under",
              "The Rescuers Down Under 1990",
              "Disney Rescuers Down Under",
              "Disney’s Rescuers Down Under",
              "Rescuers Down Under 1990",
              "Rescuers II",
              "The Rescuers II",
              "Rescuers Downunder",
              "The Rescuers Downunder"
            ]
          },
          {
            "name": "The Little Mermaid",
            "value": 1989,
            "aliases": [
              "Little Mermaid",
              "Little Mermaid 1989",
              "The Little Mermaid 1989",
              "Disney The Little Mermaid",
              "Disney’s The Little Mermaid",
              "Disney Little Mermaid",
              "Disney’s Little Mermaid",
              "TLM"
            ]
          }
        ],
        "source": [
          "https://d23.com/a-to-z/animated-features-classic/",
          "https://d23.com/a-to-z/fantasia2000-film/"
        ]
      }
    ]
  },
  {
    title: 'Forbes’ 2025 World’s Billionaires',
    blurb: 'All 3,028 people on the March 7 list. Use full names. Ties count once.',
    scene: 'money',
    rounds: [{
      label: 'Name a billionaire',
      metric: 'Estimated net worth (USD)',
      unit: 'billion USD',
      direction: 'desc',
      ruleLabel: 'highest → lowest',
      startHint: 'Start with the richest person you can name.',
      nextHint: 'Name someone worth less than',
      scope: 'Forbes 2025 · net worth',
      entries: billionaires,
      source: [
        'https://www.forbes.com/sites/forbespr/2025/04/01/elon-musk-tops-forbes-39th-annual-billionaires-list/',
        'https://github.com/johnrdoran/Forbes-Billionaire-Data/blob/main/Forbes%20Billionaire%20List%202025.csv'
      ]
    }]
  }
];
