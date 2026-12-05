/* All on-screen text, in English and Spanish. */
export const appCopy={
  en:{
    htmlLang:"en",documentTitle:"Journey of a Prompt",brand:"Journey of a prompt",timerLabel:"Time in this example",
    kicker:(i,n,name)=>`Stop ${i} of ${n} · ${name}`,
    cellularTitle:"If you use mobile data",cellularSay:"The phone sends by radio to a <b>cell tower</b> on your carrier’s network.",
    next:"Next stop →",nextStep:"Next",back:"Go back one step",
    introTitle:"What happens after you send a prompt to ChatGPT?",introSay:"Follow one message, from your phone to the AI and back.",introName:"Intro",jump:"Jump to a stop",start:"Start trip",
    cont:"Continue",again:"Predict again",stepOf:(i,n)=>`Step ${i} of ${n}`,ready:l=>`Take your time. Tap “${l}” when you are ready.`,slow:"Slow",fast:"Fast",auto:"Auto",autoOn:"Auto-play is on: it moves on by itself. Tap to pause.",autoOff:"Auto-play: let it move on by itself",
    replay:"Replay trip",restart:"Start over",
    replayDone:"That was real speed: about <b>one second</b>. No country and no company owns the internet. It is billions of machines that agree to pass a stranger's message along.",
    promptLines:["The capital of","France is..."],prompt:"The capital of France is",
    keyboard:{locale:"EN",middle:"asdfghjkl",underline:"France",suggestions:["“is”","isn’t","issued"]},
    answer:["Paris,","the","City","of","Light."],
    labels:{model:"6.2 Astra",effort:"High",ask:"Ask anything",message:"Message",wifi:"Wi-Fi router",tower:"Cell tower · mobile data",provider:"Internet provider",router:"router",fiber:"glass fiber cable",sea:"Ocean floor|13,000 feet deep",speed:"450 million mph",you:"Your phone|Florida",far:"The AI's data center",dcs:"Data center|New York",to:"To",
      dc:"DATA CENTER",dnsTitle:"The internet's address book",guard:"Security check",checking:"Checking…",ok:"✓ It's you",director:"Traffic director",busy:"busy",free:"free",gpu:"GPU",hair:"a human hair, for size",glass:"one glass thread"},
    stops:[
      {name:"Your phone",title:"It starts with Send",say:"Tap the blue <b>Send</b> button.",action:"Send",
       beats:[["Words become numbers",["Computers only understand <b>1s and 0s</b>.","Every letter becomes <b>eight</b> of them.",["216","ones and zeros for one short question"]]],
              ["Locked with a key",["Your phone <b>scrambles</b> the numbers.","On the way, nobody can read them.","Sealed. <b>Follow the envelope.</b>"]]]},
      {name:"Through the air",title:"The first hop is Wi-Fi",say:"On Wi-Fi, your phone talks to the <b>router</b>. On mobile data, it talks to a <b>cell tower</b>.",action:"Follow Wi-Fi",
       beats:[["From home to the internet",["Wi-Fi carries your question across the room to the <b>router</b>.","This home has <b>fiber</b>. Light carries the question down the line.","Your <b>internet provider</b> forwards the question toward the AI."]]]},
      {name:"The internet",title:"The long trip",say:"From your phone in <b>Florida</b> to a data center in <b>New York</b>.",action:"Start the trip",
       beats:[["It travels as light",["Through glass threads as thin as a <b>hair</b>.",["124,000 miles","every second. Five laps around the Earth."]]],
              ["Under the ocean",["To reach other continents, cables cross the <b>sea floor</b>.","Each is as thick as a <b>garden hose</b>.",["600 cables","carry almost all the world's data. Not satellites."]]]]},
      {name:"Data center",title:"The data center",say:"A giant building of computers that <b>never sleep</b>.",action:"Go inside",
       beats:[["The front door",["A check: is it <b>really you</b>?","Only now is the envelope <b>unlocked</b>."]],
              ["What does the chip do?",["Your message reaches a chip called a <b>GPU</b>.","A GPU does many small calculations at once.","The AI uses patterns it learned from text to predict <b>the next word</b>."]]]},
      {name:"Inside the AI"},
      {name:"Trip home",title:"The answer is back",say:"In this example, the reply arrives <b>all at once</b>.",action:"Open answer",
       beats:[["Your phone unlocks the reply",["Here, the whole answer appears <b>at once</b>.","Other replies can appear <b>bit by bit</b>."]]]}
    ],
    finale:["The whole trip",[["20 seconds","from Send to reply in this example. The time can vary."],"In 1858, the first ocean cable needed <b>16 hours</b> for 98 words.","Nobody owns the internet. Billions of machines just pass it on."]],
    subs:[
      {name:"Split",title:"How does the AI read your words?",say:"A barcode identifies a product. A <b>token ID</b> identifies a piece of text. Tap one."},
      {name:"Meaning",title:"One word, two meanings",say:"<b>Capital</b> starts with one learned number pattern. A capital city? Money to open a bakery?"},
      {name:"Links",title:"Attention uses context",say:"In “capital of <b>France</b>,” which meaning fits? Tap a word to explore its clues."},
      {name:"Next word",title:"Score the next word",say:"Every possible word gets a <b>score</b>."},
      {name:"Loop",title:"Add it. Go again.",say:"One word at a time, over and over."}
    ],
    chipLesson:{prompt:"Your message",lane:"Many calculations at once",next:"A likely next word",pieces:"Your message in pieces",piece:"Text piece",id:"Example token ID"},
    place:i=>`place ${i}`,
    fpInfo:t=>`<b>${t.word}</b>: ${t.meaning}`,
    attention:(w,l)=>`<b>${w}</b> ${l}`,
    winner:"<b>Paris</b> scores highest, so it is added.",
    pass:(i,c,w)=>`“${c}” → <b>${w}</b>`,
    choices:[{word:"Paris",percent:92,color:"#ffb545"},{word:"Lyon",percent:3,color:"#55a7ff"},{word:"Marseille",percent:2,color:"#b685ff"},{word:"Berlin",percent:1,color:"#28d7bd"},{word:"the",percent:1,color:"#ff6f91"}],
    tokens:[
      {word:"The",id:464,color:"#76d5c2",kind:"pointer word",meaning:"It says a specific thing is coming."},
      {word:"capital",id:3797,color:"#f6bd60",kind:"idea word",meaning:"A capital can be a city or the money used to start a business."},
      {word:"of",id:286,color:"#7fb3ff",kind:"connector",meaning:"It says the capital belongs to something."},
      {word:"France",id:4942,color:"#8fd17f",kind:"place name",meaning:"It points to a country in Europe and facts about it."},
      {word:"is",id:374,color:"#bda7f2",kind:"helper verb",meaning:"It signals that the next word completes a fact."}
    ],
    relations:[
      {label:"is the first word. Only its own information is available here.",lines:[{from:0,w:6}]},
      {label:"can use “The,” but the phrase so far could still be about a city or money.",lines:[{from:0,w:6}]},
      {label:"links back to “capital.” Capital of what? The next word gives a clue.",lines:[{from:1,w:9},{from:0,w:3}]},
      {label:"is the clue. In “capital of France,” a capital is a city.",lines:[{from:1,w:11},{from:2,w:5}]},
      {label:"can draw on “capital” and “France” to predict a city such as Paris.",lines:[{from:3,w:12},{from:1,w:9},{from:2,w:5},{from:0,w:4}]}
    ]
  },
  es:{
    htmlLang:"es",documentTitle:"El viaje de un prompt",brand:"El viaje de un prompt",timerLabel:"Tiempo en este ejemplo",
    kicker:(i,n,name)=>`Parada ${i} de ${n} · ${name}`,
    cellularTitle:"Si usas datos móviles",cellularSay:"El teléfono envía la señal a una <b>antena celular</b> de tu operador.",
    next:"Siguiente parada →",nextStep:"Sigue",back:"Volver un paso",
    introTitle:"¿Qué pasa después de enviar un mensaje a ChatGPT?",introSay:"Sigue un mensaje, de tu teléfono a la IA y de regreso.",introName:"Introducción",jump:"Ir a una parada",start:"Iniciar viaje",
    cont:"Continuar",again:"Volver a predecir",stepOf:(i,n)=>`Paso ${i} de ${n}`,ready:l=>`Sin prisa. Toca “${l}” cuando quieras seguir.`,slow:"Lento",fast:"Rápido",auto:"Auto",autoOn:"Modo automático activo: avanza solo. Toca para pausar.",autoOff:"Modo automático: que avance solo",
    replay:"Repetir viaje",restart:"Volver al inicio",
    replayDone:"Esa fue la velocidad real: cerca de <b>un segundo</b>. Ningún país ni empresa es dueño de internet. Son miles de millones de máquinas que acuerdan pasar el mensaje de un desconocido.",
    promptLines:["La capital de","Francia es..."],prompt:"La capital de Francia es",
    keyboard:{locale:"ES",middle:"asdfghjklñ",underline:"Francia",suggestions:["“es”","está","eso"]},
    answer:["París,","la","Ciudad","de","la","Luz."],
    labels:{model:"6.2 Astra",effort:"Alto",ask:"Pregunta lo que quieras",message:"Mensaje",wifi:"Router Wi-Fi",tower:"Antena celular · datos móviles",provider:"Proveedor de internet",router:"router",fiber:"cable de fibra de vidrio",sea:"Fondo del océano|13,000 pies de profundidad",speed:"450 millones de mph",you:"Tu teléfono|Florida",far:"Centro de datos de la IA",dcs:"Centro de datos|Nueva York",to:"Para",
      dc:"CENTRO DE DATOS",dnsTitle:"El directorio de internet",guard:"Control de seguridad",checking:"Revisando…",ok:"✓ Eres tú",director:"Director de tráfico",busy:"ocupado",free:"libre",gpu:"GPU",hair:"un cabello, para comparar",glass:"un hilo de vidrio"},
    stops:[
      {name:"Tu teléfono",title:"Todo empieza con Enviar",say:"Toca el botón azul de <b>Enviar</b>.",action:"Enviar",
       beats:[["Las palabras se vuelven números",["Las computadoras solo entienden <b>unos y ceros</b>.","Cada letra se convierte en <b>ocho</b> de ellos.",["216","unos y ceros para una pregunta corta"]]],
              ["Cerrado con llave",["Tu teléfono <b>mezcla</b> los números.","En el camino, nadie puede leerlos.","Sellado. <b>Sigue el sobre.</b>"]]]},
      {name:"Por el aire",title:"El primer salto es por wifi",say:"Con wifi, el teléfono se comunica con el <b>router</b>. Con datos móviles, usa una <b>antena celular</b>.",action:"Seguir el wifi",
       beats:[["De casa a internet",["Tu pregunta cruza el cuarto por wifi hasta el <b>router</b>.","Esta casa tiene <b>fibra óptica</b>. La pregunta viaja por el cable en forma de luz.","Tu <b>proveedor de internet</b> la encamina hacia la inteligencia artificial."]]]},
      {name:"Internet",title:"El viaje largo",say:"De tu teléfono en <b>Florida</b> a un centro de datos en <b>Nueva York</b>.",action:"Empezar el viaje",
       beats:[["Viaja como luz",["Por hilos de vidrio tan finos como un <b>cabello</b>.",["124,000 millas","cada segundo. Cinco vueltas a la Tierra."]]],
              ["Bajo el océano",["Para llegar a otros continentes, los cables cruzan el <b>fondo del mar</b>.","Cada uno es tan grueso como una <b>manguera</b>.",["600 cables","llevan casi todos los datos del mundo. No los satélites."]]]]},
      {name:"Centro de datos",title:"El centro de datos",say:"Un edificio gigante de computadoras que <b>nunca duermen</b>.",action:"Entrar",
       beats:[["La puerta de entrada",["Un control: ¿<b>de verdad eres tú</b>?","Solo ahora se <b>abre</b> el sobre."]],
              ["¿Qué hace el chip?",["Tu mensaje llega a un chip llamado <b>GPU</b>.","Una GPU hace muchos cálculos a la vez.","La IA usa patrones aprendidos al leer para predecir <b>la siguiente palabra</b>."]]]},
      {name:"Dentro de la IA"},
      {name:"Viaje de regreso",title:"La respuesta está de vuelta",say:"En este ejemplo, la respuesta llega <b>de una vez</b>.",action:"Abrir respuesta",
       beats:[["Tu teléfono abre la respuesta",["Aquí aparece <b>toda de una vez</b>.","Otras respuestas pueden aparecer <b>poco a poco</b>."]]]}
    ],
    finale:["Todo el viaje",[["20 segundos","del envío a la respuesta en este ejemplo. El tiempo puede variar."],"En 1858, el primer cable oceánico necesitó <b>16 horas</b> para 98 palabras.","Nadie es dueño de internet. Miles de millones de máquinas solo lo pasan."]],
    subs:[
      {name:"Separar",title:"¿Cómo lee la IA tus palabras?",say:"Un código de barras identifica un producto. El <b>ID de un token</b> identifica un trocito de texto. Toca uno."},
      {name:"Significado",title:"Una palabra, dos sentidos",say:"<b>Capital</b> parte de un patrón de números que aprendió el modelo. ¿Una ciudad? ¿Dinero para abrir una panadería?"},
      {name:"Conexiones",title:"La atención usa el contexto",say:"En «la capital de <b>Francia</b>», ¿qué significa «capital»? Toca una palabra para ver las pistas."},
      {name:"Siguiente palabra",title:"Puntuar la siguiente palabra",say:"Cada palabra posible recibe un <b>puntaje</b>."},
      {name:"Bucle",title:"Agregarla. Otra vez.",say:"Una palabra a la vez, una y otra vez."}
    ],
    chipLesson:{prompt:"Tu mensaje",lane:"Muchos cálculos a la vez",next:"Una palabra probable",pieces:"Tu mensaje en fragmentos",piece:"Fragmento de texto",id:"Ejemplo de ID de token"},
    place:i=>`lugar ${i}`,
    fpInfo:t=>`<b>${t.word}</b>: ${t.meaning}`,
    attention:(w,l)=>`<b>${w}</b> ${l}`,
    winner:"<b>París</b> tiene el puntaje más alto, así que se agrega.",
    pass:(i,c,w)=>`“${c}” → <b>${w}</b>`,
    choices:[{word:"París",percent:92,color:"#ffb545"},{word:"Lyon",percent:3,color:"#55a7ff"},{word:"Marsella",percent:2,color:"#b685ff"},{word:"Berlín",percent:1,color:"#28d7bd"},{word:"la",percent:1,color:"#ff6f91"}],
    tokens:[
      {word:"La",id:464,color:"#76d5c2",kind:"palabra que señala",meaning:"Avisa que viene una cosa específica."},
      {word:"capital",id:3797,color:"#f6bd60",kind:"palabra de idea",meaning:"La capital es una ciudad. El capital puede ser el dinero para abrir un negocio."},
      {word:"de",id:286,color:"#7fb3ff",kind:"conector",meaning:"Dice que la capital pertenece a algo."},
      {word:"Francia",id:4942,color:"#8fd17f",kind:"nombre de lugar",meaning:"Apunta a un país de Europa y a datos sobre él."},
      {word:"es",id:374,color:"#bda7f2",kind:"verbo de ayuda",meaning:"Avisa que la siguiente palabra completa un dato."}
    ],
    relations:[
      {label:"es la primera palabra. Aquí solo cuenta su propia información.",lines:[{from:0,w:6}]},
      {label:"toma una pista de «La». Decimos «la capital» para una ciudad y «el capital» para el dinero.",lines:[{from:0,w:6}]},
      {label:"se conecta con «capital». ¿La capital de dónde? La siguiente palabra da una pista.",lines:[{from:1,w:9},{from:0,w:3}]},
      {label:"da otra pista. En «la capital de Francia» buscamos una ciudad.",lines:[{from:1,w:11},{from:2,w:5}]},
      {label:"puede usar «capital» y «Francia» para predecir una ciudad como París.",lines:[{from:3,w:12},{from:1,w:9},{from:2,w:5},{from:0,w:4}]}
    ]
  }
};
