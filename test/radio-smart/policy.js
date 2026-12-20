/* Central, read-only catalogue configuration. Only repository maintainers publish changes.
   Ownership: https://www.eurozet.pl/O-nas/Grupa-kapitalowa and https://www.eurozet.pl/O-nas
   Radio Plus regional affiliates are not inferred from the brand alone.
   Metadata endpoints need separate documented permission and technical validation. */
window.LGRadioPolicyData = {
  "version": 1,
  "groups": [
    {
      "id": "eurozet",
      "name": "Grupa Eurozet",
      "blocked": true,
      "until": "",
      "rules": [
        {
          "kind": "namePrefix",
          "value": "Radio ZET",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "ZET Chilli",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Chillizet",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Meloradio",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Antyradio",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Radio Złote Przeboje",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Złote Przeboje",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Radio Pogoda",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Radio KISS FM",
          "country": "PL"
        },
        {
          "kind": "namePrefix",
          "value": "TOK FM",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "namePrefix",
          "value": "Radio TOK FM",
          "country": "PL",
          "allowUnknownCountry": true
        },
        {
          "kind": "domain",
          "value": "radiozet.pl"
        },
        {
          "kind": "domain",
          "value": "antyradio.pl"
        },
        {
          "kind": "domain",
          "value": "meloradio.pl"
        },
        {
          "kind": "domain",
          "value": "chillizet.pl"
        },
        {
          "kind": "domain",
          "value": "tokfm.pl"
        },
        {
          "kind": "domain",
          "value": "zloteprzeboje.pl"
        },
        {
          "kind": "domain",
          "value": "radiopogoda.pl"
        },
        {
          "kind": "domain",
          "value": "tuba.fm"
        },
        {
          "kind": "urlPrefix",
          "value": "https://r.dcs.redcdn.pl/sc/o2/Eurozet/"
        },
        {
          "kind": "url",
          "value": "https://radiostream.pl/tuba8904-1.mp3"
        },
        {
          "kind": "url",
          "value": "https://radiostream.pl/tuba10-2.mp3"
        }
      ]
    },
    {
      "id": "rmf",
      "name": "Grupa RMF",
      "blocked": false,
      "until": "",
      "rules": [
        {
          "kind": "domain",
          "value": "rmfstream.pl"
        },
        {
          "kind": "domain",
          "value": "rmf.fm"
        }
      ]
    },
    {
      "id": "polskieradio",
      "name": "Polskie Radio",
      "blocked": false,
      "until": "",
      "rules": [
        {
          "kind": "domain",
          "value": "polskieradio.pl"
        }
      ]
    },
    {
      "id": "zpr",
      "name": "Grupa radiowa ZPR",
      "blocked": false,
      "until": "",
      "rules": [
        {
          "kind": "domain",
          "value": "eska.pl"
        }
      ]
    },
    {
      "id": "radio-plus-network",
      "name": "Sieć Radio Plus (odrębna, współpraca nadawców)",
      "blocked": false,
      "until": "",
      "rules": [
        {
          "kind": "namePrefix",
          "value": "Radio Plus",
          "country": "PL"
        }
      ]
    }
  ],
  "stations": [],
  "adFree": [
    {
      "rule": {
        "kind": "url",
        "value": "https://stream.srg-ssr.ch/srgssr/rsj/mp3/128"
      },
      "evidence": "https://www.radioswissjazz.ch/de/faq",
      "streamSource": "https://www.radioswissjazz.ch/de/empfang/internet",
      "checked": "2026-12-20",
      "station": {
        "name": "Radio Swiss Jazz",
        "url": "https://stream.srg-ssr.ch/srgssr/rsj/mp3/128",
        "genre": "jazz smooth instrumental",
        "code": "CH",
        "codec": "MP3",
        "bitrate": 128,
        "source": "https://www.radioswissjazz.ch/de/empfang/internet"
      }
    },
    {
      "rule": {
        "kind": "url",
        "value": "https://stream.srg-ssr.ch/srgssr/rsc_de/mp3/128"
      },
      "evidence": "https://www.radioswissclassic.ch/de/ueber-uns",
      "streamSource": "https://www.radioswissclassic.ch/de/empfang/internet",
      "checked": "2026-12-20",
      "station": {
        "name": "Radio Swiss Classic",
        "url": "https://stream.srg-ssr.ch/srgssr/rsc_de/mp3/128",
        "genre": "classical instrumental relax",
        "code": "CH",
        "codec": "MP3",
        "bitrate": 128,
        "source": "https://www.radioswissclassic.ch/de/empfang/internet"
      }
    },
    {
      "rule": {
        "kind": "url",
        "value": "https://stream.srg-ssr.ch/srgssr/rsp/mp3/128"
      },
      "evidence": "https://www.radioswisspop.ch/de/faq",
      "streamSource": "https://www.radioswisspop.ch/de/empfang/internet",
      "checked": "2026-12-20",
      "station": {
        "name": "Radio Swiss Pop",
        "url": "https://stream.srg-ssr.ch/srgssr/rsp/mp3/128",
        "genre": "pop soft easy",
        "code": "CH",
        "codec": "MP3",
        "bitrate": 128,
        "source": "https://www.radioswisspop.ch/de/empfang/internet"
      }
    }
  ],
  "metadata": []
};
