import base64,sys
s=open('tools/shell.orig.html').read()
font=base64.b64encode(open('tools/blockhead.woff2','rb').read()).decode()
fonts={k: base64.b64encode(open('tools/exo2-%s.woff2' % k,'rb').read()).decode() for k in ['600','800','800i']}
def rep(a,b):
    global s
    assert s.count(a)==1, a[:60]
    s=s.replace(a,b)
rep("""    --kick: #ff8a1f; --snare: #e8333b; --tom1: #f5d020; --tom2: #2f7bff; --tom3: #22c55e;
    --hihat: #f5d020; --ride: #2f7bff; --crash1: #22c55e; --crash2: #a855f7;""","""    --kick: #ff6a00; --snare: #e8333b; --tom1: #22d3ee; --tom2: #2f6bff; --tom3: #a855f7;
    --hihat: #f5c518; --ride: #d08a45; --crash1: #22c55e; --crash2: #a3e635;""")
rep("</style>\n</head>", open('tools/skin.css').read().replace('__FONT__',font).replace('__EXO600__',fonts['600']).replace('__EXO800__',fonts['800']).replace('__EXO800I__',fonts['800i'])+"</style>\n</head>")
rep('<body>\n<div class="banner" id="banner"></div>','<body>\n<canvas id="barn" aria-hidden="true"></canvas><canvas id="crowd" aria-hidden="true"></canvas><div id="moodTint" aria-hidden="true"></div><div id="dim" aria-hidden="true"></div>\n<div class="banner" id="banner"></div>')
rep('<h1>DRUM <span>HERO</span></h1>','<h1 class="logo"><canvas class="emblem" aria-hidden="true"></canvas>DRUM <span>HERO</span></h1>')
rep('<div class="f tile" id="tContinue" style="--c:var(--snare)"><b>Continue</b><i id="contSong"></i><i id="contPath"></i></div>','<div class="f tile" id="tContinue" style="--c:var(--snare)"><b>Continue</b><i id="contSong"></i><i id="contPath"></i><canvas class="art" id="contArt" aria-hidden="true"></canvas></div>')
rep('<div class="cols" id="libCols"><div id="rail"></div><div id="rows"></div></div>','<div class="cols" id="libCols"><div id="rail"></div><div id="rows"></div><div id="libArt" aria-hidden="true"><canvas class="art"></canvas><div class="artBpm"></div></div></div>')
rep('<div><h2 id="rdTitle"></h2><div class="facts" id="rdFacts"></div></div>','<div class="rdLeft"><canvas class="art" id="rdArt" aria-hidden="true"></canvas><h2 id="rdTitle"></h2><div class="facts" id="rdFacts"></div></div>')
old=s[s.index('<section id="play"'):s.index('<div id="sectionTag">')]
rep(old,'''<section id="play" class="screen" hidden>
  <canvas id="highway"></canvas>
  <div class="hud">
    <div class="hl">
      <div id="starMeter" role="meter" aria-label="Stars" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><u><i></i></u><u><i></i></u><u><i></i></u><u><i></i></u><u><i></i></u></div></div>
    <div class="hc"><div class="streakban"><b id="streak">0</b> Streak</div><div id="judge"></div></div>
    <div class="hr"><div class="scorebox"><small>Score</small><div class="big" id="score">0</div></div>
      <div class="mrow"><div id="multMeter" role="meter" aria-label="Streak to the next multiplier" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0"><i></i></div><div class="mult" id="mult">x1</div></div>
      <div id="passTag"></div><div id="passStars"></div></div>
  </div>
  ''')
open('src/shell.html','w').write(s)
print('shell patched')
